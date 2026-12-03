"use client";
import { useTranslation } from "@/components/Preferences";
import { Icon } from "@/components/Icon";
import Link from "next/link";
export default function ErrorPage({reset}:{reset:()=>void}) {
  const tr=useTranslation();
  return <section className="route-state" role="alert">
    <span className="section-symbol"><Icon name="info"/></span>
    <h1>{tr("تعذر تحميل الصفحة")}</h1><p>{tr("حاول مرة أخرى. لم نؤكد حفظ أي طلب.")}</p>
    <div className="empty-actions"><button className="button" onClick={reset}>{tr("إعادة المحاولة")}</button><Link className="button secondary" href="/">{tr("العودة إلى الرئيسية")}</Link></div>
  </section>;
}
