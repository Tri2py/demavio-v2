const work = [
  ["منصة تجارة إلكترونية", "متجر مع تكامل الدفع ومزامنة المخزون ولوحة إدارة."],
  ["تطبيق إدارة المهام", "تطبيق متعدد المنصات يدعم تعاون الفريق لحظيًا."],
  ["بوابة واجهات API", "بوابة لإدارة المصادقة وحدود الطلبات وتوجيهها."],
  ["لوحة تحليلات", "مخططات وتقارير لحظية لمتابعة بيانات العمل."],
  ["نظام إدارة المخزون", "إدارة المستودعات والفروع مع قراءة الباركود والتقارير."],
  ["تطبيق محادثة", "مراسلة ومشاركة وسائط ومكالمات جماعية."],
] as const;

export function EngineeringWork({ tr }: { tr: (key: string) => string }) {
  return (
    <section id="about" className="services-about-band" aria-labelledby="team-title">
      <div className="services-about-head">
        <h2 id="team-title">{tr("فريق ديمافيو")}</h2>
        <p>{tr("بتحكي مباشرة مع المهندسين اللي بيصمّموا ويبرمجوا منتجك ويتابعوه بعد الإطلاق.")}</p>
      </div>
      <h3>{tr("من أعمالنا")}</h3>
      <div className="services-about-grid">
        {work.map(([name, description]) => (
          <article className="services-about-card" key={name}>
            <h4>{tr(name)}</h4>
            <p>{tr(description)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
