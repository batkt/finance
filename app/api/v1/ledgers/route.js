import { handle, readBody, requireUser } from "@/lib/api";
import { ledgerInput } from "@/lib/validators";
import { addLedger } from "@/lib/finance/ledger";

export const POST = handle(async ({ req, m }) => {
  const user = await requireUser(m);
  const ledger = await addLedger(m, user._id, await readBody(req, ledgerInput));
  return { id: String(ledger._id) };
});
