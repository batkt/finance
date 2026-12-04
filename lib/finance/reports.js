import mongoose from "mongoose";
import { MONEY_ROLES } from "./chart.js";
import { tenantOf } from "../tenant.js";
import { listAccounts } from "./accounts.js";
import { addDays } from "../date.js";

const oid = (v) => new mongoose.Types.ObjectId(String(v));
const sum = (rows, key = "amount") => rows.reduce((s, r) => s + r[key], 0);
const scope = ({ organizationId, ledgerId }) => ({
  organizationId: oid(organizationId), ...(ledgerId && { ledgerId: oid(ledgerId) }), status: "posted",
});

const CASH_SECTIONS = {
  operating: ["income", "income_refund", "expense", "receivable_payment", "payable_payment", "vat_payment"],
  investing: ["asset_purchase"],
  financing: ["loan_received", "loan_repaid", "capital", "drawing"],
  opening: ["opening_money"],
};

/**
 * Дөрвөн тайланг нэг өгөгдлөөс гаргана, тиймээс хоорондоо зөрөхгүй.
 * rows: [{ type, code, before, during }], before/during нь дебит хасах кредит.
 */
export function buildReports(rows, accounts) {
  const byAccount = accounts.map((a) => {
    const own = rows.filter((r) => r.code === a.code);
    const sign = a.kind === "asset" || a.kind === "expense" ? 1 : -1;
    const opening = sign * sum(own, "before") || 0;
    const change = sign * sum(own, "during") || 0;
    return { code: a.code, name: a.name, kind: a.kind, role: a.role, opening, change, closing: opening + change };
  });
  const ofKind = (kind) => byAccount.filter((a) => a.kind === kind);
  const list = (items, key) =>
    items.filter((a) => a[key]).map((a) => ({ code: a.code, name: a.name, amount: a[key] }));

  const income = list(ofKind("income"), "change");
  const expense = list(ofKind("expense"), "change");
  const profit = sum(income) - sum(expense);
  const incomeStatement = { income, expense, totalIncome: sum(income), totalExpense: sum(expense), profit };

  const retained = sum(ofKind("income"), "opening") - sum(ofKind("expense"), "opening");
  const equityRows = [
    ...ofKind("equity"),
    { code: "", name: "Хуримтлагдсан ашиг", opening: retained, change: profit, closing: retained + profit },
  ].map(({ code, name, opening, change, closing }) => ({ code, name, opening, change, closing }));
  const equity = {
    rows: equityRows,
    opening: sum(equityRows, "opening"), change: sum(equityRows, "change"), closing: sum(equityRows, "closing"),
  };

  const assets = list(ofKind("asset"), "closing");
  const liabilities = list(ofKind("liability"), "closing");
  const balanceSheet = {
    assets, liabilities, equity: list(equityRows, "closing"),
    totalAssets: sum(assets), totalLiabilities: sum(liabilities), totalEquity: equity.closing,
  };
  balanceSheet.balanced = balanceSheet.totalAssets === balanceSheet.totalLiabilities + balanceSheet.totalEquity;

  const moneyCodes = new Set(accounts.filter((a) => MONEY_ROLES.includes(a.role)).map((a) => a.code));
  const moneyRows = rows.filter((r) => moneyCodes.has(r.code));
  const cashFlow = { opening: sum(moneyRows, "before"), change: sum(moneyRows, "during"), sections: {} };
  cashFlow.closing = cashFlow.opening + cashFlow.change;
  for (const [section, types] of Object.entries(CASH_SECTIONS)) {
    const items = types
      .map((type) => ({ type, amount: sum(moneyRows.filter((r) => r.type === type), "during") }))
      .filter((i) => i.amount);
    cashFlow.sections[section] = { items, total: sum(items) };
  }

  return {
    balanceSheet, incomeStatement, equity, cashFlow, accounts: byAccount,
    // Эхний үлдэгдэлгүй бол баланс зөвхөн бүртгэсэн гүйлгээг харуулна
    hasOpeningBalance: rows.some((r) => r.type.startsWith("opening_")),
  };
}

