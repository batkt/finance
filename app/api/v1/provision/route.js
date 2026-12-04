import { handle, readBody } from "@/lib/api";
import { provision, requireProvisionKey } from "@/lib/provision";
import { provisionInput } from "@/lib/validators";

export const POST = handle(async ({ req, m }) => {
  requireProvisionKey(req.headers.get("authorization"));
  return provision(m, await readBody(req, provisionInput));
});
