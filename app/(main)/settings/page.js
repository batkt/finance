import PageHead from "@/components/PageHead";
import ApiForm, { Field } from "@/components/ApiForm";
import OrganizationForm from "@/components/OrganizationForm";
import { TokenControls } from "@/components/Actions";
import { loadPage } from "@/lib/page";
import { BUSINESS_SYSTEMS, SYSTEMS } from "@/lib/finance/systems";

const ROLE = { owner: "Эзэмшигч", accountant: "Нягтлан", viewer: "Харах эрхтэй" };

export default async function Settings() {
  const { m, org, ledgers, role } = await loadPage();
  const isOwner = role === "owner";
  const organizationId = String(org._id);
  const [users, tokens] = await Promise.all([
    m.User.find({ _id: { $in: org.members.map((x) => x.userId) } }, "name email").lean(),
    isOwner ? m.IntegrationToken.find({ organizationId, revokedAt: null }).lean() : [],
  ]);
  const userOf = Object.fromEntries(users.map((u) => [String(u._id), u]));
  const missing = org.type === "business" ? BUSINESS_SYSTEMS.filter((s) => !ledgers.some((l) => l.system === s)) : [];
  return (
    <>
      <PageHead title="Тохиргоо" />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <section className="box space-y-4 p-5">
          <h2>{org.name}: системүүд</h2>
          {ledgers.map((l) => (
            <div key={String(l._id)} className="space-y-2 border-b border-border pb-4">
              <h3 className="font-semibold">{l.name}</h3>
              <p className="text-sm text-muted-foreground">ledgerId: <code className="select-all">{String(l._id)}</code></p>
              {isOwner && (
                <TokenControls ledgerId={String(l._id)} tokens={tokens.filter((t) => String(t.ledgerId) === String(l._id))
                  .map((t) => ({ id: String(t._id), created: t.createdAt.toISOString().slice(0, 10) }))} />
              )}
            </div>
          ))}
          {isOwner && missing.length > 0 && (
            <ApiForm url="/api/v1/ledgers" values={{ organizationId }} submit="Систем нэмэх" done="Нэмлээ" className="space-y-3">
              <Field label="Систем"><select name="system" className="field">{missing.map((s) => <option key={s} value={s}>{SYSTEMS[s]}</option>)}</select></Field>
            </ApiForm>
          )}
        </section>
        <div className="space-y-6">
          <section className="box space-y-4 p-5">
            <h2>Хэрэглэгчид</h2>
            <ul>
              {org.members.map((x) => (
                <li key={String(x.userId)} className="flex justify-between gap-3 border-b border-border py-2">
                  <span>{userOf[String(x.userId)]?.name}<span className="block text-sm text-muted-foreground">{userOf[String(x.userId)]?.email}</span></span>
                  <span>{ROLE[x.role]}</span>
                </li>
              ))}
            </ul>
            {isOwner && (
              <ApiForm url="/api/v1/members" values={{ organizationId }} submit="Хэрэглэгч нэмэх" done="Нэмлээ" className="space-y-3">
                <Field label="Бүртгэлтэй имэйл" name="email" type="email" required />
                <Field label="Эрх"><select name="role" className="field"><option value="accountant">{ROLE.accountant}</option><option value="viewer">{ROLE.viewer}</option></select></Field>
              </ApiForm>
            )}
          </section>
          <section className="box space-y-4 p-5"><h2>Шинэ байгууллага, хувийн санхүү</h2><OrganizationForm /></section>
        </div>
      </div>
    </>
  );
}
