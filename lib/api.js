import { cookies } from "next/headers";
import { ZodError } from "zod";
import { AppError } from "./errors.js";
import { getModels } from "./mongodb.js";
import { SESSION_COOKIE, userFromSession } from "./auth.js";

const MAX_BODY = 64 * 1024;

/** Бүх route-ийн алдааг нэг хэлбэрээр буцаана */
export const handle = (fn) => async (req, ctx) => {
  try {
    return Response.json(await fn({ req, m: await getModels(), params: await ctx.params }));
  } catch (err) {
    if (err instanceof AppError) return Response.json({ error: err.message }, { status: err.status });
    if (err instanceof ZodError) {
      const { path, message } = err.issues[0];
      return Response.json({ error: path.length ? `${path.join(".")}: ${message}` : message }, { status: 400 });
    }
    if (err.code === 11000) return Response.json({ error: "Аль хэдийн бүртгэлтэй байна" }, { status: 409 });
    console.error("[api]", req.method, new URL(req.url).pathname, err);
    return Response.json({ error: "Серверийн алдаа гарлаа" }, { status: 500 });
  }
};

export async function readBody(req, schema) {
  // JSON шаардсанаар өөр сайтын маягтаас (CSRF) илгээх боломжгүй болно
  if (!req.headers.get("content-type")?.startsWith("application/json"))
    throw new AppError(415, "Content-Type: application/json байх ёстой");
  const raw = await req.text();
  if (raw.length > MAX_BODY) throw new AppError(413, "Хүсэлт хэт том байна");
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    throw new AppError(400, "JSON буруу байна");
  }
  return schema.parse(body);
}

export async function requireUser(m) {
  const user = await userFromSession(m, (await cookies()).get(SESSION_COOKIE)?.value);
  if (!user) throw new AppError(401, "Нэвтэрнэ үү");
  return user;
}
