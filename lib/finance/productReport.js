import { AppError } from "../errors.js";
import { connectTenant, financeBaaz } from "../tenant.js";
import { paymentGroup } from "../sources/parkingApi.js";
import { TYPES } from "./journal.js";
import { toTugrik } from "./money.js";
import { getReports } from "./reports.js";

const SECTIONS = {
  operating: "Үндсэн үйл ажиллагаа", investing: "Хөрөнгө оруулалт", financing: "Санхүүжилт", opening: "Эхний үлдэгдэл оруулсан",
};
const inTugrik = (rows) => rows.map(({ code, name, amount }) => ({ code, name, amount: toTugrik(amount) }));
const addTo = (map, key, value) => map.set(key, (map.get(key) || 0) + value);

/**
 * Rently, POS зэрэг системийн backend өөрийн хэрэглэгчид харуулах тайлан. Дүн төгрөгөөр.
 * Баазын нэр, регистр хоёулаа таарсан байгууллагыг л буцаана.
 */
export async function productReport(m, { baaziinNer, register, from, to }) {
  const orgs = await m.Organization.find({ baazKey: financeBaaz(baaziinNer).toLowerCase(), register }).lean();
  if (!orgs.length) throw new AppError(404, "Энэ байгууллагад санхүү асаагаагүй байна");
  if (orgs.length > 1) throw new AppError(409, "Ижил нэртэй хэд хэдэн санхүүгийн бааз олдлоо");
  const [org] = orgs;
  if (!org.active) throw new AppError(403, "Байгууллагын санхүү идэвхгүй байна");

  const t = await connectTenant(m, org);
  const [r, parking] = await Promise.all([
    getReports(m, { organizationId: org._id, from, to }),
    t.Transaction.aggregate([
      {
        $match: {
          organizationId: org._id, status: "posted", source: "integration",
          date: { $gte: from, $lte: to }, eventId: { $regex: "^parking:" },
        },
      },
      {
        $group: {
          _id: { date: "$date", type: { $arrayElemAt: [{ $split: ["$eventId", ":"] }, 2] } },
          amount: { $sum: "$amount" },
          net: { $sum: { $arrayElemAt: ["$lines.credit", 1] } }, // НӨАТ-гүй орлогын мөр
        },
      },
    ]),
  ]);

  const byType = new Map();
  const byDay = new Map();
  for (const { _id, amount } of parking) {
    addTo(byType, paymentGroup(_id.type), amount);
    addTo(byDay, _id.date, amount);
  }
  const total = parking.reduce((s, p) => s + p.amount, 0);
  const net = parking.reduce((s, p) => s + p.net, 0);
  const { incomeStatement: s, balanceSheet: b, equity: e, cashFlow: c } = r;
  return {
    organization: org.name, from, to,
    parking: {
      total: toTugrik(total), vat: toTugrik(total - net), net: toTugrik(net),
      types: [...byType].map(([name, v]) => ({ name, amount: toTugrik(v) })).sort((x, y) => y.amount - x.amount),
      days: [...byDay].map(([date, v]) => ({ date, amount: toTugrik(v) })).sort((x, y) => (x.date < y.date ? -1 : 1)),
    },
    incomeStatement: {
      income: inTugrik(s.income), expense: inTugrik(s.expense),
      totalIncome: toTugrik(s.totalIncome), totalExpense: toTugrik(s.totalExpense), profit: toTugrik(s.profit),
    },
    balanceSheet: {
      assets: inTugrik(b.assets), liabilities: inTugrik(b.liabilities), equity: inTugrik(b.equity),
      totalAssets: toTugrik(b.totalAssets), totalLiabilities: toTugrik(b.totalLiabilities),
      totalEquity: toTugrik(b.totalEquity), balanced: b.balanced,
    },
    cashFlow: {
      opening: toTugrik(c.opening), closing: toTugrik(c.closing),
      sections: Object.entries(c.sections)
        .filter(([key, sec]) => key !== "opening" || sec.items.length)
        .map(([key, sec]) => ({
          name: SECTIONS[key], total: toTugrik(sec.total),
          items: sec.items.map((i) => ({ name: TYPES[i.type].label, amount: toTugrik(i.amount) })),
        })),
    },
    equity: [...e.rows, { ...e, name: "Нийт өмч" }].map((x) => ({
      name: x.name, opening: toTugrik(x.opening), change: toTugrik(x.change), closing: toTugrik(x.closing),
    })),
    hasOpeningBalance: r.hasOpeningBalance,
  };
}
