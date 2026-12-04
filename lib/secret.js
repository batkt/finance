import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { AppError } from "./errors.js";

const ALGORITHM = "aes-256-gcm";
function key() {
  const k = process.env.ENCRYPTION_KEY;
  if (!k || k.length < 32) throw new AppError(503, "ENCRYPTION_KEY тохируулаагүй байна");
  return createHash("sha256").update(k).digest();
}
export function encrypt(text) {
  const iv = randomBytes(12);
  const c = createCipheriv(ALGORITHM, key(), iv);
  const body = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), body]).toString("base64");
}
export function decrypt(stored) {
  const raw = Buffer.from(stored, "base64");
  const d = createDecipheriv(ALGORITHM, key(), raw.subarray(0, 12), { authTagLength: 16 });
  d.setAuthTag(raw.subarray(12, 28));
  try {
    return d.update(raw.subarray(28), undefined, "utf8") + d.final("utf8");
  } catch {
    throw new AppError(503, "Хадгалсан токен тайлагдсангүй. ENCRYPTION_KEY солигдсон бол токеноо дахин оруулна уу");
  }
}
