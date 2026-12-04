import { handle, readBody, requireUser } from "@/lib/api";
import { organizationInput } from "@/lib/validators";
import { createOrganization } from "@/lib/finance/ledger";

export const POST = handle(async ({ req, m }) => {
  const user = await requireUser(m);
  const org = await createOrganization(m, user._id, await readBody(req, organizationInput));
  return { id: String(org._id) };
});
