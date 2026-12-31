import { GlassIcon } from "./GlassArt";

const process = [
  ["understand", "فهم الاحتياج", "نبدأ بفهم المستخدمين وطريقة العمل ونراجع نطاق المشروع والمدة معك."],
  ["blueprint", "تصميم النظام والواجهة", "نحدّد بنية النظام والبيانات ونراجع معك نموذجًا تفاعليًا قبل التطوير."],
  ["iterate", "تطوير على دفعات", "تطّلع على نسخ قابلة للتجربة أثناء التطوير حتى تراجع التقدّم وتعطي ملاحظاتك مبكرًا."],
  ["test", "الاختبار والمراجعة", "نراجع الكود ونختبر الوظائف والأداء والأمان قبل الإطلاق."],
  ["launch", "الإطلاق والمتابعة", "ننشر المنتج ونرتّب معك المراقبة والدعم والصيانة بعد الإطلاق."],
] as const;

const work = [
  ["store", "منصة تجارة إلكترونية", "متجر مع تكامل الدفع ومزامنة المخزون ولوحة إدارة."],
  ["tasks", "تطبيق إدارة المهام", "تطبيق متعدد المنصات يدعم تعاون الفريق لحظيًا."],
  ["api", "بوابة واجهات API", "بوابة لإدارة المصادقة وحدود الطلبات وتوجيهها."],
  ["chart", "لوحة تحليلات", "مخططات وتقارير لحظية لمتابعة بيانات العمل."],
  ["barcode", "نظام إدارة المخزون", "إدارة المستودعات والفروع مع قراءة الباركود والتقارير."],
  ["chat", "تطبيق محادثة", "مراسلة ومشاركة وسائط ومكالمات جماعية."],
] as const;

export function EngineeringWork({ tr }: { tr: (key: string) => string }) {
  return (
    <>
      <section id="about" className="team" aria-labelledby="team-title">
        <h2 id="team-title">{tr("فريق هندسي واحد من أول فكرة للإطلاق")}</h2>
        <p>{tr("بتحكي مباشرة مع المهندسين اللي بيصمّموا ويبرمجوا منتجك ويتابعوه بعد الإطلاق.")}</p>
      </section>
      <section id="process" className="process" aria-labelledby="process-title">
        <h2 id="process-title">{tr("طريقة الشغل")}</h2>
        <div className="process-track">
          <svg className="process-wave" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true">
            <path d="M0 6.500C7 5.500 13 4.600 20 4S33 3 40 3S53 3.500 60 4.500S73 6.300 80 7" />
          </svg>
        <ol>
          {process.map(([icon, title, description]) => (
            <li key={title}>
              <GlassIcon name={icon} />
              <h3>{tr(title)}</h3>
              <p>{tr(description)}</p>
            </li>
          ))}
        </ol>
        </div>
      </section>
      <section id="work" className="work" aria-labelledby="work-title">
        <h2 id="work-title">{tr("من أعمالنا")}</h2>
        <div>
          {work.map(([icon, name, description]) => (
            <article key={name}>
              <GlassIcon name={icon} />
              <div>
                <h3>{tr(name)}</h3>
                <p>{tr(description)}</p>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
