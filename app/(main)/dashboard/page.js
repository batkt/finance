import Link from "next/link";
import { loadPage } from "@/lib/page";
import { getReports } from "@/lib/finance/reports";
import { formatMoney } from "@/lib/finance/money";
import { monthStart, today } from "@/lib/date";

function Side({ title, rows, total, empty }) {
  return (
    <section className="flex flex-col">
      <h2 className="border-b-2 border-ink px-4 py-2 text-center">{title}</h2>
      <ul className="flex-1 py-2">
        {rows.map((r) => (
          <li key={r.code} className="flex justify-between gap-4 px-4 py-1.5"><span>{r.name}</span><span className="num">{formatMoney(r.amount)}</span></li>
        ))}
        {!rows.length && <li className="px-4 py-1.5 text-soft">{empty}</li>}
      </ul>
      <p className="flex justify-between border-t border-rule px-4 py-3 text-xl font-semibold"><span>Нийт</span><span className="num">{formatMoney(total)}</span></p>
    </section>
  );
}

export default async function Dashboard() {
  const { m, scope } = await loadPage();
  const { incomeStatement: s, accounts } = await getReports(m, { ...scope, from: monthStart(), to: today() });
  const balance = (roles) => accounts.filter((a) => roles.includes(a.role)).reduce((t, a) => t + a.closing, 0);
  const balances = [["Касс, банк", balance(["cash", "bank"])], ["Авлага", balance(["receivable"])], ["Өглөг", balance(["payable"])]];
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1>Энэ сарын орлого, зарлага (₮)</h1>
        <Link className="btn" href="/transactions">Гүйлгээ бүртгэх</Link>
      </div>
      <div className="sheet">
        <div className="grid divide-ink max-md:divide-y-2 md:grid-cols-2 md:divide-x-2">
          <Side title="Орлого" rows={s.income} total={s.totalIncome} empty="Энэ сард орлого бүртгээгүй" />
          <Side title="Зарлага" rows={s.expense} total={s.totalExpense} empty="Энэ сард зарлага бүртгээгүй" />
        </div>
        <p className={`flex justify-between border-t-2 border-ink px-4 py-4 text-2xl font-semibold text-white ${s.profit < 0 ? "bg-red" : "bg-green"}`}>
          <span>{s.profit < 0 ? "Алдагдал" : "Ашиг"}</span><span className="num">{formatMoney(Math.abs(s.profit))}</span>
        </p>
      </div>
      <dl className="grid gap-x-8 gap-y-2 sm:grid-cols-3">
        {balances.map(([label, value]) => (
          <div key={label} className="flex justify-between border-b border-rule py-2"><dt>{label}</dt><dd className="num font-semibold">{formatMoney(value)}</dd></div>
        ))}
      </dl>
    </>
  );
}
