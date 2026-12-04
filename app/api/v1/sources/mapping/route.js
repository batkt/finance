import { handle, readBody, requireUser } from "@/lib/api";
import { mapParkingType } from "@/lib/sources/parking";
import { mappingInput } from "@/lib/validators";

export const POST = handle(async ({ req, m }) => {
  const user = await requireUser(m);
  await mapParkingType(m, user._id, await readBody(req, mappingInput));
  return { ok: true };
});
