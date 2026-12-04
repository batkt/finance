import { formatCompact, formatMoney } from "@/lib/finance/money";

const niceMax = (v) => {
  if (v <= 0) return 100;
  const step = 10 ** Math.floor(Math.log10(v));
  return Math.ceil(v / step) * step;
};

/** Өдөр бүрийн орлого (лайм) ба зарлага (улбар шар) — ташуу зураастай багана */
export function DailyBars({ days }) {
  const max = niceMax(Math.max(...days.flatMap((d) => [d.income, d.expense])));
  const ticks = [max, max / 2, 0];
  const empty = days.every((d) => !d.income && !d.expense);
  const label = (d) => `${d.date}: орлого ${formatMoney(d.income)}₮, зарлага ${formatMoney(d.expense)}₮`;
  const every = Math.ceil(days.length / 10);
  return (
    <figure className="relative px-5 pb-5" aria-label="Өдөр бүрийн орлого, зарлага">
      <div className="flex gap-3">
        <div className="flex h-56 flex-col justify-between pb-6 text-right text-xs text-muted-foreground tabular-nums" aria-hidden="true">
          {ticks.map((t) => <span key={t} className="-translate-y-1/2 first:translate-y-0 last:translate-y-0">{formatCompact(t)}</span>)}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between" aria-hidden="true">
            {ticks.map((t) => <span key={t} className="border-t border-dashed border-border" />)}
          </div>
          <ol className="relative flex h-56 items-end gap-[3px] sm:gap-1.5">
            {days.map((d, i) => (
              <li key={d.date} className="group flex h-full min-w-0 flex-1 flex-col justify-end" title={label(d)}>
                <span className="sr-only">{label(d)}</span>
                <div className="flex h-[calc(100%-1.5rem)] items-end justify-center gap-px rounded-md group-hover:bg-muted sm:gap-0.5">
                  <span className="hatch w-1/2 max-w-3 rounded-t-[4px] bg-lime" style={{ height: `${(d.income / max) * 100}%` }} />
                  <span className="hatch w-1/2 max-w-3 rounded-t-[4px] bg-orange" style={{ height: `${(d.expense / max) * 100}%` }} />
                </div>
                <span className="h-6 pt-1.5 text-center text-[11px] text-muted-foreground tabular-nums" aria-hidden="true">
                  {i % every === 0 ? Number(d.date.slice(8)) : ""}
                </span>
              </li>
            ))}
          </ol>
          {empty && <p className="absolute inset-0 grid place-items-center pb-6 text-muted-foreground">Энэ сард гүйлгээ бүртгээгүй байна</p>}
        </div>
      </div>
    </figure>
  );
}

/** Хагас тойрог хэмжүүр: 0–100% */
export function Gauge({ percent }) {
  const p = Math.max(0, Math.min(100, percent ?? 0));
  const arc = "M 12 60 A 48 48 0 0 1 108 60";
  const len = Math.PI * 48;
  return (
    <svg viewBox="0 0 120 66" className="w-full max-w-64" role="img" aria-label={`${Math.round(p)}%`}>
      <path d={arc} fill="none" stroke="var(--color-muted)" strokeWidth="14" strokeLinecap="round" />
      <path d={arc} fill="none" stroke="var(--color-lime)" strokeWidth="14" strokeLinecap="round"
        strokeDasharray={`${(p / 100) * len} ${len}`} style={{ opacity: percent === null ? 0 : 1 }} />
    </svg>
  );
}

const SEGMENT = ["bg-lime", "bg-orange", "bg-yellow", "bg-sage", "bg-muted-foreground/40"];

/** Зардлын бүтэц: нэг хэвтээ туузад хувиар, доор нь тайлбар */
export function Breakdown({ rows, total }) {
  const top = rows.toSorted((a, b) => b.amount - a.amount);
  const shown = top.slice(0, 4);
  const rest = top.slice(4).reduce((s, r) => s + r.amount, 0);
  const items = rest ? [...shown, { code: "rest", name: "Бусад", amount: rest }] : shown;
  const pct = (v) => (total > 0 ? Math.round((v / total) * 100) : 0);
  if (!items.length) return <p className="px-5 pb-5 text-muted-foreground">Энэ сард зардал бүртгээгүй байна</p>;
  return (
    <div className="space-y-4 px-5 pb-5">
      <div className="flex h-7 gap-1 overflow-hidden" aria-hidden="true">
        {items.map((r, i) => (
          <span key={r.code} className={`hatch rounded-md ${SEGMENT[i]}`} style={{ width: `${Math.max(pct(r.amount), 2)}%` }} />
        ))}
      </div>
      <ul className="space-y-2">
        {items.map((r, i) => (
          <li key={r.code} className="flex items-center gap-2.5">
            <span className={`size-2.5 shrink-0 rounded-[3px] ${SEGMENT[i]}`} aria-hidden="true" />
            <span className="min-w-0 flex-1 truncate">{r.name}</span>
            <span className="text-muted-foreground tabular-nums">{formatMoney(r.amount)}</span>
            <span className="w-10 text-right font-medium tabular-nums">{pct(r.amount)}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
