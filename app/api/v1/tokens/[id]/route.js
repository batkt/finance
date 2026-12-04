import { handle, requireUser } from "@/lib/api";
import { revokeToken } from "@/lib/auth";
import { id } from "@/lib/validators";

export const DELETE = handle(async ({ m, params }) => {
  const user = await requireUser(m);
  await revokeToken(m, user._id, id.parse(params.id));
  return { ok: true };
});
