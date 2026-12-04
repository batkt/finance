import { handle, readBody, requireUser } from "@/lib/api";
import { id, voidInput } from "@/lib/validators";
import { publicTransaction, voidManual } from "@/lib/finance/transaction";

export const POST = handle(async ({ req, m, params }) => {
  const user = await requireUser(m);
  const input = await readBody(req, voidInput);
  return { transaction: publicTransaction(await voidManual(m, user._id, id.parse(params.id), input)) };
});
