import { getTranslation } from "@/server/preferences";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Login } from "@/components/Admin";
import { currentStaff } from "@/server/auth";
export async function generateMetadata() {
  const tr = await getTranslation();
  return {
    title: tr("دخول الإدارة"),
    robots: { index: false, follow: false },
  };
}
export default async function LoginPage() {
  const tr = await getTranslation();
  if (await currentStaff((await cookies()).get("demavio_session")?.value))
    redirect("/admin/");
  return (
    <section
      className="auth-page"
    >
      <h1>{tr("إدارة Demavio")}</h1>
      <p>{tr("سجل الدخول بحساب الفريق.")}</p>
      <Login />
    </section>
  );
}
