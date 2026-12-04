import ApiForm, { Field } from "@/components/ApiForm";
import { loadPage } from "@/lib/page";
import { getReports } from "@/lib/finance/reports";
import { CUSTOM_ROLES } from "@/lib/finance/chart";
import { formatMoney } from "@/lib/finance/money";
import { monthStart, today } from "@/lib/date";

const KIND = { asset: "Хөрөнгө", liability: "Өр төлбөр", equity: "Өмч", income: "Орлого", expense: "Зардал" };

export default async function Accounts() {
  const { m, org, scope, canWrite } = await loadPage();
  const { accounts } = await getReports(m, { ...scope, from: monthStart(), to: today() });
  return (
    <>
      <h1>Данс</h1>
      <div className="sheet overflow-x-auto">
        <table className="ledger">
          <thead><tr><th>Код</th><th>Нэр</th><th>Төрөл</th><th className="num">Үлдэгдэл (₮)</th></tr></thead>
          <tbody>
            {accounts.map((a) => <tr key={a.code}><td>{a.code}</td><td>{a.name}</td><td>{KIND[a.kind]}</td><td className="num">{formatMoney(a.closing)}</td></tr>)}
          </tbody>
        </table>
      </div>
      {canWrite && (
        <section className="sheet space-y-4 p-4">
          <h2>Данс, ангилал нэмэх</h2>
          <ApiForm url="/api/v1/accounts" values={{ organizationId: String(org._id) }} submit="Нэмэх" done="Нэмлээ" className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Төрөл">
                <select name="role" className="field">{Object.entries(CUSTOM_ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              </Field>
              <Field label="Код (4-8 орон)" name="code" pattern="[0-9]{4,8}" inputMode="numeric" required />
              <Field label="Нэр" name="name" required />
            </div>
          </ApiForm>
        </section>
      )}
    </>
  );
}
