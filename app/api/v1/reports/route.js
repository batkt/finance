import { z } from "zod";
import { handle, requireUser } from "@/lib/api";
import { requireMember } from "@/lib/auth";
import { date, id } from "@/lib/validators";
import { getReports } from "@/lib/finance/reports";

const query = z
  .object({ organizationId: id, ledgerId: id.optional(), from: date, to: date })
  .refine((q) => q.from <= q.to, "Эхлэх огноо дуусахаас хойш байна");

// Дүн бүр мөнгөөр (төгрөг × 100) илэрхийлэгдэнэ
export const GET = handle(async ({ req, m }) => {
  const user = await requireUser(m);
  const q = query.parse(Object.fromEntries(new URL(req.url).searchParams));
  await requireMember(m, user._id, q.organizationId);
  return { unit: "MNT/100", ...(await getReports(m, q)) };
});
