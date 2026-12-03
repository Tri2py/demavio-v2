import { getPreferences, getTranslation } from "@/server/preferences";
import { localizeContent } from "@/server/content";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { one } from "@/server/db";
import { Icon } from "@/components/Icon";

const pages: Record<string, { title: string; icon: string; eyebrow: string }> = {
  services: { title: "الخدمات وعن المنصة", icon: "code", eyebrow: "استوديو الحلول الرقمية" },
  faq: { title: "الأسئلة الشائعة", icon: "chat", eyebrow: "توضيحات سريعة" },
  privacy: { title: "الخصوصية", icon: "shield", eyebrow: "البيانات والحفظ" },
  "demo-terms": { title: "شروط التجربة", icon: "document", eyebrow: "بيئة المعاينة" },
};

const SERVICE_PILLARS = [
  {
    icon: "grid",
    tag: "جاهز وقابل للتعديل",
    title: "تخصيص الأنظمة الجاهزة",
    body: "نضبط الأنظمة المنشورة على طبيعة نشاطك: الشاشات، التقارير، الصلاحيات، وتدفق الفواتير والمواعيد.",
    href: "/projects/",
    cta: "تصفح الأنظمة",
  },
  {
    icon: "code",
    tag: "بناء على المقاس",
    title: "تطوير حل مخصص من الصفر",
    body: "نصمم ونبرمج نظامًا عمليًا يعكس أسلوب شغلك اليومي دون تعقيد زائد أو اشتراكات مكررة.",
    href: "/assistant/",
    cta: "صمّم حلك الآن",
  },
  {
    icon: "shield",
    tag: "اعتمادية ودعم",
    title: "تشغيل، تدريب، وصيانة مستمرة",
    body: "نجهّز الحل للعمل على الويب أو الهاتف أو دون اتصال، مع متابعة وتحديثات يتفق عليها الفريق معك.",
    href: "/contact/?source=services",
    cta: "ناقش نطاق العمل",
  },
] as const;

const ABOUT_PILLARS = [
  {
    icon: "layers",
    title: "معاينة حية قبل أي التزام",
    body: "افهم المميزات المنفذة والقيود وشاهد التجارب المتاحة بحرية ودون إنشاء حساب.",
  },
  {
    icon: "document",
    title: "خطة واضحة من وصفك",
    body: "أداة «ابحث عن حل» تحوّل مشكلتك اليومية إلى خطة تنفيذ منظمة تراجعها وتعدّلها بنفسك.",
  },
  {
    icon: "users",
    title: "اتفاق مباشر مع الفريق",
    body: "لا يوجد دفع تلقائي أو وعود غامضة؛ نراجع النطاق والسعر وموعد التسليم معك مباشرة.",
  },
] as const;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tr = await getTranslation();
  const effectiveSlug = slug === "about" ? "services" : slug;
  if (!pages[effectiveSlug]) return { title: tr("الصفحة غير متاحة"), robots: { index: false } };
  const record = await one("SELECT title,translations,approved FROM platform_app_contentpage WHERE slug=?", effectiveSlug);
  return {
    title: tr(record?.approved ? localizeContent(record, (await getPreferences()).locale).title : pages[effectiveSlug].title),
    robots: effectiveSlug === "services" || record?.approved ? undefined : { index: false, follow: true },
  };
}

