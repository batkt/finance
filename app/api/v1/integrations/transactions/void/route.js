import { handle, readBody } from "@/lib/api";
import { checkTokenLedger, requireIntegration } from "@/lib/auth";
import { integrationVoidInput } from "@/lib/validators";
import { publicTransaction, voidIntegration } from "@/lib/finance/transaction";

export const POST = handle(async ({ req, m }) => {
  const token = await requireIntegration(m, req.headers.get("authorization"));
  const input = await readBody(req, integrationVoidInput);
  checkTokenLedger(token, input.ledgerId);
  return { transaction: publicTransaction(await voidIntegration(m, token, input)) };
});
