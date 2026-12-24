import Link from "next/link";
import { Icon } from "./Icon";

const services = [
  { icon: "code", title: "تطوير تطبيقات الويب", body: "نبني مواقع وتطبيقات ويب ولوحات تحكّم سريعة وسهلة الاستخدام." },
  { icon: "device", title: "تطوير تطبيقات الموبايل", body: "نبني تطبيقات موبايل متعددة المنصات للأندرويد وiOS." },
  { icon: "layers", title: "الأنظمة الخلفية وواجهات API", body: "نصمّم قواعد البيانات ونبني واجهات API وتكاملات تربط الأنظمة وتدير البيانات والصلاحيات." },
  { icon: "spark", title: "تصميم المنتجات وتجربة المستخدم", body: "نحوّل احتياج المستخدم إلى تدفقات واضحة وواجهات ونماذج تفاعلية قابلة للمراجعة." },
  { icon: "tool", title: "البنية السحابية وDevOps", body: "نجهّز بيئات التشغيل والنشر الآلي والمراقبة لتسهيل إطلاق المنتج وتشغيله." },
  { icon: "shield", title: "مراجعة الكود والجودة", body: "نراجع الكود والأداء والأمان ونحدّد أولويات الإصلاح والتحسين." },
  { icon: "grid", title: "تخصيص الأنظمة الجاهزة", body: "نكيّف الأنظمة مع نشاطك، من الشاشات والصلاحيات إلى التقارير وتدفقات العمل." },
  { icon: "check", title: "التشغيل والتدريب والصيانة", body: "نساعد فريقك على تشغيل النظام واستخدامه، ونتابع الدعم والتحديثات حسب نطاق العمل." },
] as const;

export function ServicesOverview({ tr }: { tr: (key: string) => string }) {
  return (
    <section id="services" className="services-pillars" aria-labelledby="services-grid-title">
      <div className="services-subhead">
        <h2 id="services-grid-title">{tr("خدماتنا الهندسية")}</h2>
      </div>
      <div className="services-grid">
        {services.map(({ icon, title, body }) => (
          <article className="service-card" key={title}>
            <span className="service-icon"><Icon name={icon} /></span>
            <h3>{tr(title)}</h3>
            <p>{tr(body)}</p>
          </article>
        ))}
      </div>
      <div className="detail-actions">
        <Link className="button" href="/contact/?source=services">
          {tr("تواصل مع الفريق")} <Icon name="arrow" />
        </Link>
      </div>
    </section>
  );
}
