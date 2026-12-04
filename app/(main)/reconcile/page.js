import PageHead from "@/components/PageHead";
import { loadPage } from "@/lib/page";
import { listReconciliations } from "@/lib/finance/reconcile";
import { formatMoney } from "@/lib/finance/money";

export default async function Reconcile() {
  const { m, ledgers, scope } = await loadPage();
  const rows = await listReconciliations(m, scope);
  const name = Object.fromEntries(ledgers.map((l) => [String(l._id), l.name]));
  const pair = (r, key, label, fmt = formatMoney) => (
    <td data-label={label} className={`num ${r.source[key] !== r.finance[key] ? "font-semibold text-destructive" : ""}`}>
      {fmt(r.source[key])}<span className="block">{fmt(r.finance[key])}</span>
    </td>
  );
  return (
    <>
      <PageHead title="Тулгалт" sub="Эх системийн мэдүүлсэн дүн дээд мөрөнд, санхүүд бүртгэгдсэн дүн доод мөрөнд. Гараар нэмсэн гүйлгээ орохгүй." />
      <div className="box overflow-x-auto">
        <table className="ledger cards">
          <thead><tr><th>Хугацаа</th><th>Систем</th><th className="num">Орлого (₮)</th><th className="num">Зарлага (₮)</th><th className="num">Гүйлгээний тоо</th><th>Дүн</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td data-label="Хугацаа">{r.from === r.to ? r.from : `${r.from} / ${r.to}`}</td><td data-label="Систем">{name[r.ledgerId]}</td>
                {pair(r, "income", "Орлого (₮)")}{pair(r, "expense", "Зарлага (₮)")}{pair(r, "count", "Гүйлгээний тоо", String)}
                <td data-label="Дүн" className={r.matched ? "text-positive" : "font-semibold text-destructive"}>{r.matched ? "Таарсан" : "Зөрүүтэй"}</td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={6}>Тулгалт алга. Эх систем өдрийн нийт дүнгээ илгээмэгц энд гарна.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
