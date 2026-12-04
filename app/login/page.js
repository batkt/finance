import ApiForm, { Field } from "@/components/ApiForm";

export const dynamic = "force-dynamic";

export default async function Login({ searchParams }) {
  const open = process.env.ALLOW_REGISTRATION === "true";
  const isNew = open && (await searchParams).new !== undefined;
  return (
    <main className="mx-auto max-w-sm space-y-5 px-4 py-16">
      <h1>{isNew ? "ZevFinance-д бүртгүүлэх" : "ZevFinance-д нэвтрэх"}</h1>
      <ApiForm key={String(isNew)} url={isNew ? "/api/v1/auth/register" : "/api/v1/auth/login"}
        submit={isNew ? "Бүртгүүлэх" : "Нэвтрэх"} redirectTo="/dashboard" className="space-y-4">
        {isNew && <Field label="Нэр" name="name" autoComplete="name" required />}
        <Field label="Имэйл" name="email" type="email" autoComplete="email" required />
        <Field label={isNew ? "Нууц үг (10-аас доошгүй тэмдэгт)" : "Нууц үг"} name="password" type="password"
          autoComplete={isNew ? "new-password" : "current-password"} minLength={isNew ? 10 : undefined} required />
      </ApiForm>
      {open && <a className="text-green underline" href={isNew ? "/login" : "/login?new"}>{isNew ? "Бүртгэлтэй бол нэвтрэх" : "Шинээр бүртгүүлэх"}</a>}
    </main>
  );
}
