import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getModels } from "./mongodb.js";
import { SESSION_COOKIE, userFromSession, WRITERS } from "./auth.js";

/** Хуудас бүрийн нэвтрэлт, сонгосон байгууллага ба дэвтэр */
export const loadPage = cache(async () => {
  // Баазаас өмнө: build үед хуудсыг динамик гэж танина
  const jar = await cookies();
  const m = await getModels();
  const user = await userFromSession(m, jar.get(SESSION_COOKIE)?.value);
  if (!user) redirect("/login");
  const orgs = await m.Organization.find({ "members.userId": user._id, active: { $ne: false } }).sort({ _id: 1 }).lean();
  if (!orgs.length) redirect("/setup");
  // Cookie-г хэрэглэгч өөрчилж болох тул зөвхөн өөрийн байгууллагуудаас хайна
  const [orgId, ledgerId] = (jar.get("zf_scope")?.value || "").split(".");
  const org = orgs.find((o) => String(o._id) === orgId) || orgs[0];
  const ledgers = await m.Ledger.find({ organizationId: org._id }).sort({ _id: 1 }).lean();
  const ledger = ledgers.find((l) => String(l._id) === ledgerId);
  const { role } = org.members.find((x) => String(x.userId) === String(user._id));
  return {
    m, user, orgs, org, ledgers, ledger, role, canWrite: WRITERS.includes(role),
    scope: { organizationId: org._id, ledgerId: ledger?._id },
  };
});
