import Nav from "@/components/Nav";
import { loadPage } from "@/lib/page";

const option = (d) => ({ id: String(d._id), name: d.name });

export default async function MainLayout({ children }) {
  const { orgs, org, ledgers, ledger } = await loadPage();
  return (
    <>
      <Nav orgs={orgs.map(option)} orgId={String(org._id)} ledgers={ledgers.map(option)} ledgerId={ledger ? String(ledger._id) : ""} />
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6">{children}</main>
    </>
  );
}
