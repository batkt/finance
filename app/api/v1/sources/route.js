import { handle, readBody, requireUser } from "@/lib/api";
import { connectParking, disconnectParking } from "@/lib/sources/parking";
import { sourceInput, tokenInput } from "@/lib/validators";

export const POST = handle(async ({ req, m }) => {
  const user = await requireUser(m);
  await connectParking(m, user._id, await readBody(req, sourceInput));
  return { ok: true };
});
export const DELETE = handle(async ({ req, m }) => {
  const user = await requireUser(m);
  await disconnectParking(m, user._id, await readBody(req, tokenInput));
  return { ok: true };
});
