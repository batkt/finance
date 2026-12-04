import PageHead from "@/components/PageHead";
import { PrintButton } from "@/components/Actions";
import { Field } from "@/components/ApiForm";
import { loadPage } from "@/lib/page";
import { getReports } from "@/lib/finance/reports";
import { TYPES } from "@/lib/finance/journal";
import { formatMoney } from "@/lib/finance/money";
import { isDate, monthStart, today } from "@/lib/date";

const SECTION = { operating: "Үндсэн үйл ажиллагаа", investing: "Хөрөнгө оруулалт", financing: "Санхүүжилт", opening: "Эхний үлдэгдэл оруулсан" };

const Row = ({ name, amount, total }) => (
  <tr className={total ? "total" : ""}><td>{name}</td><td className="num">{formatMoney(amount)}</td></tr>
);
const Rows = ({ rows }) => rows.map((r) => <Row key={r.code + r.name} {...r} />);
const Report = ({ title, children }) => (
  <section className="box min-w-0 break-inside-avoid overflow-hidden"><h2 className="px-5 pt-5 pb-3">{title}</h2><div className="overflow-x-auto"><table className="ledger">{children}</table></div></section>
);

export default async function Reports({ searchParams }) {
  const q = await searchParams;
  const { m, org, ledger, scope } = await loadPage();
  const valid = isDate(String(q.from)) && isDate(String(q.to)) && q.from <= q.to;
  const from = valid ? q.from : monthStart();
  const to = valid ? q.to : today();
  const { incomeStatement: s, balanceSheet: b, cashFlow: c, equity: e, hasOpeningBalance } = await getReports(m, { ...scope, from, to });
  return (
    <>
      <PageHead title="Санхүүгийн тайлан" sub={`${org.name}, ${ledger?.name || "бүх систем"}, ${from}-аас ${to} хүртэл, төгрөгөөр`} />
      <form className="box flex flex-wrap items-end gap-3 p-4 print:hidden">
        <Field label="Эхлэх" name="from" type="date" defaultValue={from} required />
        <Field label="Дуусах" name="to" type="date" defaultValue={to} required />
        <button className="btn">Харах</button>
        <PrintButton />
      </form>
      {q.from && !valid && <p role="alert" className="text-destructive">Огноо буруу байсан тул энэ сарын тайланг харуулж байна.</p>}
      {!b.balanced && <p role="alert" className="text-destructive">Баланс тэнцэхгүй байна. Өгөгдлийг шалгах шаардлагатай.</p>}
      {!hasOpeningBalance && (
        <p className="rounded-xl bg-muted p-4">Эхний үлдэгдэл оруулаагүй тул баланс зөвхөн бүртгэсэн гүйлгээг харуулна. Гүйлгээ хэсэгт «Эхний үлдэгдэл» төрлөөр оруулна.</p>
      )}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Report title="Санхүүгийн байдлын тайлан">
          <tbody>
            <Rows rows={b.assets} /><Row total name="Нийт хөрөнгө" amount={b.totalAssets} />
            <Rows rows={b.liabilities} /><Row total name="Нийт өр төлбөр" amount={b.totalLiabilities} />
            <Rows rows={b.equity} /><Row total name="Нийт өмч" amount={b.totalEquity} />
            <Row total name="Өр төлбөр ба өмчийн дүн" amount={b.totalLiabilities + b.totalEquity} />
          </tbody>
        </Report>
        <Report title="Орлогын дэлгэрэнгүй тайлан">
          <tbody>
            <Rows rows={s.income} /><Row total name="Нийт орлого" amount={s.totalIncome} />
            <Rows rows={s.expense} /><Row total name="Нийт зардал" amount={s.totalExpense} />
            <Row total name={s.profit < 0 ? "Алдагдал" : "Ашиг"} amount={s.profit} />
          </tbody>
        </Report>
        <Report title="Мөнгөн гүйлгээний тайлан">
          <tbody>
            <Row name="Эхний мөнгө" amount={c.opening} />
            {Object.entries(c.sections).flatMap(([key, sec]) =>
              key === "opening" && !sec.items.length ? [] : [
                ...sec.items.map((i) => <Row key={i.type} name={TYPES[i.type].label} amount={i.amount} />),
                <Row key={key} total name={SECTION[key]} amount={sec.total} />,
              ]
            )}
            <Row total name="Эцсийн мөнгө" amount={c.closing} />
          </tbody>
        </Report>
        <Report title="Өмчийн өөрчлөлтийн тайлан">
          <thead><tr><th>Өмч</th><th className="num">Эхний</th><th className="num">Өөрчлөлт</th><th className="num">Эцсийн</th></tr></thead>
          <tbody>
            {[...e.rows, { ...e, name: "Нийт өмч", total: true }].map((r) => (
              <tr key={r.name} className={r.total ? "total" : ""}>
                <td>{r.name}</td><td className="num">{formatMoney(r.opening)}</td><td className="num">{formatMoney(r.change)}</td><td className="num">{formatMoney(r.closing)}</td>
              </tr>
            ))}
          </tbody>
        </Report>
      </div>
    </>
  );
}
