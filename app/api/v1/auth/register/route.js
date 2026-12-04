import { handle, readBody } from "@/lib/api";
import { register } from "@/lib/auth";
import { registerInput } from "@/lib/validators";
import { setSession } from "../session";

export const POST = handle(async ({ req, m }) => {
  await setSession(await register(m, await readBody(req, registerInput)));
  return { ok: true };
});
