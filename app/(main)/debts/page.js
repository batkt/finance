import PageHead from "@/components/PageHead";
import { loadPage } from "@/lib/page";
import { getDebts } from "@/lib/finance/reports";
import { formatMoney } from "@/lib/finance/money";

function Debts({ title, rows, empty }) {
  return (
    <section className="box overflow-hidden">
      <h2 className="px-5 pt-5 pb-3">{title}</h2>
      <table className="ledger">
        <thead><tr><th>Харилцагч</th><th className="num">Үлдэгдэл (₮)</th></tr></thead>
        <tbody>
          {rows.map((r) => <tr key={r.counterparty}><td>{r.counterparty}</td><td className="num">{formatMoney(r.amount)}</td></tr>)}
          {!rows.length && <tr><td colSpan={2}>{empty}</td></tr>}
          <tr className="total"><td>Нийт</td><td className="num">{formatMoney(rows.reduce((s, r) => s + r.amount, 0))}</td></tr>
        </tbody>
      </table>
    </section>
  );
}

export default async function DebtsPage() {
  const { m, scope } = await loadPage();
  const { receivable, payable } = await getDebts(m, scope);
  return (
    <>
      <PageHead title="Авлага, өглөг" sub="Харилцагч бүрийн төлөгдөөгүй үлдэгдэл." />
      <div className="grid gap-6 md:grid-cols-2">
        <Debts title="Бидэнд төлөх" rows={receivable} empty="Авлага алга" />
        <Debts title="Бидний төлөх" rows={payable} empty="Өглөг алга" />
      </div>
    </>
  );
}
