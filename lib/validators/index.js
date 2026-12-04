import { z } from "zod";
import { TYPES } from "../finance/journal.js";
import { BUSINESS_SYSTEMS, SYSTEM_CODES } from "../finance/systems.js";
import { CUSTOM_ROLES } from "../finance/chart.js";
import { addDays, isDate, today } from "../date.js";

export const id = z.string().regex(/^[0-9a-f]{24}$/i, "ID буруу байна");
export const date = z.string().refine(isDate, "Огноо YYYY-MM-DD байх ёстой");
const text = (max) => z.string().trim().min(1, "Заавал бөглөнө").max(max);
// Маягтаас хоосон талбар "" ирдэг
const optional = (schema) => z.preprocess((v) => (v === "" || v === null ? undefined : v), schema.optional());
const twoDecimals = (v) => Math.abs(v * 100 - Math.round(v * 100)) < 1e-3;
const money = z.number("Дүн тоо байх ёстой").max(1e12).refine(twoDecimals, "Дүн 2 орноос илүү бутархайгүй байна");

export const transactionInput = z.strictObject({
  eventId: text(120),
  ledgerId: id,
  type: z.enum(Object.keys(TYPES)),
  amount: money.positive("Дүн 0-ээс их байна"),
  currency: z.literal("MNT", "Зөвхөн MNT дэмжинэ").default("MNT"),
  paymentMethod: z.enum(["cash", "bank", "card", "qpay", "credit"]).default("cash"),
  date: optional(date.refine((d) => d <= today(), "Ирээдүйн огноо байж болохгүй")),
  moneyAccount: optional(text(20)),
  targetAccount: optional(text(20)),
  category: optional(text(20)),
  counterparty: optional(text(150)),
  description: optional(text(500)),
});

export const voidInput = z.strictObject({ ledgerId: id, reason: text(300) });
export const integrationVoidInput = z.strictObject({ ledgerId: id, eventId: text(120), reason: text(300) });

export const reconcileInput = z
  .strictObject({
    ledgerId: id,
    from: date,
    to: date,
    income: money, // буцаалт их өдөр сөрөг байж болно
    expense: money.nonnegative(),
    count: z.number().int().nonnegative(),
  })
  .refine((v) => v.from <= v.to, "Эхлэх огноо дуусахаас хойш байна");

export const registerInput = z.strictObject({
  name: text(100),
  email: z.email("Имэйл буруу байна").max(200),
  password: z.string().min(10, "Нууц үг 10-аас доошгүй тэмдэгт байна").max(200),
});
export const loginInput = z.strictObject({ email: z.email("Имэйл буруу байна"), password: z.string().min(1).max(200) });

export const organizationInput = z
  .strictObject({
    name: text(150),
    type: z.enum(["personal", "business"]),
    systems: z.array(z.enum(BUSINESS_SYSTEMS)).default([]),
  })
  .refine((v) => v.type === "personal" || v.systems.length > 0, "Дор хаяж нэг систем сонгоно уу");

export const ledgerInput = z.strictObject({ organizationId: id, system: z.enum(SYSTEM_CODES) });
export const accountInput = z.strictObject({
  organizationId: id,
  code: z.string().trim().regex(/^\d{4,8}$/, "Код 4-8 оронтой тоо байна"),
  name: text(100),
  role: z.enum(Object.keys(CUSTOM_ROLES)),
});
export const memberInput = z.strictObject({
  organizationId: id,
  email: z.email("Имэйл буруу байна"),
  role: z.enum(["accountant", "viewer"]),
});
const provisionOn = z.strictObject({
  zevtabsId: id,
  active: z.literal(true),
  name: text(150),
  register: text(30),
  baaziinNer: z.string().regex(/^[A-Za-z0-9_]{1,40}$/, "Баазын нэр латин үсэг, тоо байна"),
  server: z.string().regex(/^[a-zA-Z]{1,20}$/),
  system: z.enum(BUSINESS_SYSTEMS),
});
export const provisionInput = z.discriminatedUnion("active", [
  provisionOn,
  z.strictObject({ zevtabsId: id, active: z.literal(false) }),
]);
export const sourceInput = z.strictObject({
  ledgerId: id,
  token: z.string().trim().max(4000).regex(/^[\w-]+\.[\w-]+\.[\w-]+$/, "Токен буруу байна"),
  barilgiinId: optional(id),
  vat: z.enum(["true", "false"], "НӨАТ сонгоно уу").transform((v) => v === "true"),
});
// Дуусаагүй өдрийн дүн өөрчлөгдсөөр байдаг тул өчигдөр хүртэл татна
export const syncInput = z
  .strictObject({ ledgerId: id, from: date, to: date })
  .refine((v) => v.from <= v.to, "Эхлэх огноо дуусахаас хойш байна")
  .refine((v) => v.to < today(), "Зөвхөн дууссан өдрийг татна")
  .refine((v) => !isDate(v.from) || addDays(v.from, 30) >= v.to, "Нэг удаад 31 хүртэл хоног татна");
export const mappingInput = z.strictObject({
  ledgerId: id,
  type: text(100),
  to: z.string().regex(/^(skip|\d{4,8})$/, "Данс сонгоно уу"),
});
export const productReportInput = z
  .strictObject({
    baaziinNer: z.string().regex(/^[A-Za-z0-9_]{1,40}$/, "Баазын нэр буруу байна"),
    register: text(30),
    from: date,
    to: date,
  })
  .refine((v) => v.from <= v.to, "Эхлэх огноо дуусахаас хойш байна")
  .refine((v) => !isDate(v.from) || addDays(v.from, 366) >= v.to, "Нэг удаад 1 жил хүртэл харна");
export const tokenInput = z.strictObject({ ledgerId: id });
