import { handle } from "@/lib/api";
import { requireKey } from "@/lib/provision";
import { syncAllParking } from "@/lib/sources/parking";

export const POST = handle(async ({ req, m }) => {
  requireKey("CRON_KEY", req.headers.get("authorization"));
  return syncAllParking(m);
});
