import { getTranslation } from "@/server/preferences";
import Link from "next/link";
import { GlassArt } from "@/components/GlassArt";
export default async function NotFound() {
  const tr=await getTranslation();
  return <section className="route-state bleed on-dark">
    <GlassArt name="mark" sizes="20rem" />
    <h1>{tr("الصفحة غير متاحة")}</h1><p>{tr("قد يكون المشروع غير منشور أو تغير الرابط.")}</p>
    <div className="empty-actions"><Link className="button" href="/">{tr("العودة إلى الرئيسية")}</Link><Link className="button secondary" href="/contact/">{tr("تواصل مع الفريق")}</Link></div>
  </section>;
}
