import { handle, readBody, requireUser } from "@/lib/api";
import { syncParking } from "@/lib/sources/parking";
import { syncInput } from "@/lib/validators";

export const POST = handle(async ({ req, m }) => {
  const user = await requireUser(m);
  return { days: await syncParking(m, user._id, await readBody(req, syncInput)) };
});