export async function getReports(m, { organizationId, ledgerId, from, to }) {
  const t = await tenantOf(m, organizationId);
  const net = { $subtract: ["$lines.debit", "$lines.credit"] };
  const isBefore = { $lt: ["$date", from] };
  const [grouped, accounts] = await Promise.all([
    t.Transaction.aggregate([
      { $match: { ...scope({ organizationId, ledgerId }), date: { $lte: to } } },
      { $unwind: "$lines" },
      {
        $group: {
          _id: { type: "$type", code: "$lines.accountCode" },
          before: { $sum: { $cond: [isBefore, net, 0] } },
          during: { $sum: { $cond: [isBefore, 0, net] } },
        },
      },
    ]),
    listAccounts(m, organizationId),
  ]);
  return buildReports(grouped.map((g) => ({ ...g._id, before: g.before, during: g.during })), accounts);
}

/** Харилцагч бүрийн авлага, өглөгийн үлдэгдэл */
export async function getDebts(m, { organizationId, ledgerId }) {
  const accounts = await listAccounts(m, organizationId);
  const roleOf = Object.fromEntries(accounts.map((a) => [a.code, a.role]));
  const codes = accounts.filter((a) => ["receivable", "payable"].includes(a.role)).map((a) => a.code);
  const t = await tenantOf(m, organizationId);
  const rows = await t.Transaction.aggregate([
    { $match: { ...scope({ organizationId, ledgerId }), "lines.accountCode": { $in: codes } } },
    { $unwind: "$lines" },
    { $match: { "lines.accountCode": { $in: codes } } },
    {
      $group: {
        _id: { code: "$lines.accountCode", counterparty: "$counterparty" },
        net: { $sum: { $subtract: ["$lines.debit", "$lines.credit"] } },
      },
    },
    { $match: { net: { $ne: 0 } } },
    { $sort: { "_id.counterparty": 1 } },
  ]);
  const pick = (role, sign) =>
    rows
      .filter((r) => roleOf[r._id.code] === role)
      .map((r) => ({ counterparty: r._id.counterparty, amount: sign * r.net }));
  return { receivable: pick("receivable", 1), payable: pick("payable", -1) };
}

const MAX_DAYS = 92;

/** Өдөр бүрийн орлого, зардал (график): ангиллын дансны цэвэр өөрчлөлт, буцаалт хасагдсан */
export async function getDaily(m, { organizationId, ledgerId, from, to }) {
  const days = [];
  for (let d = from; d <= to && days.length < MAX_DAYS; d = addDays(d, 1)) days.push({ date: d, income: 0, expense: 0 });
  const [t, accounts] = await Promise.all([tenantOf(m, organizationId), listAccounts(m, organizationId)]);
  const kindOf = Object.fromEntries(
    accounts.filter((a) => a.kind === "income" || a.kind === "expense").map((a) => [a.code, a.kind])
  );
  const rows = await t.Transaction.aggregate([
    { $match: { ...scope({ organizationId, ledgerId }), date: { $gte: from, $lte: days.at(-1)?.date ?? to } } },
    { $unwind: "$lines" },
    { $match: { "lines.accountCode": { $in: Object.keys(kindOf) } } },
    {
      $group: {
        _id: { date: "$date", code: "$lines.accountCode" },
        net: { $sum: { $subtract: ["$lines.debit", "$lines.credit"] } },
      },
    },
  ]);
  const byDate = new Map(days.map((d) => [d.date, d]));
  for (const { _id, net } of rows) {
    const day = byDate.get(_id.date);
    if (kindOf[_id.code] === "income") day.income -= net; // орлого кредит талдаа өснө
    else day.expense += net;
  }
  return days;
}
