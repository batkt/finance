import PageHead from "@/components/PageHead";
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
        <PageHead title="Зогсоол" />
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
      <PageHead title="Зогсоол" sub="Parkease-ийн өдрийн орлогыг татаж санхүүд бүртгэнэ." />
      {!source && role !== "owner" && <p>Зогсоол холбоогүй байна. Эзэмшигч холбоно.</p>}
      {source && canWrite && (
        <section className="box space-y-4 p-5">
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
        <section className="box space-y-4 p-5">
          <h2>Төлбөрийн төрөл аль дансанд орох вэ</h2>
          <p className="max-w-prose text-muted-foreground">Өөр банкны данс бол эхлээд <Link className="underline" href="/accounts">Данс</Link> хэсэгт нэмнэ. Өөрчилсний дараа өдрөө дахин татна.</p>
          {types.map((type) => (
            <ApiForm key={type} url="/api/v1/sources/mapping" values={{ ledgerId, type }} submit="Хадгалах" done="Хадгаллаа" className="flex flex-wrap items-end gap-3 border-b border-border pb-4">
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
        <section className="box overflow-hidden">
          <h2 className="px-5 pt-5 pb-3">Сүүлийн таталт</h2>
          <div className="overflow-x-auto">
            <table className="ledger cards">
              <thead><tr><th>Өдөр</th><th className="num">Орлого (₮)</th><th>Төлөв</th><th>Тайлбар</th></tr></thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.date}>
                    <td data-label="Өдөр" className="whitespace-nowrap">{d.date}</td>
                    <td data-label="Орлого (₮)" className="num">{d.income === undefined ? "" : formatMoney(d.income)}</td>
                    <td data-label="Төлөв" className={d.status === "ok" ? "text-positive" : d.status === "empty" ? "" : "font-semibold text-destructive"}>{STATUS[d.status]}</td>
                    <td data-label="Тайлбар">{d.message}</td>
                  </tr>
                ))}
                {!days.length && <tr><td colSpan={4}>Одоогоор татаагүй байна.</td></tr>}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {role === "owner" && (
        <section className="box space-y-4 p-5">
          <h2>{source ? "Холболт солих" : "Зогсоол холбох"}</h2>
          <p className="max-w-prose text-muted-foreground">Diamond-д өгдөг шиг Rently, Parkease-ээс олгосон токеныг оруулна. Өдрийн нэгтгэлийг уншина, зогсоолын бүртгэлийг өөрчлөхгүй.</p>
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
