import Link from "next/link";
import Icon from "@/components/Icons";
import { Breakdown, DailyBars, Gauge } from "@/components/Charts";
import { loadPage } from "@/lib/page";
import { getDaily, getReports } from "@/lib/finance/reports";
import { listTransactions } from "@/lib/finance/transaction";
import { TYPES } from "@/lib/finance/journal";
import { formatMoney } from "@/lib/finance/money";
import { monthStart, shiftMonth, today } from "@/lib/date";

const MONTHS = ["1-р сар", "2-р сар", "3-р сар", "4-р сар", "5-р сар", "6-р сар", "7-р сар", "8-р сар", "9-р сар", "10-р сар", "11-р сар", "12-р сар"];

// Мөнгө орж ирсэн, гарсан эсэхийг журналын талаас нь тодорхойлно
const MONEY_SIDES = ["money", "settle"];
const direction = (type) => (MONEY_SIDES.includes(TYPES[type].debit) ? "in" : MONEY_SIDES.includes(TYPES[type].credit) ? "out" : "swap");

/** Өмнөх сарын мөн үетэй харьцуулсан өөрчлөлт */
function Delta({ now, before, invert = false }) {
  if (!before) return <span className="text-xs text-muted-foreground">Өмнөх сард бүртгэл алга</span>;
  const change = ((now - before) / Math.abs(before)) * 100;
  const good = invert ? change <= 0 : change >= 0;
  return (
    <span className="text-xs text-muted-foreground">
      <span className={`font-semibold ${good ? "text-positive" : "text-destructive"}`}>{change >= 0 ? "▲" : "▼"} {Math.abs(change).toFixed(1)}%</span>{" "}
      өмнөх сарын энэ үеэс
    </span>
  );
}

function Stat({ label, amount, children }) {
  return (
    <div className="space-y-1 py-4 first:pt-0 last:pb-0">
      <p className="text-muted-foreground">{label}</p>
      <p className="figure text-2xl">{formatMoney(amount)}<span className="ml-0.5 text-lg text-muted-foreground">₮</span></p>
      {children}
    </div>
  );
}

export default async function Dashboard() {
  const { m, scope, ledgers } = await loadPage();
  const from = monthStart();
  const to = today();
  const [now, before, days, recent] = await Promise.all([
    getReports(m, { ...scope, from, to }),
    getReports(m, { ...scope, from: shiftMonth(from, -1), to: shiftMonth(to, -1) }),
    getDaily(m, { ...scope, from, to }),
    listTransactions(m, { ...scope, page: 1, limit: 6 }),
  ]);
  const s = now.incomeStatement;
  const p = before.incomeStatement;
  const balance = (roles) => now.accounts.filter((a) => roles.includes(a.role)).reduce((t, a) => t + a.closing, 0);
  const cash = balance(["cash", "bank"]);
  const margin = s.totalIncome > 0 ? (s.profit / s.totalIncome) * 100 : null;
  const ledgerName = Object.fromEntries(ledgers.map((l) => [String(l._id), l.name]));
  const month = MONTHS[Number(to.slice(5, 7)) - 1];

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-muted-foreground">{to.slice(0, 4)} оны {month}</p>
          <h1>Санхүүгийн тойм</h1>
        </div>
        <Link className="btn" href="/transactions"><Icon name="plus" className="size-4" />Гүйлгээ бүртгэх</Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="box lg:col-span-8">
          <div className="panel-head pb-4">
            <div>
              <p className="text-muted-foreground">Касс, банкны үлдэгдэл</p>
              <p className="figure mt-1 text-4xl">{formatMoney(cash)}<span className="ml-1 text-2xl text-muted-foreground">₮</span></p>
            </div>
            <div className="flex gap-2" aria-hidden="true">
              <span className="chip"><span className="size-2 rounded-full bg-lime" />Орлого</span>
              <span className="chip"><span className="size-2 rounded-full bg-orange" />Зарлага</span>
            </div>
          </div>
          <DailyBars days={days} />
        </section>

        <section className="box divide-y divide-border p-5 lg:col-span-4">
          <Stat label="Нийт орлого" amount={s.totalIncome}><Delta now={s.totalIncome} before={p.totalIncome} /></Stat>
          <Stat label="Нийт зарлага" amount={s.totalExpense}><Delta now={s.totalExpense} before={p.totalExpense} invert /></Stat>
          <Stat label={s.profit < 0 ? "Алдагдал" : "Цэвэр ашиг"} amount={Math.abs(s.profit)}><Delta now={s.profit} before={p.profit} /></Stat>
        </section>

        <section className="box lg:col-span-4">
          <div className="panel-head pb-4">
            <div><h2>Зардлын бүтэц</h2><p className="text-muted-foreground">Энэ сар, ангиллаар</p></div>
            <p className="figure text-xl">{formatMoney(s.totalExpense)}₮</p>
          </div>
          <Breakdown rows={s.expense} total={s.totalExpense} />
        </section>

        <section className="box flex flex-col lg:col-span-4">
          <div className="panel-head"><div><h2>Ашгийн хувь</h2><p className="text-muted-foreground">Орлогын хэдэн хувь нь үлдэв</p></div></div>
          <div className="flex flex-1 flex-col items-center justify-center px-5 pt-4 pb-5">
            <div className="relative w-full max-w-64">
              <Gauge percent={margin} />
              <p className="absolute inset-x-0 bottom-0 text-center figure">{margin === null ? "—" : `${Math.round(margin)}%`}</p>
            </div>
            <dl className="mt-5 grid w-full grid-cols-2 gap-3">
              <div className="rounded-xl bg-muted p-3"><dt className="text-muted-foreground">Авлага</dt><dd className="mt-0.5 font-semibold tabular-nums">{formatMoney(balance(["receivable"]))}₮</dd></div>
              <div className="rounded-xl bg-muted p-3"><dt className="text-muted-foreground">Өглөг</dt><dd className="mt-0.5 font-semibold tabular-nums">{formatMoney(balance(["payable"]))}₮</dd></div>
            </dl>
          </div>
        </section>

        <section className="box lg:col-span-4">
          <div className="panel-head pb-2">
            <h2>Сүүлийн гүйлгээ</h2>
            <Link href="/transactions" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">Бүгдийг харах</Link>
          </div>
          {recent.rows.length ? (
            <ul className="px-3 pb-3">
              {recent.rows.map((t) => {
                const dir = direction(t.type);
                const voided = t.status === "void";
                return (
                  <li key={String(t._id)} className={`flex items-center gap-3 rounded-xl px-2 py-2.5 ${voided ? "opacity-50" : ""}`}>
                    <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${dir === "in" ? "bg-lime text-on-lime" : dir === "out" ? "bg-orange text-on-lime" : "bg-muted"}`}>
                      <Icon name={dir} className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className={`block truncate font-medium ${voided ? "line-through" : ""}`}>{t.counterparty || t.description || TYPES[t.type].label}</span>
                      <span className="block truncate text-xs text-muted-foreground">{t.date}, {ledgerName[String(t.ledgerId)]}</span>
                    </span>
                    <span className={`num font-semibold ${dir === "in" ? "text-positive" : ""}`}>{dir === "in" ? "+" : dir === "out" ? "−" : ""}{formatMoney(t.amount)}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-5 pb-5 text-muted-foreground">Гүйлгээ алга. «Гүйлгээ бүртгэх» товчоор эхний орлогоо оруулна уу.</p>
          )}
        </section>
      </div>
    </>
  );
}
