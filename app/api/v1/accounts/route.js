import { handle, readBody, requireUser } from "@/lib/api";
import { accountInput } from "@/lib/validators";
import { addAccount } from "@/lib/finance/accounts";

export const POST = handle(async ({ req, m }) => {
  const user = await requireUser(m);
  const { code, name } = await addAccount(m, user._id, await readBody(req, accountInput));
  return { code, name };
});
