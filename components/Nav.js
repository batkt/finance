"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const LINKS = [
  ["/dashboard", "Нүүр"], ["/transactions", "Гүйлгээ"], ["/accounts", "Данс"], ["/debts", "Авлага, өглөг"],
  ["/parking", "Зогсоол"], ["/reports", "Тайлан"], ["/reconcile", "Тулгалт"], ["/settings", "Тохиргоо"],
];

export default function Nav({ orgs, orgId, ledgers, ledgerId }) {
  const path = usePathname();
  const router = useRouter();
  const setScope = (org, ledger) => {
    document.cookie = `zf_scope=${org}.${ledger}; path=/; max-age=31536000; samesite=lax`;
    if (path === "/transactions") router.replace(path); // хуудасны дугаарыг эхнээс нь
    router.refresh();
  };
  async function logout() {
    await fetch("/api/v1/auth/logout", { method: "POST" });
    window.location.assign("/login");
  }
  return (
    <header className="border-b-2 border-ink bg-sheet print:hidden">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 pt-3">
        <strong className="mr-auto text-lg">ZevFinance</strong>
        <select aria-label="Байгууллага" className="field !w-auto max-w-full !py-1" value={orgId} onChange={(e) => setScope(e.target.value, "")}>
          {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
        </select>
        <select aria-label="Систем" className="field !w-auto !py-1" value={ledgerId} onChange={(e) => setScope(orgId, e.target.value)}>
          <option value="">Бүх систем</option>
          {ledgers.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <button className="btn-quiet" onClick={logout}>Гарах</button>
      </div>
      <nav className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-2 pt-2">
        {LINKS.map(([href, label]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className="px-3 py-2 whitespace-nowrap text-soft hover:text-ink aria-[current]:bg-ink aria-[current]:text-white">
            {label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
