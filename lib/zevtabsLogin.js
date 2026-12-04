import { createHash, randomBytes } from "node:crypto";
import { AppError } from "./errors.js";

const CODE_MS = 60 * 1000;
const sha256 = (s) => createHash("sha256").update(s).digest("hex");

/**
 * ZevTabs admin-ийн «Нэвтрэх»: systemiinUdirdlaga PROVISION_KEY-ээр дуудна.
 * Байгууллагын эхний эзэмшигчээр нэвтрэх нэг удаагийн код буцаана.
 */
export async function createLoginCode(m, { zevtabsId, register, zevtabsAjiltan }) {
  const org = await m.Organization.findOne({ zevtabsIds: zevtabsId }).lean();
  // Регистр таарахгүй бол өөр байгууллагын санхүү рүү орохгүй
  if (!org || org.register !== register) throw new AppError(404, "Санхүүгийн байгууллага олдсонгүй");
  if (org.active === false) throw new AppError(403, "Байгууллагын санхүү идэвхгүй байна");
  const owner = org.members.find((x) => x.role === "owner");
  if (!owner) throw new AppError(409, "Байгууллагад эзэмшигч хэрэглэгч алга");

  const code = randomBytes(32).toString("base64url");
  await m.LoginCode.create({
    hash: sha256(code), organizationId: org._id, userId: owner.userId, expiresAt: new Date(Date.now() + CODE_MS),
  });
  await m.AuditLog.create({
    organizationId: org._id, action: "zevtabs.login", targetId: String(owner.userId),
    detail: [zevtabsAjiltan.id, zevtabsAjiltan.ner].filter(Boolean).join(" "),
  });
  return { code };
}

/** Кодыг нэг удаа ашиглана. Хугацаа дууссан, ашигласан бол null. */
export async function consumeLoginCode(m, code) {
  if (typeof code !== "string" || !/^[\w-]{20,100}$/.test(code)) return null;
  // TTL индекс минут тутамд л устгадаг тул хугацааг энд шалгана
  const doc = await m.LoginCode.findOneAndDelete({ hash: sha256(code), expiresAt: { $gt: new Date() } }).lean();
  if (!doc) return null;
  const user = await m.User.findById(doc.userId).lean();
  return user && { user, organizationId: doc.organizationId };
}
