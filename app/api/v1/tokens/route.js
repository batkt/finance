import { handle, readBody, requireUser } from "@/lib/api";
import { createToken } from "@/lib/auth";
import { tokenInput } from "@/lib/validators";

export const POST = handle(async ({ req, m }) => {
  const user = await requireUser(m);
  return createToken(m, user._id, (await readBody(req, tokenInput)).ledgerId);
});
