import { handle, readBody } from "@/lib/api";
import { login } from "@/lib/auth";
import { loginInput } from "@/lib/validators";
import { setSession } from "../session";

export const POST = handle(async ({ req, m }) => {
  await setSession(await login(m, await readBody(req, loginInput)));
  return { ok: true };
});
