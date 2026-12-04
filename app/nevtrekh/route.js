import { NextResponse } from "next/server";
import { getModels } from "@/lib/mongodb";
import { consumeLoginCode } from "@/lib/zevtabsLogin";
import { sessionCookie } from "../api/v1/auth/session";

export const dynamic = "force-dynamic";

// ZevTabs admin-ийн «Нэвтрэх» товч энд ?code=...-тай ирнэ. Код хүчингүй бол нэвтрэх хуудас руу.
export async function GET(req) {
  const code = new URL(req.url).searchParams.get("code");
  const found = await consumeLoginCode(await getModels(), code);
  if (!found) return NextResponse.redirect(new URL("/", req.url));
  const res = NextResponse.redirect(new URL("/dashboard", req.url));
  res.cookies.set(...sessionCookie(found.user));
  // Олон байгууллагатай хэрэглэгч ч ZevTabs-аас сонгосон байгууллага руугаа орно
  res.cookies.set("zf_scope", `${found.organizationId}.`, { path: "/", maxAge: 31536000, sameSite: "lax" });
  return res;
}
