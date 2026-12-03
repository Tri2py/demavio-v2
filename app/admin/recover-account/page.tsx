import { getTranslation } from "@/server/preferences";
import Link from "next/link";
export async function generateMetadata() {
  const tr = await getTranslation();
  return {
    title: tr("استعادة الوصول إلى الحساب"),
    robots: { index: false, follow: false },
  };
}
export default async function RecoverAccount() {
  const tr = await getTranslation();
  return (
    <section
      className="auth-page"
    >
      <h1>{tr("استعادة الوصول إلى حسابك")}</h1>
      <div className="form-panel admin-editor">
        <h2>{tr("تتذكر بريدك الإلكتروني؟")}</h2>
        <p>
          {tr(
            "أدخل البريد الذي استُخدم عند إنشاء حسابك. إذا كان مسجلًا، ستصلك رسالة لاختيار كلمة مرور جديدة.",
          )}
        </p>
        <Link className="button" href="/admin/forgot-password/">
          {tr("استعادة كلمة المرور بالبريد")}
        </Link>
        <h2>{tr("نسيت البريد أو فقدت الوصول إليه؟")}</h2>
        <p>
          {tr(
            "راجع رسائل Demavio في صناديق بريدك، أو تواصل مع مدير المنصة الذي أنشأ الحساب للتحقق من هويتك ومراجعة البريد المسجّل.",
          )}
        </p>
        <p>
          {tr(
            "لا ترسل كلمة مرورك أو رابط الاستعادة لأي شخص. لا نعرض عناوين الحسابات للزوار.",
          )}
        </p>
        <Link href="/contact/">{tr("التواصل مع الفريق")}</Link>
        <Link href="/admin/login/">{tr("العودة إلى تسجيل الدخول")}</Link>
      </div>
    </section>
  );
}
