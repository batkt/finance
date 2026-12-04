import { handle, readBody } from "@/lib/api";
import { requireProvisionKey } from "@/lib/provision";
import { createLoginCode } from "@/lib/zevtabsLogin";
import { zevtabsLoginInput } from "@/lib/validators";

// Зөвхөн systemiinUdirdlaga дуудна (ZevTabs admin-ийн «Нэвтрэх»)
export const POST = handle(async ({ req, m }) => {
  requireProvisionKey(req.headers.get("authorization"));
  return createLoginCode(m, await readBody(req, zevtabsLoginInput));
});
