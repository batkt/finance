import { tenantOf } from "../tenant.js";
import { toMinor } from "./money.js";

export async function saveReconciliation(m, token, { from, to, income, expense, count }) {
  const t = await tenantOf(m, token.organizationId);
  const doc = await t.Reconciliation.findOneAndUpdate(
    { ledgerId: token.ledgerId, from, to },
    { organizationId: token.organizationId, income: toMinor(income), expense: toMinor(expense), count },
    { upsert: true, new: true }
  ).lean();
  return compare(t, doc);
}

// Гараар нэмсэн гүйлгээ эх системд байхгүй тул зөвхөн интеграцийнхыг тулгана
async function compare(t, r) {
  const groups = await t.Transaction.aggregate([
    {
      $match: {
        ledgerId: r.ledgerId, source: "integration", status: "posted",
        date: { $gte: r.from, $lte: r.to }, type: { $in: ["income", "income_refund", "expense"] },
      },
    },
    { $group: { _id: "$type", total: { $sum: "$amount" }, count: { $sum: 1 } } },
  ]);
  const total = (type) => groups.find((g) => g._id === type)?.total || 0;
  const finance = {
    income: total("income") - total("income_refund"),
    expense: total("expense"),
    count: groups.reduce((s, g) => s + g.count, 0),
  };
  const source = { income: r.income, expense: r.expense, count: r.count };
  return {
    id: String(r._id), ledgerId: String(r.ledgerId), from: r.from, to: r.to, source, finance,
    matched: ["income", "expense", "count"].every((k) => source[k] === finance[k]),
  };
}

export async function listReconciliations(m, { organizationId, ledgerId }) {
  const t = await tenantOf(m, organizationId);
  const docs = await t.Reconciliation.find({ organizationId, ...(ledgerId && { ledgerId }) })
    .sort({ to: -1 })
    .limit(60)
    .lean();
  return Promise.all(docs.map((d) => compare(t, d)));
}
