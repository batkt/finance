import Link from "next/link";
import ApiForm, { Field } from "@/components/ApiForm";
import { DisconnectButton } from "@/components/Actions";
import { loadPage } from "@/lib/page";
import { listAccounts } from "@/lib/finance/accounts";
import { accountOf } from "@/lib/sources/parkingApi";
import { formatMoney } from "@/lib/finance/money";
import { addDays, today } from "@/lib/date";

const STATUS = { ok: "Таарсан", empty: "Өгөгдөлгүй", unknown: "Төрөл сонгоно", error: "Алдаа" };

export default async function Parking() {
  const { m, org, ledgers, role, canWrite } = await loadPage();
  const ledger = ledgers.find((l) => l.system === "parkease");
  if (!ledger)
    return (
      <>
        <h1>Зогсоол</h1>
        <p>Parkease дэвтэр алга. <Link className="underline" href="/settings">Тохиргоо</Link> хэсэгт системээ нэмээд буцаж ирнэ үү.</p>
      </>
    );

  const ledgerId = String(ledger._id);
  const [source, accounts] = await Promise.all([m.Source.findOne({ ledgerId }).lean(), listAccounts(m, org._id)]);
  const money = accounts.filter((a) => a.role === "cash" || a.role === "bank");
  const days = source?.lastRun?.days || [];
  const mapped = source?.mapping || [];
  const types = [...new Set([...days.flatMap((d) => d.types || []), ...mapped.map((x) => x.type)])].sort();
  const yesterday = addDays(today(), -1);
  return (
    <>
      <h1>Зогсоол</h1>
      {!source && role !== "owner" && <p>Зогсоол холбоогүй байна. Эзэмшигч холбоно.</p>}
      {source && canWrite && (
        <section className="sheet space-y-4 p-4">
          <h2>Орлого татах</h2>
          <ApiForm url="/api/v1/sources/sync" values={{ ledgerId }} submit="Татах" done="Таталт дууслаа. Үр дүнг доороос харна уу" className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Эхлэх өдөр" name="from" type="date" defaultValue={yesterday} max={yesterday} required />
              <Field label="Дуусах өдөр (31 хүртэл хоног)" name="to" type="date" defaultValue={yesterday} max={yesterday} required />
            </div>
          </ApiForm>
        </section>
      )}
      {source && canWrite && types.length > 0 && (
        <section className="sheet space-y-4 p-4">
          <h2>Төлбөрийн төрөл аль дансанд орох вэ</h2>
          <p className="max-w-prose text-soft">Өөр банкны данс бол эхлээд <Link className="underline" href="/accounts">Данс</Link> хэсэгт нэмнэ. Өөрчилсний дараа өдрөө дахин татна.</p>
          {types.map((type) => (
            <ApiForm key={type} url="/api/v1/sources/mapping" values={{ ledgerId, type }} submit="Хадгалах" done="Хадгаллаа" className="flex flex-wrap items-end gap-3 border-b border-rule pb-4">
              <Field label={type}>
                <select name="to" className="field" defaultValue={accountOf(type, mapped) || ""} required>
                  <option value="" disabled>Сонгоно уу</option>
                  {money.map((a) => <option key={a.code} value={a.code}>{a.name}</option>)}
                  <option value="skip">Орлого биш (хөнгөлөлт г.м.)</option>
                </select>
              </Field>
            </ApiForm>
          ))}
        </section>
      )}
      {source && (
        <section className="space-y-3">
          <h2>Сүүлийн таталт</h2>
          <div className="sheet overflow-x-auto">
            <table className="ledger">
              <thead><tr><th>Өдөр</th><th className="num">Орлого (₮)</th><th>Төлөв</th><th>Тайлбар</th></tr></thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date}>
                    <td className="whitespace-nowrap">{d.date}</td>
                    <td className="num">{d.income === undefined ? "" : formatMoney(d.income)}</td>
                    <td className={d.status === "ok" ? "text-green" : d.status === "empty" ? "" : "font-semibold text-red"}>{STATUS[d.status]}</td>
                    <td>{d.message}</td>
                  </tr>
                ))}
                {!days.length && <tr><td colSpan={4}>Одоогоор татаагүй байна.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {role === "owner" && (
        <section className="sheet space-y-4 p-4">
          <h2>{source ? "Холболт солих" : "Зогсоол холбох"}</h2>
          <p className="max-w-prose text-soft">Diamond-д өгдөг шиг Rently, Parkease-ээс олгосон токеныг оруулна. Өдрийн нэгтгэлийг уншина, зогсоолын бүртгэлийг өөрчлөхгүй.</p>
          <ApiForm url="/api/v1/sources" values={{ ledgerId }} submit={source ? "Шинэчлэх" : "Холбох"} done="Холбогдлоо" className="space-y-4">
            <Field label="Токен" name="token" type="password" autoComplete="off" required />
            <Field label="barilgiinId (заавал биш)" name="barilgiinId" defaultValue={source?.barilgiinId || ""} pattern="[0-9a-fA-F]{24}" autoComplete="off" />
            <Field label="НӨАТ">
              <select name="vat" className="field" defaultValue={source ? String(source.vat) : "true"} required>
                <option value="" disabled>Сонгоно уу</option>
                <option value="true">Дүнд 10% НӨАТ багтсан, өглөгт салгана</option>
                <option value="false">НӨАТ төлөгч биш</option>
              </select>
            </Field>
          </ApiForm>
          {source && <DisconnectButton ledgerId={ledgerId} />}
        </section>
      )}
    </>
  );
}
