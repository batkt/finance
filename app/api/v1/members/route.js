import { handle, readBody, requireUser } from "@/lib/api";
import { memberInput } from "@/lib/validators";
import { addMember } from "@/lib/finance/ledger";

export const POST = handle(async ({ req, m }) => {
  const user = await requireUser(m);
  await addMember(m, user._id, await readBody(req, memberInput));
  return { ok: true };
});
