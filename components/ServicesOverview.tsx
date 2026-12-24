import Link from "next/link";
import { Icon } from "./Icon";

export const services = [
  { id: "web", icon: "code", title: "تطوير تطبيقات الويب", body: "نبني مواقع وتطبيقات ويب ولوحات تحكّم سريعة وسهلة الاستخدام." },
  { id: "mobile", icon: "device", title: "تطوير تطبيقات الموبايل", body: "نبني تطبيقات موبايل متعددة المنصات للأندرويد وiOS." },
  { id: "backend", icon: "layers", title: "الأنظمة الخلفية وواجهات API", body: "نصمّم قواعد البيانات ونبني واجهات API وتكاملات تربط الأنظمة وتدير البيانات والصلاحيات." },
  { id: "design", icon: "spark", title: "تصميم المنتجات وتجربة المستخدم", body: "نحوّل احتياج المستخدم إلى تدفقات واضحة وواجهات ونماذج تفاعلية قابلة للمراجعة." },
  { id: "cloud", icon: "tool", title: "البنية السحابية وDevOps", body: "نجهّز بيئات التشغيل والنشر الآلي والمراقبة لتسهيل إطلاق المنتج وتشغيله." },
  { id: "audit", icon: "shield", title: "مراجعة الكود والجودة", body: "نراجع الكود والأداء والأمان ونحدّد أولويات الإصلاح والتحسين." },
  { id: "customization", icon: "grid", title: "تخصيص الأنظمة الجاهزة", body: "نكيّف الأنظمة مع نشاطك، من الشاشات والصلاحيات إلى التقارير وتدفقات العمل." },
  { id: "maintenance", icon: "check", title: "التشغيل والتدريب والصيانة", body: "نساعد فريقك على تشغيل النظام واستخدامه، ونتابع الدعم والتحديثات حسب نطاق العمل." },
] as const;

export function ServicesOverview({ tr, home = false }: { tr: (key: string) => string; home?: boolean }) {
  const Heading = home ? "h1" : "h2";
  return (
    <section id="services" className="services-pillars" aria-labelledby="services-grid-title">
      <div className="services-subhead">
        <Heading id="services-grid-title">{tr("خدماتنا الهندسية")}</Heading>
      </div>
      <div className="services-grid">
        {services.map(({ id, icon, title, body }) => (
          <article className="service-card" key={title}>
            <span className="service-icon"><Icon name={icon} /></span>
            <h3>{tr(title)}</h3>
            <p>{tr(body)}</p>
            <Link
              className="button secondary service-card-link"
              href={`/contact/?source=services&service=${id}`}
              aria-label={`${tr("اطلب الخدمة")} — ${tr(title)}`}
            >
              {tr("اطلب الخدمة")} <Icon name="arrow" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
