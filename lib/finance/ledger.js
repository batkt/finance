import mongoose from "mongoose";
import { AppError } from "../errors.js";
import { requireMember } from "../auth.js";
import { defaultChart } from "./chart.js";
import { SYSTEMS } from "./systems.js";

export async function createOrganization(m, userId, { name, type, systems }) {
  const _id = new mongoose.Types.ObjectId();
  const codes = type === "personal" ? ["personal"] : [...new Set(systems)];
  // Байгууллагыг хамгийн сүүлд үүсгэнэ: дунд нь тасарвал дутуу байгууллага харагдахгүй
  await m.Account.insertMany(defaultChart(type).map((a) => ({ ...a, organizationId: _id })));
  await m.Ledger.insertMany(codes.map((system) => ({ organizationId: _id, system, name: SYSTEMS[system] })));
  return m.Organization.create({ _id, name, type, members: [{ userId, role: "owner" }] });
}

export async function addLedger(m, userId, { organizationId, system }) {
  const { org } = await requireMember(m, userId, organizationId, ["owner"]);
  if ((org.type === "personal") !== (system === "personal"))
    throw new AppError(400, "Хувийн болон байгууллагын дэвтрийг хольж болохгүй");
  const ledger = await m.Ledger.create({ organizationId, system, name: SYSTEMS[system] });
  await m.AuditLog.create({ organizationId, actorId: userId, action: "ledger.create", targetId: ledger._id });
  return ledger;
}

export async function addMember(m, userId, { organizationId, email, role }) {
  await requireMember(m, userId, organizationId, ["owner"]);
  const user = await m.User.findOne({ email: email.toLowerCase() }).lean();
  if (!user) throw new AppError(404, "Энэ имэйлтэй хэрэглэгч алга. Эхлээд өөрөө бүртгүүлэх ёстой");
  const res = await m.Organization.updateOne(
    { _id: organizationId, "members.userId": { $ne: user._id } },
    { $push: { members: { userId: user._id, role } } }
  );
  if (!res.modifiedCount) throw new AppError(409, "Аль хэдийн гишүүн байна");
  await m.AuditLog.create({ organizationId, actorId: userId, action: "member.add", targetId: user._id, detail: role });
}
