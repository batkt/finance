import { handle, readBody } from "@/lib/api";
import { checkTokenLedger, requireIntegration } from "@/lib/auth";
import { transactionInput } from "@/lib/validators";
import { publicTransaction, recordTransaction } from "@/lib/finance/transaction";

export const POST = handle(async ({ req, m }) => {
  const token = await requireIntegration(m, req.headers.get("authorization"));
  const input = await readBody(req, transactionInput);
  checkTokenLedger(token, input.ledgerId);
  const { transaction, duplicate } = await recordTransaction(m, input, { source: "integration", createdBy: token._id });
  return { transaction: publicTransaction(transaction), duplicate };
});
