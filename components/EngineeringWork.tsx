import { Icon } from "./Icon";

const process = [
  ["فهم الاحتياج", "نبدأ بفهم المستخدمين وطريقة العمل ونراجع نطاق المشروع والمدة معك."],
  ["تصميم النظام والواجهة", "نحدّد بنية النظام والبيانات ونراجع معك نموذجًا تفاعليًا قبل التطوير."],
  ["تطوير على دفعات", "تطّلع على نسخ قابلة للتجربة أثناء التطوير حتى تراجع التقدّم وتعطي ملاحظاتك مبكرًا."],
  ["الاختبار والمراجعة", "نراجع الكود ونختبر الوظائف والأداء والأمان قبل الإطلاق."],
  ["الإطلاق والمتابعة", "ننشر المنتج ونرتّب معك المراقبة والدعم والصيانة بعد الإطلاق."],
] as const;

const work = [
  ["store", "منصة تجارة إلكترونية", "متجر مع تكامل الدفع ومزامنة المخزون ولوحة إدارة."],
  ["tasks", "تطبيق إدارة المهام", "تطبيق متعدد المنصات يدعم تعاون الفريق لحظيًا."],
  ["plugs", "بوابة واجهات API", "بوابة لإدارة المصادقة وحدود الطلبات وتوجيهها."],
  ["chart", "لوحة تحليلات", "مخططات وتقارير لحظية لمتابعة بيانات العمل."],
  ["barcode", "نظام إدارة المخزون", "إدارة المستودعات والفروع مع قراءة الباركود والتقارير."],
  ["chat", "تطبيق محادثة", "مراسلة ومشاركة وسائط ومكالمات جماعية."],
] as const;

export function EngineeringWork({ tr }: { tr: (key: string) => string }) {
  return (
    <>
      <div className="studio-method">
        <section id="about" aria-labelledby="team-title">
          <Icon name="users" duotone />
          <h2 id="team-title">{tr("فريق ديمافيو")}</h2>
          <h3>{tr("فريق هندسي واحد من أول فكرة للإطلاق")}</h3>
          <p>{tr("بتحكي مباشرة مع المهندسين اللي بيصمّموا ويبرمجوا منتجك ويتابعوه بعد الإطلاق.")}</p>
        </section>
        <section id="process" aria-labelledby="process-title">
          <h2 id="process-title">{tr("طريقة الشغل")}</h2>
          <ol>
            {process.map(([title, description], index) => (
              <li key={title}>
                <details open={index === 0}>
                  <summary>
                    <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                    {tr(title)}
                  </summary>
                  <p>{tr(description)}</p>
                </details>
              </li>
            ))}
          </ol>
        </section>
      </div>
      <section id="work" className="studio-work" aria-labelledby="work-title">
        <h2 id="work-title">{tr("من أعمالنا")}</h2>
        <div>
          {work.map(([icon, name, description]) => (
            <article key={name}>
              <Icon name={icon} duotone />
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
