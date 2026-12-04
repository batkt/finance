import { cookies } from "next/headers";
import { SESSION_COOKIE, SESSION_SECONDS, signSession } from "@/lib/auth";

export async function setSession(user) {
  (await cookies()).set(SESSION_COOKIE, signSession(user._id), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_SECONDS,
  });
}
