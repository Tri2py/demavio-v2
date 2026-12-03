import { getTranslation } from "@/server/preferences";
import { PasswordRecovery } from "@/components/PasswordRecovery";
export async function generateMetadata() {
  const tr = await getTranslation();
  return {
    title: tr("استعادة كلمة المرور"),
    robots: { index: false, follow: false },
  };
}
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ invalid?: string }>;
}) {
  const tr = await getTranslation();
  const query = await searchParams;
  return (
    <section
      className="auth-page"
    >
      <h1>{tr("نسيت كلمة المرور؟")}</h1>
      <p>{tr("أدخل بريد حسابك لاستعادة الوصول إلى إدارة Demavio.")}</p>
      <PasswordRecovery invalid={query.invalid === "1"} />
    </section>
  );
}