export default async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "about") redirect("/services/");
  const tr = await getTranslation();
  if (!pages[slug]) notFound();
  const locale = (await getPreferences()).locale;
  const [rawPage, rawAbout] = await Promise.all([
    one("SELECT * FROM platform_app_contentpage WHERE slug=?", slug),
    slug === "services" ? one("SELECT * FROM platform_app_contentpage WHERE slug=?", "about") : Promise.resolve(null),
  ]);
  const page = localizeContent(rawPage, locale);
  const aboutPage = localizeContent(rawAbout, locale);
  const approved = !!page?.approved;
  const showFixtures = process.env.DEMAVIO_SHOW_FIXTURES === "true";
  const visible = approved || (!!page && showFixtures);
  const aboutVisible = !!aboutPage && (!!aboutPage.approved || showFixtures);

  if (slug === "services") {
    return (
      <>
        <section className="page-intro supporting-intro services-intro">
          <Link className="back-link" href="/">
            <Icon name="arrow" />
            <span>{tr("الرئيسية")}</span>
          </Link>
          <span className="lp-section-badge">
            <Icon name={pages[slug].icon} />
            <span>{tr(pages[slug].eyebrow)}</span>
          </span>
          <h1>{tr("الخدمات وعن المنصة")}</h1>
          <p className="services-lead">
            {tr("نقرّب المسافة بين احتياجك اليومي والحل البرمجي المناسب: أنظمة جاهزة للتجربة، تخصيص دقيق، أو بناء كامل على مقاس فريقك.")}
          </p>
        </section>

        <section className="services-pillars" aria-labelledby="services-grid-title">
          <div className="services-subhead">
            <h2 id="services-grid-title">{tr("ما الذي نقدّمه لك؟")}</h2>
            <p>{tr("نطاق كل خدمة وسعرها وموعد تسليمها يتحدد بوضوح بعد مراجعة احتياجك مع الفريق.")}</p>
          </div>
          <div className="services-grid">
            {SERVICE_PILLARS.map((item) => (
              <article className="service-card" key={item.title}>
                <div className="service-card-top">
                  <span className="service-icon">
                    <Icon name={item.icon} />
                  </span>
                  <span className="service-tag">{tr(item.tag)}</span>
                </div>
                <h3>{tr(item.title)}</h3>
                <p>{tr(item.body)}</p>
                <Link className="service-card-link" href={item.href}>
                  <span>{tr(item.cta)}</span>
                  <Icon name="arrow" />
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section className="services-about-band" aria-labelledby="about-merged-title">
          <div className="services-about-head">
            <span className="lp-section-badge">
              <Icon name="info" />
              <span>{tr("عن المنصة")}</span>
            </span>
            <h2 id="about-merged-title">{tr("لماذا بنينا ديمافيو بهذه الطريقة؟")}</h2>
            <p>
              {tr("تساعدك المنصة على فهم المشاريع المنشورة وتجربتها عمليًا، وتجهيز طلب واضح ومرتب قبل بدء أي اتفاق أو تطوير.")}
            </p>
          </div>
          <div className="services-about-grid">
            {ABOUT_PILLARS.map((pillar) => (
              <article className="services-about-card" key={pillar.title}>
                <span className="service-icon">
                  <Icon name={pillar.icon} />
                </span>
                <h3>{tr(pillar.title)}</h3>
                <p>{tr(pillar.body)}</p>
              </article>
            ))}
          </div>
        </section>

        <div className="content-layout supporting-layout services-merged-bottom">
          <article className="reading-panel prose">
            {visible || aboutVisible ? (
              <div className="merged-editorial">
                {visible && (
                  <section>
                    <h2>{tr(page.title || "تفاصيل الخدمات")}</h2>
                    <div className="plain-copy">{tr(page.body)}</div>
                    {!approved && <p className="notice">{tr("محتوى تطوير قيد الاعتماد.")}</p>}
                  </section>
                )}
                {aboutVisible && (
                  <section>
                    <h2>{tr(aboutPage.title || "عن المنصة")}</h2>
                    <div className="plain-copy">{tr(aboutPage.body)}</div>
                    {!aboutPage.approved && <p className="notice">{tr("محتوى تطوير قيد الاعتماد.")}</p>}
                  </section>
                )}
              </div>
            ) : (
              <div className="services-workflow-note">
                <span className="lp-section-badge">
                  <Icon name="check" />
                  <span>{tr("منهجية واضحة")}</span>
                </span>
                <h2>{tr("كيف تبدأ معنا في ٣ خطوات؟")}</h2>
                <ol className="services-checklist">
                  <li>
                    <strong>{tr("استكشف أو صف احتياجك:")}</strong>{" "}
                    {tr("جرّب الأنظمة الجاهزة في صفحة المشاريع أو استخدم «ابحث عن حل» لتوليد خطة أولية.")}
                  </li>
                  <li>
                    <strong>{tr("أرسل الطلب للمراجعة:")}</strong>{" "}
                    {tr("حدد نوع الخدمة المطلوبة وأرفق الملاحظات دون الحاجة لإنشاء حساب.")}
                  </li>
                  <li>
                    <strong>{tr("راجع العرض وابدأ التنفيذ:")}</strong>{" "}
                    {tr("يتواصل معك الفريق لتأكيد المميزات، التكلفة، وزمن التسليم ثم متابعة الطلب خطوة بخطوة.")}
                  </li>
                </ol>
              </div>
            )}
          </article>
          <aside className="content-rail">
            <span className="section-symbol">
              <Icon name="chat" />
            </span>
            <h2>{tr("لديك سؤال أو احتياج؟")}</h2>
            <p>{tr("نراجع التفاصيل معك قبل الاتفاق.")}</p>
            <Link className="button" href="/contact/?source=services">
              <span>{tr("تواصل مع الفريق")}</span>
              <Icon name="arrow" />
            </Link>
            <div className="rail-links">
              <Link href="/projects/">{tr("المشاريع")}</Link>
              <Link href="/assistant/">{tr("ابحث عن حل")}</Link>
            </div>
          </aside>
        </div>
      </>
    );
  }

  return (
    <>
      <section className="page-intro supporting-intro">
        <Link className="back-link" href="/">
          <Icon name="arrow" />
          <span>{tr("الرئيسية")}</span>
        </Link>
        <span className="lp-section-badge">
          <Icon name={pages[slug].icon} />
          <span>{tr(pages[slug].eyebrow)}</span>
        </span>
        <h1>{tr(approved ? page.title : pages[slug].title)}</h1>
      </section>
      <div className="content-layout supporting-layout">
        <article className="reading-panel prose">
          {visible ? (
            <>
              <div className="plain-copy">{tr(page.body)}</div>
              {!approved && <p className="notice">{tr("محتوى تطوير قيد الاعتماد.")}</p>}
            </>
          ) : (
            <div className="content-pending">
              <span className="badge">{tr("قيد الإعداد")}</span>
              <h2>{tr("المحتوى لم يُنشر بعد")}</h2>
              <p>{tr("سيظهر محتوى هذه الصفحة بعد مراجعته واعتماده. يمكنك العودة إلى الرئيسية أو التواصل مع الفريق.")}</p>
              <div className="empty-actions">
                <Link className="button secondary" href="/">{tr("العودة إلى الرئيسية")}</Link>
              </div>
            </div>
          )}
        </article>
        <aside className="content-rail">
          <span className="section-symbol">
            <Icon name="chat" />
          </span>
          <h2>{tr("لديك سؤال أو احتياج؟")}</h2>
          <p>{tr("نراجع التفاصيل معك قبل الاتفاق.")}</p>
          <Link className="button" href="/contact/">
            <span>{tr("تواصل مع الفريق")}</span>
            <Icon name="arrow" />
          </Link>
          <div className="rail-links">
            <Link href="/projects/">{tr("المشاريع")}</Link>
            <Link href="/assistant/">{tr("ابحث عن حل")}</Link>
          </div>
        </aside>
      </div>
    </>
  );
}
