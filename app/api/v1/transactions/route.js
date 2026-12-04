import { z } from "zod";
import { handle, readBody, requireUser } from "@/lib/api";
import { requireMember } from "@/lib/auth";
import { id, transactionInput } from "@/lib/validators";
import { TYPES } from "@/lib/finance/journal";
import { listTransactions, publicTransaction, recordTransaction } from "@/lib/finance/transaction";

const query = z.object({
  organizationId: id,
  ledgerId: id.optional(),
  type: z.enum(Object.keys(TYPES)).optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
});

export const GET = handle(async ({ req, m }) => {
  const user = await requireUser(m);
  const q = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  await requireMember(m, user._id, q.organizationId);
  const { rows, hasMore } = await listTransactions(m, q);
  return { transactions: rows.map(publicTransaction), hasMore };
});

export const POST = handle(async ({ req, m }) => {
  const user = await requireUser(m);
  const input = await readBody(req, transactionInput);
  const { transaction, duplicate } = await recordTransaction(m, input, { source: "manual", createdBy: user._id });
  return { transaction: publicTransaction(transaction), duplicate };
});
