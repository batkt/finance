"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Icon from "./Icons";
import ThemeToggle from "./ThemeToggle";

const LINKS = [
  ["/dashboard", "Нүүр", "home"], ["/transactions", "Гүйлгээ", "transactions"], ["/accounts", "Данс", "accounts"],
  ["/debts", "Авлага, өглөг", "debts"], ["/parking", "Зогсоол", "parking"], ["/reports", "Тайлан", "reports"],
  ["/reconcile", "Тулгалт", "reconcile"], ["/settings", "Тохиргоо", "settings"],
];

function Brand() {
  return (
    <Link href="/dashboard" className="flex items-center gap-2.5 px-3 text-lg font-semibold tracking-tight">
      <span className="grid size-8 place-items-center rounded-lg bg-lime text-on-lime" aria-hidden="true">
        <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
          <path d="M6 17V12M12 17V7M18 17v-3" />
        </svg>
      </span>
      Санхүү
    </Link>
  );
}

function Links({ path }) {
  return (
    <nav aria-label="Үндсэн цэс" className="space-y-1">
      {LINKS.map(([href, label, icon]) => (
        <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-muted-foreground hover:bg-muted hover:text-foreground aria-[current]:bg-muted aria-[current]:font-semibold aria-[current]:text-foreground">
          <Icon name={icon} />
          {label}
          {path === href && <span className="ml-auto size-1.5 rounded-full bg-lime" aria-hidden="true" />}
        </Link>
      ))}
    </nav>
  );
}

export default function Nav({ orgs, orgId, ledgers, ledgerId, user }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const setScope = (org, ledger) => {
    document.cookie = `zf_scope=${org}.${ledger}; path=/; max-age=31536000; samesite=lax`;
    if (path === "/transactions") router.replace(path); // хуудасны дугаарыг эхнээс нь
    router.refresh();
  };
  async function logout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    window.location.assign("/");
  }
  const initials = user.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();

  return (
    <>
      {/* Том дэлгэц: зүүн талын тогтмол цэс */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col gap-8 border-r border-border bg-card px-4 py-6 lg:flex print:hidden">
        <Brand />
        <Links path={path} />
      </aside>

      {/* Утас, таблет: гулсаж гарах цэс */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Цэс">
          <button className="absolute inset-0 bg-foreground/30" aria-label="Цэс хаах" onClick={() => setOpen(false)} />
          <div className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-8 bg-card px-4 py-6">
            <div className="flex items-center justify-between"><Brand /><button className="icon-btn" aria-label="Цэс хаах" onClick={() => setOpen(false)}><Icon name="close" /></button></div>
            <Links path={path} />
          </div>
        </div>
      )}

      <header className="sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur lg:pl-64 print:hidden">
        <div className="flex items-center gap-2 px-3 py-3 md:px-6">
          <button className="icon-btn lg:hidden" aria-label="Цэс нээх" aria-expanded={open} onClick={() => setOpen(true)}><Icon name="menu" /></button>
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <select aria-label="Байгууллага" className="field w-auto! max-w-[50vw] sm:max-w-xs" value={orgId} onChange={(e) => setScope(e.target.value, "")}>
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
            <select aria-label="Систем" className="field w-auto! max-w-[40vw] sm:max-w-xs" value={ledgerId} onChange={(e) => setScope(orgId, e.target.value)}>
              <option value="">Бүх систем</option>
              {ledgers.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </div>
          <ThemeToggle />
          <div className="hidden items-center gap-2.5 rounded-xl border border-border bg-card py-1.5 pr-3 pl-1.5 md:flex">
            <span className="grid size-7 place-items-center rounded-lg bg-lime text-xs font-semibold text-on-lime" aria-hidden="true">{initials}</span>
            <span className="max-w-40 leading-tight"><span className="block truncate font-medium">{user.name}</span><span className="block truncate text-xs text-muted-foreground">{user.email}</span></span>
          </div>
          <button className="icon-btn" onClick={logout} aria-label="Гарах" title="Гарах"><Icon name="logout" /></button>
        </div>
      </header>
    </>
  );
}
