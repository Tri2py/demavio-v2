import { getTranslation } from "@/server/preferences";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { administrator, permittedEnquiries } from "@/server/security";
import { projects, settings, taxonomies } from "@/server/catalog";
import { all } from "@/server/db";
import { AdminDashboard } from "@/components/Admin";
import { enquiryPage } from "@/server/admin-operations";
import { currentStaff } from "@/server/auth";
export async function generateMetadata() {
  const tr = await getTranslation();
  return {
    title: tr("إدارة المنصة"),
    robots: { index: false, follow: false },
  };
}
export default async function AdminPage() {
  const tr = await getTranslation();
  const user = await currentStaff(
    (await cookies()).get("demavio_session")?.value,
  );
  if (!user) redirect("/admin/login/");
  const owner = administrator(user),
    editor = owner || user.role === "editor";
  const [catalog,pages,terms,site,team] = await Promise.all([
    editor ? projects(true) : [],
    editor ? all("SELECT * FROM platform_app_contentpage") : [],
    editor ? taxonomies() : [],
    owner ? settings() : null,
    owner ? all("SELECT id,username,email,first_name,role,is_active FROM platform_app_adminuser WHERE is_staff=1 ORDER BY id") : [],
  ]);
  return (
    <AdminDashboard
      canCreateStaff={owner}
      user={{
        id: user.id,
        username: user.email || user.username,
        role: owner ? "administrator" : user.role,
      }}
      projects={catalog} pages={pages} terms={terms} site={site} team={team}
    />
  );
}
