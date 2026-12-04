import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import AuthFrame from "@/components/AuthFrame";
import OrganizationForm from "@/components/OrganizationForm";
import { getModels } from "@/lib/mongodb";
import { SESSION_COOKIE, userFromSession } from "@/lib/auth";

export default async function Setup() {
  const session = (await cookies()).get(SESSION_COOKIE)?.value; // баазаас өмнө: хуудас динамик болно
  const user = await userFromSession(await getModels(), session);
  if (!user) redirect("/");
  return (
    <AuthFrame>
      <div className="space-y-1.5">
        <h1 className="text-3xl">Санхүүгээ нээх</h1>
        <p className="text-muted-foreground">Байгууллага болон хувийн санхүү тусдаа бүртгэлтэй байна. Дараа нь нэмж болно.</p>
      </div>
      <OrganizationForm />
    </AuthFrame>
  );
}
