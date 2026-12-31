import { getPreferences, getTranslation } from "@/server/preferences";
import { localizeContent } from "@/server/content";
import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { one } from "@/server/db";
import { Icon } from "@/components/Icon";
import { PageHero } from "@/components/PageHero";
import { ServicesOverview } from "@/components/ServicesOverview";
import { ServicesDiscovery } from "@/components/Discovery";
import { pageMetadata } from "@/server/seo";
import { cache } from "react";

const pages: Record<string, { title: string }> = {
  services: { title: "الخدمات وعن المنصة" },
  faq: { title: "الأسئلة الشائعة" },
  privacy: { title: "الخصوصية" },
  "demo-terms": { title: "شروط التجربة" },
};

const ABOUT_PILLARS = [
  {
    title: "معاينة حية قبل أي التزام",
    body: "افهم المميزات المنفذة والقيود وشاهد التجارب المتاحة بحرية ودون إنشاء حساب.",
  },
  {
    title: "دليل لاستخدام الموقع",
    body: "مساعد الموقع يجيب عن خدماتنا ويرشدك إلى الصفحة المناسبة.",
  },
  {
    title: "اتفاق مباشر مع الفريق",
    body: "لا يوجد دفع تلقائي أو وعود غامضة؛ نراجع النطاق والسعر وموعد التسليم معك مباشرة.",
  },
] as const;

const contentPage = cache((slug: string) =>
  one("SELECT title,body,translations,approved FROM platform_app_contentpage WHERE slug=?", slug),
);

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "services" || slug === "about") {
    return pageMetadata({
      path: "/services/",
      title: "خدماتنا الهندسية",
      description: "نصمّم ونطوّر مواقع وتطبيقات وأنظمة تناسب عملك، ونرافق فريقك من الفكرة إلى الإطلاق والصيانة.",
    });
  }
  if (!Object.hasOwn(pages, slug)) notFound();
  const record = await contentPage(slug);
  if (!record?.approved) return { title: (await getTranslation())(pages[slug].title) };
  const page = localizeContent(record, (await getPreferences()).locale);
  return pageMetadata({
    path: "/" + slug + "/",
    title: page.title,
    description: page.body || page.title,
  });
}

export default async function Content({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (slug === "about") redirect("/services/");
  const tr = await getTranslation();
  if (!Object.hasOwn(pages, slug)) notFound();
  const locale = (await getPreferences()).locale;
  const [rawPage, rawAbout] = await Promise.all([
    contentPage(slug),
    slug === "services" ? contentPage("about") : undefined,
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
        <PageHero
          title={tr("خدماتنا الهندسية")}
          lead={tr("نصمّم ونطوّر مواقع وتطبيقات وأنظمة تناسب عملك، ونرافق فريقك من الفكرة إلى الإطلاق والصيانة.")}
          art="blocks"
        >
          <nav className="hero-links" aria-label={tr("تعرّف على ديمافيو")}>
            <Link href="/#about">{tr("فريقنا")}</Link>
            <Link href="/#process">{tr("طريقة الشغل")}</Link>
            <Link href="/#work">{tr("أعمالنا")}</Link>
          </nav>
        </PageHero>
        <ServicesOverview />

        <section id="about" className="services-about-band" aria-labelledby="about-merged-title">
          <div className="services-about-head">
            <h2 id="about-merged-title">{tr("لماذا بنينا ديمافيو بهذه الطريقة؟")}</h2>
            <p>
              {tr("تساعدك المنصة على فهم المشاريع المنشورة وتجربتها عمليًا، وتجهيز طلب واضح ومرتب قبل بدء أي اتفاق أو تطوير.")}
            </p>
          </div>
          <div className="services-about-grid">
            {ABOUT_PILLARS.map((pillar, index) => (
              <article className="services-about-card" key={pillar.title}>
                <span className="icon-tile"><Icon name={(["preview", "guide", "agreement"] as const)[index % 3]} /></span>
                <h3>{tr(pillar.title)}</h3>
                <p>{tr(pillar.body)}</p>
              </article>
            ))}
          </div>
        </section>

        <div id="process" className="content-layout supporting-layout services-merged-bottom">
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
                <h2>{tr("كيف تبدأ معنا في ٣ خطوات؟")}</h2>
                <ol className="services-checklist">
                  <li>
                    <strong>{tr("استكشف أو صف احتياجك:")}</strong>{" "}
                    {tr("جرّب الأنظمة الجاهزة في صفحة المشاريع، أو اسأل مساعد الموقع عن طريقة المعاينة.")}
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
            <h2>{tr("لديك سؤال أو احتياج؟")}</h2>
            <p>{tr("نراجع التفاصيل معك قبل الاتفاق.")}</p>
            <Link className="button" href="/contact/?source=services">
              <span>{tr("تواصل مع الفريق")}</span>
            </Link>
            <div className="rail-links">
              <Link href="/projects/">{tr("المشاريع")}</Link>
              <Link href="/assistant/">{tr("مساعد الموقع")}</Link>
            </div>
          </aside>
        </div>
        <ServicesDiscovery />
      </>
    );
  }

  return (
    <>
      <PageHero title={tr(approved ? page.title : pages[slug].title)} />
      <div className="content-layout supporting-layout">
        <article className="reading-panel prose">
          {visible ? (
            <>
              <div className="plain-copy">{tr(page.body)}</div>
              {!approved && <p className="notice">{tr("محتوى تطوير قيد الاعتماد.")}</p>}
            </>
          ) : (
            <div className="content-pending">
              <h2>{tr("المحتوى لم يُنشر بعد")}</h2>
              <p>{tr("سيظهر محتوى هذه الصفحة بعد مراجعته واعتماده. يمكنك العودة إلى الرئيسية أو التواصل مع الفريق.")}</p>
              <div className="empty-actions">
                <Link className="button secondary" href="/">{tr("العودة إلى الرئيسية")}</Link>
              </div>
            </div>
          )}
        </article>
        <aside className="content-rail">
          <h2>{tr("لديك سؤال أو احتياج؟")}</h2>
          <p>{tr("نراجع التفاصيل معك قبل الاتفاق.")}</p>
          <Link className="button" href="/contact/">
            <span>{tr("تواصل مع الفريق")}</span>
          </Link>
          <div className="rail-links">
            <Link href="/projects/">{tr("المشاريع")}</Link>
            <Link href="/assistant/">{tr("مساعد الموقع")}</Link>
          </div>
        </aside>
      </div>
    </>
  );
}
