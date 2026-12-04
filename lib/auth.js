import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";
import { AppError } from "./errors.js";

const scryptAsync = promisify(scrypt);
export const SESSION_COOKIE = "zf_session";
export const SESSION_SECONDS = 7 * 24 * 60 * 60;
const MAX_FAILED = 10;
const LOCK_MS = 15 * 60 * 1000;

export async function hashPassword(password) {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `${salt.toString("hex")}:${key.toString("hex")}`;
}
async function verifyPassword(password, stored) {
  const [salt, key] = stored.split(":").map((p) => Buffer.from(p, "hex"));
  return timingSafeEqual(await scryptAsync(password, salt, 64), key);
}
// Имэйл бүртгэлтэй эсэхийг хариу өгөх хугацаагаар таахаас сэргийлнэ
const DUMMY = `${"00".repeat(16)}:${"00".repeat(64)}`;

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) throw new Error("JWT_SECRET 32-оос доошгүй тэмдэгт байх ёстой");
  return s;
}
export const signSession = (userId) =>
  jwt.sign({}, secret(), { subject: String(userId), expiresIn: SESSION_SECONDS, algorithm: "HS256" });

export async function userFromSession(m, token) {
  if (!token) return null;
  const key = secret();
  let payload;
  try {
    payload = jwt.verify(token, key, { algorithms: ["HS256"] });
  } catch {
    return null; // хугацаа дууссан эсвэл хүчингүй токен
  }
  return m.User.findById(payload.sub).lean();
}

export async function register(m, input) {
  if (process.env.ALLOW_REGISTRATION !== "true") throw new AppError(403, "Бүртгэл хаалттай байна");
  const { password, ...rest } = input;
  try {
    return await m.User.create({ ...rest, passwordHash: await hashPassword(password) });
  } catch (err) {
    if (err.code === 11000) throw new AppError(409, "Энэ имэйл бүртгэлтэй байна");
    throw err;
  }
}

export async function login(m, { email, password }) {
  const user = await m.User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
  if (user?.lockedUntil > new Date())
    throw new AppError(429, "Олон удаа буруу оролдлоо. 15 минутын дараа дахин оролдоно уу");
  const ok = await verifyPassword(password, user?.passwordHash || DUMMY);
  if (!user || !ok) {
    if (user) {
      const u = await m.User.findByIdAndUpdate(user._id, { $inc: { failedLogins: 1 } }, { new: true });
      if (u.failedLogins >= MAX_FAILED)
        await m.User.updateOne({ _id: u._id }, { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MS) });
    }
    throw new AppError(401, "Имэйл эсвэл нууц үг буруу байна");
  }
  if (user.failedLogins) await m.User.updateOne({ _id: user._id }, { failedLogins: 0 });
  return user;
}

export const WRITERS = ["owner", "accountant"];

// Гишүүн биш бол байгууллага байгаа эсэхийг ч мэдэгдэхгүй (404)
export async function requireMember(m, userId, organizationId, roles = ["owner", "accountant", "viewer"]) {
  const org = await m.Organization.findOne({ _id: organizationId, "members.userId": userId }).lean();
  if (!org) throw new AppError(404, "Байгууллага олдсонгүй");
  const { role } = org.members.find((x) => String(x.userId) === String(userId));
  if (!roles.includes(role)) throw new AppError(403, "Энэ үйлдлийг хийх эрхгүй байна");
  return { org, role };
}

const sha256 = (s) => createHash("sha256").update(s).digest("hex");

export async function createToken(m, userId, ledgerId) {
  const ledger = await m.Ledger.findById(ledgerId).lean();
  if (!ledger) throw new AppError(404, "Дэвтэр олдсонгүй");
  const { organizationId } = ledger;
  await requireMember(m, userId, organizationId, ["owner"]);
  if (await m.Source.exists({ ledgerId }))
    throw new AppError(409, "Энэ дэвтэр эх системээс өөрөө татдаг. Токен нэмбэл орлого давхардана");
  const token = "zf_" + randomBytes(32).toString("base64url");
  const doc = await m.IntegrationToken.create({ organizationId, ledgerId, hash: sha256(token), createdBy: userId });
  await m.AuditLog.create({ organizationId, actorId: userId, action: "token.create", targetId: doc._id });
  return { id: String(doc._id), token };
}

export async function revokeToken(m, userId, tokenId) {
  const doc = await m.IntegrationToken.findById(tokenId);
  if (!doc) throw new AppError(404, "Токен олдсонгүй");
  await requireMember(m, userId, doc.organizationId, ["owner"]);
  if (doc.revokedAt) return;
  await m.IntegrationToken.updateOne({ _id: doc._id }, { revokedAt: new Date() });
  await m.AuditLog.create({
    organizationId: doc.organizationId, actorId: userId, action: "token.revoke", targetId: doc._id,
  });
}

// Токен зөвхөн өөрийн дэвтэр рүү бичиж чадна
export async function requireIntegration(m, authorization) {
  const token = /^Bearer (zf_[\w-]{20,100})$/.exec(authorization || "")?.[1];
  const doc = token && (await m.IntegrationToken.findOne({ hash: sha256(token), revokedAt: null }).lean());
  if (!doc) throw new AppError(401, "Токен хүчингүй байна");
  return doc;
}
export function checkTokenLedger(token, ledgerId) {
  if (String(token.ledgerId) !== ledgerId.toLowerCase()) throw new AppError(403, "Токен энэ дэвтэрт хамаарахгүй");
}
