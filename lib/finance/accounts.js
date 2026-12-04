import { requireMember, WRITERS } from "../auth.js";
import { tenantOf } from "../tenant.js";
import { KIND_OF_ROLE, VAT_ACCOUNT } from "./chart.js";

export async function listAccounts(m, organizationId) {
  const t = await tenantOf(m, organizationId);
  return t.Account.find({ organizationId }).sort({ code: 1 }).lean();
}

/** НӨАТ данс нэмэгдэхээс өмнө үүссэн байгууллагад нөхөж үүсгэнэ */
export async function ensureVatAccount(m, organizationId) {
  const t = await tenantOf(m, organizationId);
  const [code, name, role] = VAT_ACCOUNT;
  await t.Account.updateOne(
    { organizationId, role }, { $setOnInsert: { code, name, kind: KIND_OF_ROLE[role] } }, { upsert: true }
  );
}

export async function addAccount(m, userId, { organizationId, code, name, role }) {
  await requireMember(m, userId, organizationId, WRITERS);
  const t = await tenantOf(m, organizationId);
  const account = await t.Account.create({ organizationId, code, name, role, kind: KIND_OF_ROLE[role] });
  await m.AuditLog.create({
    organizationId, actorId: userId, action: "account.create", targetId: account._id, detail: code,
  });
  return account;
}
