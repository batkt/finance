import { handle, readBody } from "@/lib/api";
import { checkTokenLedger, requireIntegration } from "@/lib/auth";
import { reconcileInput } from "@/lib/validators";
import { saveReconciliation } from "@/lib/finance/reconcile";
import { toTugrik } from "@/lib/finance/money";

const inTugrik = (t) => ({ income: toTugrik(t.income), expense: toTugrik(t.expense), count: t.count });

export const POST = handle(async ({ req, m }) => {
  const token = await requireIntegration(m, req.headers.get("authorization"));
  const input = await readBody(req, reconcileInput);
  checkTokenLedger(token, input.ledgerId);
  const r = await saveReconciliation(m, token, input);
  return { matched: r.matched, source: inTugrik(r.source), finance: inTugrik(r.finance) };
});
