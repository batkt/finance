import { AppError } from "../errors.js";
import { requireMember, WRITERS } from "../auth.js";
import { addDays, today } from "../date.js";
import { decrypt, encrypt } from "../secret.js";
import { tenantOf } from "../tenant.js";
import { ensureVatAccount, listAccounts } from "../finance/accounts.js";
import { MONEY_ROLES } from "../finance/chart.js";
import { buildLines } from "../finance/journal.js";
import { toMinor, toTugrik } from "../finance/money.js";
import { recordTransaction, voidIntegration } from "../finance/transaction.js";
import { saveReconciliation } from "../finance/reconcile.js";
import { fetchParking, parseParking } from "./parkingApi.js";

const CRON_DAYS = 7; // эх системд хожуу орсон засварыг барина

async function ledgerFor(m, userId, ledgerId, roles) {
  const ledger = await m.Ledger.findById(ledgerId).lean();
  if (!ledger) throw new AppError(404, "Дэвтэр олдсонгүй");
  await requireMember(m, userId, ledger.organizationId, roles);
  return ledger;
}
const audit = (m, ledger, actorId, action) =>
  m.AuditLog.create({ organizationId: ledger.organizationId, actorId, action, targetId: ledger._id });

export async function connectParking(m, userId, { ledgerId, token, vat, barilgiinId }) {
  const ledger = await ledgerFor(m, userId, ledgerId, ["owner"]);
  if (ledger.system !== "parkease") throw new AppError(400, "Зогсоолыг зөвхөн Parkease дэвтэрт холбоно");
  // Илгээдэг, татдаг хоёр зам зэрэг ажиллавал орлого давхардана
  if (await m.IntegrationToken.exists({ ledgerId, revokedAt: null }))
    throw new AppError(409, "Энэ дэвтэрт гүйлгээ илгээдэг токен байна. Эхлээд түүнийг цуцална уу");
  parseParking(await fetchParking({ token, barilgiinId }, addDays(today(), -1))); // токен ажиллаж байгааг шалгана
  if (vat) await ensureVatAccount(m, ledger.organizationId);
  await m.Source.updateOne(
    { ledgerId },
    { organizationId: ledger.organizationId, tokenEnc: encrypt(token), vat, barilgiinId: barilgiinId || null },
    { upsert: true }
  );
  await audit(m, ledger, userId, "source.connect");
}

export async function disconnectParking(m, userId, { ledgerId }) {
  const ledger = await ledgerFor(m, userId, ledgerId, ["owner"]);
  await m.Source.deleteOne({ ledgerId });
  await audit(m, ledger, userId, "source.disconnect");
}

export async function mapParkingType(m, userId, { ledgerId, type, to }) {
  const ledger = await ledgerFor(m, userId, ledgerId, WRITERS);
  if (to !== "skip") {
    const accounts = await listAccounts(m, ledger.organizationId);
    if (!accounts.some((a) => a.code === to && MONEY_ROLES.includes(a.role)))
      throw new AppError(400, "Касс эсвэл банкны данс сонгоно уу");
  }
  // Нэг үйлдлээр солино: зэрэг хадгалахад төрөл давхардахгүй
  const others = {
    $filter: { input: { $ifNull: ["$mapping", []] }, cond: { $ne: ["$$this.type", { $literal: type }] } },
  };
  const own = [{ type: { $literal: type }, to: { $literal: to } }];
  const res = await m.Source.updateOne({ ledgerId }, [{ $set: { mapping: { $concatArrays: [others, own] } } }]);
  if (!res.matchedCount) throw new AppError(404, "Зогсоол холбоогүй байна");
  await audit(m, ledger, userId, "source.map");
}

const keyOf = (eventId) => eventId.slice(0, eventId.lastIndexOf("#"));
const plain = (lines) => JSON.stringify(lines.map((l) => [l.accountCode, l.debit, l.credit]));

/**
 * Нэг өдрийг эх системтэй тааруулна. Өөрчлөгдөөгүй бол юу ч бичихгүй,
 * өөрчлөгдсөн бол хуучныг хүчингүй болгож шинэ хувилбар бүртгэнэ.
 */
