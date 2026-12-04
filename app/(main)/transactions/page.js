import PageHead from "@/components/PageHead";
import Link from "next/link";
import TransactionForm from "@/components/TransactionForm";
import { VoidButton } from "@/components/Actions";
import { loadPage } from "@/lib/page";
import { listAccounts } from "@/lib/finance/accounts";
import { listTransactions } from "@/lib/finance/transaction";
import { TYPES } from "@/lib/finance/journal";
import { formatMoney } from "@/lib/finance/money";
import { today } from "@/lib/date";

export default async function Transactions({ searchParams }) {
  const q = await searchParams;
  const { m, org, ledgers, ledger, scope, canWrite } = await loadPage();
  const type = Object.hasOwn(TYPES, String(q.type)) ? q.type : undefined;
  const page = Math.min(Math.max(parseInt(q.page, 10) || 1, 1), 10000);
  const [accounts, { rows, hasMore }] = await Promise.all([
    listAccounts(m, org._id), listTransactions(m, { ...scope, type, page }),
  ]);
  const ledgerName = Object.fromEntries(ledgers.map((l) => [String(l._id), l.name]));
  const accountName = Object.fromEntries(accounts.map((a) => [a.code, a.name]));
  const href = (t, p) => "/transactions?" + new URLSearchParams({ ...(t && { type: t }), page: p });
  return (
    <>
      <PageHead title="Гүйлгээ" sub="Орлого, зарлага бүртгэх, хүчингүй болгох." />
      {canWrite && (
        <section className="box p-5">
          <TransactionForm today={today()} ledgerId={String((ledger || ledgers[0])._id)}
            ledgers={ledgers.map((l) => ({ id: String(l._id), name: l.name }))}
            accounts={accounts.map(({ code, name, role }) => ({ code, name, role }))} />
        </section>
      )}
      <nav className="inline-flex gap-1 rounded-xl bg-card p-1" aria-label="Шүүлт">
        {[[undefined, "Бүгд"], ["income", "Орлого"], ["expense", "Зарлага"]].map(([t, label]) => (
          <Link key={label} href={href(t, 1)} aria-current={t === type ? "page" : undefined} className="rounded-lg px-4 py-1.5 text-muted-foreground hover:text-foreground aria-[current]:bg-primary aria-[current]:font-semibold aria-[current]:text-primary-foreground">{label}</Link>
        ))}
      </nav>
      <div className="box overflow-x-auto">
        <table className="ledger cards">
          <thead><tr><th>Огноо</th><th>Гүйлгээ</th><th>Дебит</th><th>Кредит</th><th className="num">Дүн (₮)</th><th>Эх систем</th><th><span className="sr-only">Үйлдэл</span></th></tr></thead>
          <tbody>
            {rows.map((t) => {
              const isVoid = t.status === "void";
              return (
                <tr key={String(t._id)} className={isVoid ? "text-muted-foreground line-through" : ""}>
                  <td data-label="Огноо" className="whitespace-nowrap">{t.date}</td>
                  <td data-label="Гүйлгээ">{TYPES[t.type].label}<span className="block text-muted-foreground">{[t.counterparty, t.description].filter(Boolean).join(", ")}</span></td>
                  <td data-label="Дебит">{accountName[t.lines.find((l) => l.debit).accountCode]}</td>
                  <td data-label="Кредит">{t.lines.filter((l) => l.credit).map((l) => accountName[l.accountCode]).join(", ")}</td>
                  <td data-label="Дүн (₮)" className="num">{formatMoney(t.amount)}</td>
                  <td data-label="Эх систем">{ledgerName[String(t.ledgerId)]}<span className="block text-muted-foreground">{t.source === "manual" ? "Гараар" : t.eventId}</span></td>
                  <td>{isVoid ? `Хүчингүй: ${t.voidReason}` : canWrite && t.source === "manual" && <VoidButton id={String(t._id)} ledgerId={String(t.ledgerId)} />}</td>
                </tr>
              );
            })}
            {!rows.length && <tr><td colSpan={7}>Гүйлгээ алга. Эхний орлого, зарлагаа дээрх маягтаар бүртгээрэй.</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="flex gap-3">
        {page > 1 && <Link className="btn-quiet" href={href(type, page - 1)}>Өмнөх</Link>}
        {hasMore && <Link className="btn-quiet" href={href(type, page + 1)}>Дараах</Link>}
      </div>
    </>
  );
}
