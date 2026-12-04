import { createHash } from "node:crypto";
import { AppError } from "../errors.js";
import { today } from "../date.js";
import { requireMember, WRITERS } from "../auth.js";
import { tenantOf } from "../tenant.js";
import { buildLines } from "./journal.js";
import { listAccounts } from "./accounts.js";
import { toMinor, toTugrik } from "./money.js";

// Огноо заагаагүй хүсэлтийг маргааш нь давтахад ч ижил гарахын тулд
// анхдагч огноо нэмэхээс өмнөх утгаар тооцно.
const fingerprintOf = (input) => {
  const entries = Object.entries(input).filter(([, v]) => v !== undefined);
  entries.sort(([a], [b]) => (a < b ? -1 : 1));
  return createHash("sha256").update(JSON.stringify(entries)).digest("hex");
};

/** Нэг eventId нэг л удаа бүртгэгдэнэ. Буцаах: { transaction, duplicate } */
export async function recordTransaction(m, input, { source, createdBy }) {
  const ledger = await m.Ledger.findById(input.ledgerId).lean();
  if (!ledger) throw new AppError(404, "Дэвтэр олдсонгүй");
  if (source === "manual") await requireMember(m, createdBy, ledger.organizationId, WRITERS);

  const t = await tenantOf(m, ledger.organizationId);
  const fingerprint = fingerprintOf(input);
  const amount = toMinor(input.amount);
  const accounts = await listAccounts(m, ledger.organizationId);
  try {
    const transaction = await t.Transaction.create({
      organizationId: ledger.organizationId,
      ledgerId: ledger._id,
      eventId: input.eventId,
      fingerprint,
      source,
      date: input.date || today(),
      type: input.type,
      amount,
      counterparty: input.counterparty,
      description: input.description,
      lines: buildLines({ ...input, amount }, accounts),
      createdBy,
    });
    return { transaction, duplicate: false };
  } catch (err) {
    if (err.code !== 11000) throw err;
    const transaction = await t.Transaction.findOne({ ledgerId: ledger._id, eventId: input.eventId });
    if (transaction.fingerprint !== fingerprint)
      throw new AppError(409, "Энэ eventId өөр мэдээлэлтэй бүртгэгдсэн байна");
    return { transaction, duplicate: true };
  }
}

async function voidWhere(t, filter, { reason, actorId }) {
  const doc = await t.Transaction.findOneAndUpdate(
    { ...filter, status: "posted" },
    { status: "void", voidedAt: new Date(), voidedBy: actorId, voidReason: reason },
    { new: true }
  );
  if (doc) {
    await t.AuditLog.create({
      organizationId: doc.organizationId, actorId, action: "transaction.void", targetId: doc._id, detail: reason,
    });
    return doc;
  }
  const existing = await t.Transaction.findOne(filter);
  if (!existing) throw new AppError(404, "Гүйлгээ олдсонгүй");
  return existing; // аль хэдийн хүчингүй
}

export async function voidManual(m, userId, transactionId, { ledgerId, reason }) {
  const ledger = await m.Ledger.findById(ledgerId).lean();
  if (!ledger) throw new AppError(404, "Дэвтэр олдсонгүй");
  await requireMember(m, userId, ledger.organizationId, WRITERS);
  const t = await tenantOf(m, ledger.organizationId);
  const tx = await t.Transaction.findOne({ _id: transactionId, ledgerId }).lean();
  if (!tx) throw new AppError(404, "Гүйлгээ олдсонгүй");
  // Эх системээс ирснийг энд өөрчилбөл хоёр систем зөрнө
  if (tx.source === "integration")
    throw new AppError(409, "Эх системээс ирсэн гүйлгээг эх системээс нь цуцална");
  return voidWhere(t, { _id: tx._id }, { reason, actorId: userId });
}
export const voidIntegration = async (m, token, { eventId, reason }) =>
  voidWhere(await tenantOf(m, token.organizationId), { ledgerId: token.ledgerId, eventId, source: "integration" }, { reason, actorId: token._id });

export async function listTransactions(m, { organizationId, ledgerId, type, page = 1, limit = 50 }) {
  const filter = { organizationId, ...(ledgerId && { ledgerId }), ...(type && { type }) };
  const t = await tenantOf(m, organizationId);
  const rows = await t.Transaction.find(filter)
    .sort({ date: -1, _id: -1 })
    .skip((page - 1) * limit)
    .limit(limit + 1)
    .lean();
  return { rows: rows.slice(0, limit), hasMore: rows.length > limit };
}

export const publicTransaction = (t) => ({
  id: String(t._id), eventId: t.eventId, ledgerId: String(t.ledgerId), source: t.source, date: t.date,
  type: t.type, amount: toTugrik(t.amount), currency: "MNT", counterparty: t.counterparty,
  description: t.description, status: t.status,
  lines: t.lines.map((l) => ({ accountCode: l.accountCode, debit: toTugrik(l.debit), credit: toTugrik(l.credit) })),
});
