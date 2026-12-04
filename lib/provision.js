import { timingSafeEqual, createHash } from "node:crypto";
import mongoose from "mongoose";
import { AppError } from "./errors.js";
import { hashPassword } from "./auth.js";
import { connectTenant, financeBaaz, serverUri } from "./tenant.js";
import { defaultChart } from "./finance/chart.js";
import { SYSTEMS } from "./finance/systems.js";

const digest = (s) => createHash("sha256").update(s).digest();

export const requireProvisionKey = (authorization) => requireKey("PROVISION_KEY", authorization);
export function requireKey(name, authorization) {
  const key = process.env[name];
  if (!key || key.length < 32) throw new AppError(503, `${name} тохируулаагүй байна`);
  if (!timingSafeEqual(digest(authorization || ""), digest(`Bearer ${key}`))) throw new AppError(401, "Түлхүүр буруу байна");
}

/**
 * ZevTabs admin дээр санхүүг асаах/унтраах. Давтан дуудахад давхар бааз үүсгэхгүй.
 * Унтраахад бааз, өгөгдлийг устгахгүй, зөвхөн хандалтыг хаана.
 */
export async function provision(m, { zevtabsId, name, register, baaziinNer, server, system, active, owner }) {
  if (!active) {
    await m.Organization.updateMany({ zevtabsIds: zevtabsId }, [
      { $set: { zevtabsIds: { $setDifference: ["$zevtabsIds", [zevtabsId]] } } },
      { $set: { active: { $gt: [{ $size: "$zevtabsIds" }, 0] } } },
    ]);
    return { baaz: null, created: false };
  }
  serverUri(server);
  const baaz = financeBaaz(baaziinNer);
  // MongoDB зөвхөн том жижиг үсгээр ялгаатай хоёр баазыг зөвшөөрдөггүй
  const key = { server, baazKey: baaz.toLowerCase() };
  const find = () => m.Organization.findOne(key).lean();

  let org = await find();
  let created = false;
  if (!org) {
    const _id = new mongoose.Types.ObjectId();
    const draft = { _id, ...key, baaz, name, register, type: "business", members: [], zevtabsIds: [zevtabsId], active: true };
    const tenant = await connectTenant(m, draft);
    await tenant.Account.insertMany(defaultChart("business").map((a) => ({ ...a, organizationId: _id })));
    try {
      org = (await m.Organization.create(draft)).toObject();
      created = true;
    } catch (err) {
      await tenant.Account.deleteMany({ organizationId: _id });
      if (err.code !== 11000) throw err;
      org = await find(); // зэрэг ирсэн хүсэлт түрүүлж үүсгэсэн
    }
  }
  // Өөр компанийн санхүүтэй андуурч нийлэхээс хамгаална
  if (org.register !== register) throw new AppError(409, `${org.baaz} бааз өөр байгууллагад бүртгэлтэй байна`);
  await m.Organization.updateOne({ _id: org._id }, { $addToSet: { zevtabsIds: zevtabsId }, $set: { active: true } });
  await m.Ledger.updateOne(
    { organizationId: org._id, system }, { $setOnInsert: { name: SYSTEMS[system] } }, { upsert: true }
  );
  if (owner) await addOwner(m, org._id, owner);
  return { baaz: org.baaz, created };
}

/**
 * Бүртгэлтэй имэйл бол тэр хэрэглэгчийг эзэмшигч болгоно, нууц үгийг нь өөрчлөхгүй:
 * эс бөгөөс admin өөр хүний нууц үгийг сольж түүний бусад санхүү рүү нэвтэрч чадна.
 */
async function addOwner(m, organizationId, { email, name, password }) {
  const find = () => m.User.findOne({ email: email.toLowerCase() }).lean();
  let user = await find();
  if (!user) {
    try {
      user = (await m.User.create({ email, name, passwordHash: await hashPassword(password) })).toObject();
    } catch (err) {
      if (err.code !== 11000) throw err;
      user = await find(); // зэрэг ирсэн хүсэлт түрүүлж үүсгэсэн
    }
  }
  const res = await m.Organization.updateOne(
    { _id: organizationId, "members.userId": { $ne: user._id } },
    { $push: { members: { userId: user._id, role: "owner" } } }
  );
  if (res.modifiedCount)
    await m.AuditLog.create({ organizationId, action: "member.add", targetId: user._id, detail: "owner (ZevTabs)" });
}
