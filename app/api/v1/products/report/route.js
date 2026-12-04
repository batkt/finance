import { handle, readBody } from "@/lib/api";
import { requireKey } from "@/lib/provision";
import { productReport } from "@/lib/finance/productReport";
import { productReportInput } from "@/lib/validators";

// Зөвхөн системүүдийн backend дуудна (tureesBack г.м.)
export const POST = handle(async ({ req, m }) => {
  requireKey("READ_KEY", req.headers.get("authorization"));
  return productReport(m, await readBody(req, productReportInput));
});
