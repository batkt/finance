import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import OrganizationForm from "@/components/OrganizationForm";
import { getModels } from "@/lib/mongodb";
import { SESSION_COOKIE, userFromSession } from "@/lib/auth";

export default async function Setup() {
  const session = (await cookies()).get(SESSION_COOKIE)?.value; // баазаас өмнө: хуудас динамик болно
  const user = await userFromSession(await getModels(), session);
  if (!user) redirect("/login");
  return (
    <main className="mx-auto max-w-md space-y-5 px-4 py-12">
      <h1>Санхүүгээ нээх</h1>
      <p className="text-soft">Байгууллага болон хувийн санхүү тусдаа бүртгэлтэй байна. Дараа нь нэмж болно.</p>
      <OrganizationForm />
    </main>
  );
}
