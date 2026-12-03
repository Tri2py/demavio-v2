import { getTranslation } from "@/server/preferences";
import { PasswordRecovery } from "@/components/PasswordRecovery";
export async function generateMetadata() {
  const tr = await getTranslation();
  return {
    title: tr("كلمة مرور جديدة"),
    robots: { index: false, follow: false },
  };
}
export default async function Page() {
  const tr = await getTranslation();
  return (
    <section
      className="auth-page"
    >
      <h1>{tr("كلمة مرور جديدة")}</h1>
      <p>{tr("اختر كلمة مرور قوية لحسابك.")}</p>
      <PasswordRecovery reset />
    </section>
  );
}
