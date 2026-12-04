import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_SECONDS, signSession } from "@/lib/auth";

/** Session cookie-ийн нэр, утга, тохиргоо: нэвтрэлтийн бүх зам ижил cookie тавина */
export const sessionCookie = (user) => [
  SESSION_COOKIE,
  signSession(user._id),
  { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_SECONDS },
];

export async function setSession(user) {
  (await cookies()).set(...sessionCookie(user));
}