async function syncDay(m, source, token, date) {
  const body = await fetchParking({ token, barilgiinId: source.barilgiinId }, date);
  const { empty, items, types, unknown } = parseParking(body, source.mapping);
  // Эх систем QR төлбөргүй өдөрт ч "өгөгдөл байхгүй" гэдэг тул 0 орлого гэж үзэхгүй
  if (empty) return { status: "empty", message: "Эх систем өгөгдөл буцаасангүй. Бүртгэл өөрчлөөгүй" };
  if (unknown.length)
    return { status: "unknown", types, message: `Танихгүй төлбөрийн төрөл: ${unknown.join(", ")}. Өдрийг бүртгээгүй` };

  const { organizationId, ledgerId } = source;
  const t = await tenantOf(m, organizationId);
  const [accounts, existing] = await Promise.all([
    listAccounts(m, organizationId),
    t.Transaction.find({
      ledgerId, source: "integration", eventId: { $gte: `parking:${date}:`, $lt: `parking:${date};` },
    }).lean(),
  ]);

  const wanted = new Map();
  for (const item of items) {
    const amount = toMinor(item.amount);
    const entry = { type: "income", moneyAccount: item.account, vat: source.vat ? Math.round(amount / 11) : 0 };
    if (amount) wanted.set(`parking:${date}:${item.key}`, { item, amount, entry });
  }

  let changed = 0;
  const unchanged = new Set();
  for (const old of existing.filter((x) => x.status === "posted")) {
    const key = keyOf(old.eventId);
    const w = wanted.get(key);
    if (w && plain(old.lines) === plain(buildLines({ ...w.entry, amount: w.amount }, accounts))) {
      unchanged.add(key);
      continue;
    }
    await voidIntegration(m, source, { eventId: old.eventId, reason: "Эх системийн дүн эсвэл тохиргоо өөрчлөгдсөн" });
    changed++;
  }
  for (const [key, { item, amount, entry }] of wanted) {
    if (unchanged.has(key)) continue;
    // Хувилбарын дугаар + unique индекс: зэрэг татсан ч нэг л удаа бүртгэгдэнэ
    const version = existing.filter((x) => keyOf(x.eventId) === key).length + 1;
    const input = {
      ...entry, eventId: `${key}#${version}`, ledgerId, amount: toTugrik(amount), date,
      counterparty: item.staff || undefined, description: `Зогсоолын орлого, ${item.type}`,
    };
    await recordTransaction(m, input, { source: "integration", createdBy: source._id });
    changed++;
  }

  const income = [...wanted.values()].reduce((s, w) => s + w.amount, 0);
  const total = { from: date, to: date, income: toTugrik(income), expense: 0, count: wanted.size };
  const { matched } = await saveReconciliation(m, source, total);
  if (!matched) return { status: "error", income, types, message: "Бүртгэсэн дүн эх системээс зөрж байна. Дахин татна уу" };
  return { status: "ok", income, types, message: changed ? "Бүртгэлээ" : "Өөрчлөлтгүй" };
}

async function runDays(m, source, from, to) {
  const token = decrypt(source.tokenEnc);
  const days = [];
  for (let date = from; date <= to; date = addDays(date, 1)) {
    try {
      days.push({ date, ...(await syncDay(m, source, token, date)) });
    } catch (err) {
      const known = err instanceof AppError;
      if (!known) console.error("[parking]", String(source.ledgerId), date, err);
      days.push({ date, status: "error", message: known ? err.message : "Серверийн алдаа гарлаа" });
      if (err.status === 422 || err.status === 403) break; // токен, эрх хаагдсан бол бусад өдөр ч бүтэхгүй
    }
  }
  await m.Source.updateOne({ _id: source._id }, { lastRun: { at: new Date(), days } });
  return days;
}

export async function syncParking(m, userId, { ledgerId, from, to }) {
  await ledgerFor(m, userId, ledgerId, WRITERS);
  const source = await m.Source.findOne({ ledgerId }).select("+tokenEnc").lean();
  if (!source) throw new AppError(404, "Зогсоол холбоогүй байна");
  return runDays(m, source, from, to);
}

/** Өдөр бүр cron дуудна. Нэг байгууллагын алдаа бусдыг зогсоохгүй. */
export async function syncAllParking(m) {
  const result = { ok: 0, failed: 0 };
  const to = addDays(today(), -1);
  for (const source of await m.Source.find().select("+tokenEnc").lean()) {
    try {
      const days = await runDays(m, source, addDays(to, 1 - CRON_DAYS), to);
      result[days.every((d) => d.status === "ok" || d.status === "empty") ? "ok" : "failed"]++;
    } catch (err) {
      console.error("[parking cron]", String(source.ledgerId), err.message);
      result.failed++;
    }
  }
  return result;
}
