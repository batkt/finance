import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import ApiForm, { Field } from "@/components/ApiForm";
import AuthFrame from "@/components/AuthFrame";
import { getModels } from "@/lib/mongodb";
import { SESSION_COOKIE, userFromSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }) {
  // Нэвтэрсэн хүн шууд самбар руу. Хуучирсан cookie-тэй бол нэвтрэх маягт гарна.
  const session = (await cookies()).get(SESSION_COOKIE)?.value;
  if (session && (await userFromSession(await getModels(), session))) redirect("/dashboard");
  const open = process.env.ALLOW_REGISTRATION === "true";
  const isNew = open && (await searchParams).new !== undefined;
  return (
    <AuthFrame>
      <div className="space-y-1.5">
        <h1 className="text-3xl">{isNew ? "Бүртгүүлэх" : "Нэвтрэх"}</h1>
        <p className="text-muted-foreground">{isNew ? "Нэр, имэйл, нууц үгээ оруулна уу." : "Имэйл, нууц үгээрээ нэвтэрнэ үү."}</p>
      </div>
      <ApiForm key={String(isNew)} url={isNew ? "/api/v1/auth/register" : "/api/v1/auth/login"}
        submit={isNew ? "Бүртгүүлэх" : "Нэвтрэх"} redirectTo="/dashboard" className="space-y-4" wide>
        {isNew && <Field label="Нэр" name="name" autoComplete="name" required />}
        <Field label="Имэйл" name="email" type="email" autoComplete="email" required />
        <Field label="Нууц үг" name="password" type="password"
          autoComplete={isNew ? "new-password" : "current-password"} required />
      </ApiForm>
      {open && (
        <p className="text-muted-foreground">
          {isNew ? "Бүртгэлтэй юу? " : "Бүртгэлгүй юу? "}
          <a className="font-semibold text-foreground underline underline-offset-4" href={isNew ? "/" : "/?new"}>{isNew ? "Нэвтрэх" : "Бүртгүүлэх"}</a>
        </p>
      )}
    </AuthFrame>
  );
}
