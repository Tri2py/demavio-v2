import { getTranslation } from "@/server/preferences";
import Link from "next/link";
import { Icon } from "@/components/Icon";
export default async function NotFound() {
  const tr=await getTranslation();
  return <section className="route-state">
    <span className="section-symbol"><Icon name="search"/></span>
    <p className="route-code" aria-hidden="true">404</p>
    <h1>{tr("الصفحة غير متاحة")}</h1><p>{tr("قد يكون المشروع غير منشور أو تغير الرابط.")}</p>
    <div className="empty-actions"><Link className="button" href="/">{tr("العودة إلى الرئيسية")}</Link><Link className="button secondary" href="/contact/">{tr("تواصل مع الفريق")}</Link></div>
  </section>;
}
