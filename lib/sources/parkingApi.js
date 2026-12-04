import { z } from "zod";
import { AppError } from "../errors.js";

const META = new Set(["currency", "ajiltanRegister", "ajiltanNer"]);
const CASH = new Set(["belen", "PosBelen"]);
const BANK = new Set([
  "khaan", "tdbPos", "tdb", "khas", "golomt", "kapitron", "tur",
  "GadaaQR", "DotorQR", "bankQR", "toki", "qpay", "Qpay", "qpayUridchilsan", "kiosk", "киоск", "pass",
  "PosKart", "PosKhariltsakh",
]);
// Turees-ийн «Төлбөрийн дэлгэрэнгүй»-тэй ижил бүлэг
const GROUPS = {
  belen: "Бэлэн", PosBelen: "Бэлэн", GadaaQR: "Гадаа QR", DotorQR: "Дотор QR", bankQR: "Банк QR", toki: "Токи",
  qpay: "QPay", Qpay: "QPay", qpayUridchilsan: "QPay", kiosk: "Киоск", киоск: "Киоск", PosKhariltsakh: "Данс",
  khaan: "Карт", tdbPos: "Карт", tdb: "Карт", khas: "Карт", golomt: "Карт", kapitron: "Карт", tur: "Карт", PosKart: "Карт",
};
export const paymentGroup = (type) => GROUPS[type] || (/^khariltsakh/.test(type) ? "Данс" : type);
// tureesBack/service/tulburiinBulegService.js tulburToosokhEsekh-тэй ижил дүрэм
const NOT_INCOME = /^khariult$|^khunglukh$|^fitness$|^бассэйн$|^соёолж ц\/д$|^үнэгүй$|khungulult|хөнгөлөлт|божон|ugaalga|^karte/i;

/** Дансны код, "skip", эсвэл танихгүй бол null. Хэрэглэгчийн сонголт түрүүлнэ. */
export function accountOf(type, mapping) {
  const own = mapping.find((x) => x.type === type);
  if (own) return own.to;
  if (NOT_INCOME.test(type)) return "skip";
  if (CASH.has(type)) return "1010";
  return BANK.has(type) || /^khariltsakh/.test(type) ? "1020" : null;
}

const responseSchema = z.object({
  turul: z.literal("Parking"),
  // Өгөгдөлгүй үед {} ирдэг
  data: z.union([z.array(z.record(z.string(), z.unknown())), z.strictObject({})]),
});

/** Нэг өдрийн нэгтгэл → ажилтан, төлбөрийн төрөл бүрийн дүн */
export function parseParking(body, mapping = []) {
  const parsed = responseSchema.safeParse(body);
  if (!parsed.success) throw new AppError(502, "Зогсоолын системийн хариу танигдсангүй");
  const rows = Array.isArray(parsed.data.data) ? parsed.data.data : [];
  const items = new Map();
  const types = new Set();
  const unknown = new Set();
  for (const row of rows) {
    const staff = typeof row.ajiltanNer === "string" ? row.ajiltanNer : "";
    for (const [type, dun] of Object.entries(row)) {
      if (META.has(type) || dun === 0 || dun === null) continue;
      if (typeof dun !== "number" || !Number.isFinite(dun)) throw new AppError(502, `${type}: дүн тоо биш байна`);
      types.add(type);
      const account = accountOf(type, mapping);
      if (account === "skip") continue;
      if (!account) {
        unknown.add(type);
        continue;
      }
      if (dun < 0) throw new AppError(502, `${staff} ${type}: сөрөг дүн ирлээ`);
      const key = `${type}:${staff}`;
      const item = items.get(key) || { key, type, staff, account, amount: 0 };
      item.amount += dun;
      items.set(key, item);
    }
  }
  return { empty: rows.length === 0, items: [...items.values()], types: [...types], unknown: [...unknown] };
}

/** tureesBack-ийн negtgelMedeelelAvya/Parking, Улаанбаатарын нэг өдөр */
export async function fetchParking({ token, barilgiinId }, date) {
  const base = process.env.TUREES_API_URL;
  if (!base) throw new AppError(503, "TUREES_API_URL тохируулаагүй байна");
  // UTC хэлбэр: хугацаа серверийн цагийн бүсээс хамаарахгүй, сүүлийн секунд ч орно
  const from = new Date(`${date}T00:00:00.000+08:00`).toISOString();
  const to = new Date(`${date}T23:59:59.999+08:00`).toISOString();
  let res, body;
  try {
    res = await fetch(`${base.replace(/\/+$/, "")}/negtgelMedeelelAvya/Parking/${from}/${to}${barilgiinId ? `/${barilgiinId}` : ""}`, {
      headers: { Authorization: `bearer ${token}`, Accept: "application/json" },
      redirect: "error",
      signal: AbortSignal.timeout(60_000),
    });
    body = await res.json().catch(() => null);
  } catch {
    throw new AppError(502, "Зогсоолын системтэй холбогдсонгүй");
  }
  if (res.status === 401 || res.status === 403) throw new AppError(422, "Зогсоолын системийн токен хүчингүй байна");
  if (!res.ok) throw new AppError(502, `Зогсоолын систем алдаа буцаалаа (${res.status})`);
  return body;
}
