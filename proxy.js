import { NextResponse } from "next/server";

// Нэвтрээгүй хүнийг нүүр хаяг дээрх нэвтрэх хуудас руу. Жинхэнэ шалгалт нь хуудас,
// API бүрийн сервер талд (lib/page.js, lib/api.js) хийгдэнэ.
export function proxy(req) {
  if (!req.cookies.has("zf_session")) return NextResponse.redirect(new URL("/", req.url));
}
export const config = {
  matcher: ["/setup", "/(dashboard|transactions|accounts|debts|reports|reconcile|parking|settings)/:path*"],
};
