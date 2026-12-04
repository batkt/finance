import { loadPage } from "@/lib/page";
import { listReconciliations } from "@/lib/finance/reconcile";
import { formatMoney } from "@/lib/finance/money";

export default async function Reconcile() {
  const { m, ledgers, scope } = await loadPage();
  const rows = await listReconciliations(m, scope);
  const name = Object.fromEntries(ledgers.map((l) => [String(l._id), l.name]));
  const pair = (r, key, fmt = formatMoney) => (
    <td className={`num ${r.source[key] !== r.finance[key] ? "font-semibold text-red" : ""}`}>
      {fmt(r.source[key])}<span className="block">{fmt(r.finance[key])}</span>
    </td>
  );
  return (
    <>
      <h1>Тулгалт</h1>
      <p className="max-w-prose text-soft">Эх системийн мэдүүлсэн дүн дээд мөрөнд, ZevFinance-д бүртгэгдсэн дүн доод мөрөнд байна. Гараар нэмсэн гүйлгээ орохгүй.</p>
      <div className="sheet overflow-x-auto">
        <table className="ledger">
          <thead><tr><th>Хугацаа</th><th>Систем</th><th className="num">Орлого (₮)</th><th className="num">Зарлага (₮)</th><th className="num">Гүйлгээний тоо</th><th>Дүн</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.from === r.to ? r.from : `${r.from} / ${r.to}`}</td><td>{name[r.ledgerId]}</td>
                {pair(r, "income")}{pair(r, "expense")}{pair(r, "count", String)}
                <td className={r.matched ? "text-green" : "font-semibold text-red"}>{r.matched ? "Таарсан" : "Зөрүүтэй"}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6}>Тулгалт алга. Эх систем өдрийн нийт дүнгээ илгээмэгц энд гарна.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
