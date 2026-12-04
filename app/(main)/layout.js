import Nav from "@/components/Nav";
import { loadPage } from "@/lib/page";

const option = (d) => ({ id: String(d._id), name: d.name });

export default async function MainLayout({ children }) {
  const { orgs, org, ledgers, ledger, user } = await loadPage();
  return (
    <>
      <Nav orgs={orgs.map(option)} orgId={String(org._id)} ledgers={ledgers.map(option)} ledgerId={ledger ? String(ledger._id) : ""}
        user={{ name: user.name, email: user.email }} />
      <main className="space-y-5 px-3 py-5 md:px-6 md:py-6 lg:ml-64 print:ml-0">
        <div className="mx-auto max-w-7xl space-y-5">{children}</div>
      </main>
    </>
  );
}
