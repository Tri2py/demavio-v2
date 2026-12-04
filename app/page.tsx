import { localizedProjects, localizedTaxonomies } from "@/server/preferences";
import { getTranslation } from "@/server/preferences";
import Link from "next/link";
import Image from "next/image";
import { all } from "@/server/db";
import { Icon } from "@/components/Icon";
import { ProjectCard } from "@/components/Projects";
import { HomeSections } from "@/components/HomeSections";
import { HomeHeroInteractive } from "@/components/HomeHeroInteractive";
import { configuredAssistantProvider } from "@/server/assistant-provider";

export default async function Home() {
  const [tr, catalog, terms, testimonials] = await Promise.all([
    getTranslation(),
    localizedProjects(),
    localizedTaxonomies(),
    all("SELECT attribution,text FROM platform_app_testimonial WHERE approved=1"),
  ]);
  const items = catalog.slice(0, 3);
  const categories = terms.filter((t) => t.kind === "business");

  return (
    <>
      <section className="creative-hero" aria-labelledby="hero-title">
        <div className="creative-hero-bg" aria-hidden="true" />
        <div className="creative-hero-inner">
          <div className="creative-crest">
            <Image
              src="/static/demavio-brand-mark.png"
              alt=""
              width={220}
              height={220}
              sizes="(max-width: 700px) 136px, 176px"
              loading="eager"
              fetchPriority="high"
            />
          </div>

          <h1 id="hero-title">
            {tr("أنظمة جاهزة ومخصّصة")}{" "}
            <span className="hero-accent">{tr("لإدارة عملك بوضوح.")}</span>
          </h1>

          <p className="creative-hero-lead">
            {tr("جرّب حلولنا الجاهزة أو اطلب نظامًا على مقاس فريقك.")}
          </p>

          <div className="creative-hero-actions">
            <Link
              className="button lp-btn-primary"
              href={items.length ? "/projects/" : "/assistant/"}
            >
              <span>{tr(items.length ? "جرّب المشاريع الجاهزة" : "صمّم حلك في دقيقة")}</span>
              <Icon name={items.length ? "arrow" : "chat"} />
            </Link>
            <Link
              className="button secondary lp-btn-secondary"
              href={items.length ? "/assistant/" : "/projects/"}
            >
              <Icon name={items.length ? "chat" : "grid"} />
              <span>{tr(items.length ? "صمّم حلك في دقيقة" : "جرّب المشاريع الجاهزة")}</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="creative-stage-section" aria-label={tr("حلول Demavio")}>
        <HomeHeroInteractive />
      </section>

      <section className="creative-command" aria-label={tr("استكشف")}>
        <form className="lp-search-bar" action="/projects/" method="get" role="search">
          <label className="visually-hidden" htmlFor="home-search">
            {tr("ما الذي تريد تنظيمه في عملك؟")}
          </label>
          <div className="lp-search-input-wrap">
            <Icon name="search" />
            <input
              id="home-search"
              name="q"
              type="search"
              placeholder={tr("ما الذي تريد تنظيمه؟ (مبيعات، مخزون، مواعيد…)")}
            />
          </div>
          <button type="submit" className="button">
            <span>{tr("ابحث")}</span>
            <Icon name="arrow" />
          </button>
        </form>

        {items.length > 0 && (
          <div className="lp-categories">
            <span className="lp-cat-label">
              <Icon name="filter" />
              <span>{tr("ابدأ من عالمك:")}</span>
            </span>
            <div className="lp-cat-pills">
              {categories.map((c) => (
                <Link key={c.id} className="lp-cat-pill" href={`/projects/?business=${c.slug}`}>
                  <Icon name={c.slug === "retail" ? "store" : "calendar"} />
                  <span>{tr(c.name)}</span>
                  <Icon name="arrow" />
                </Link>
              ))}
              <Link className="lp-cat-pill lp-cat-pill-accent" href="/assistant/">
                <Icon name="chat" />
                <span>{tr("لدي احتياج مختلف")}</span>
                <Icon name="arrow" />
              </Link>
            </div>
          </div>
        )}
      </section>

      <section className="lp-section lp-projects" aria-labelledby="home-projects-title">
        <div className="lp-section-head">
          <div>
            <span className="lp-section-badge">
              <Icon name="grid" />
              <span>{tr("المشاريع")}</span>
            </span>
            <h2 id="home-projects-title">{tr("حلول تبدأ منها.")}</h2>
            <p>{tr("استكشف المميزات، جرّب المتاح، واختر ما يناسب طريقة عملك.")}</p>
          </div>
          <Link className="lp-all-link" href="/projects/">
            <span>{tr("كل المشاريع")}</span>
            <Icon name="arrow" />
          </Link>
        </div>

        <div className="creative-bento-grid">
          {items.length ? (
            <>
              {items.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
              <Link className="creative-bento-cta" href="/assistant/">
                <span className="creative-bento-icon">
                  <Icon name="spark" />
                </span>
                <div>
                  <h3>{tr("عندك فكرة خاصة لعملك؟")}</h3>
                  <p>{tr("صف مشكلتك وسنقترح لك حلاً عمليًا وخطوات تنفيذه في دقيقة.")}</p>
                </div>
                <span className="creative-bento-go">
                  <span>{tr("صمّم حلك الآن")}</span>
                  <Icon name="arrow" />
                </span>
              </Link>
            </>
          ) : (
            <div className="home-catalog-empty">
              <span className="section-symbol">
                <Icon name="grid" />
              </span>
              <div>
                <h3>{tr("المعرض بانتظار أول مشروع")}</h3>
                <p>{tr("ستظهر المشاريع هنا عند نشرها. يمكنك الآن وصف احتياجك أو طلب حل مخصص.")}</p>
              </div>
              <Link className="button secondary" href="/contact/?kind=new_solution">
                {tr("اطلب حلًا جديدًا")}
              </Link>
            </div>
          )}
        </div>
      </section>

      <HomeSections externalAI={Boolean(configuredAssistantProvider())} />

      {testimonials.length > 0 && (
        <section className="lp-section lp-testimonials" aria-label={tr("شهادات معتمدة")}>
          <h2>{tr("شهادات معتمدة")}</h2>
          <div className="lp-testimonial-grid">
            {testimonials.map((t, i) => (
              <blockquote className="lp-testimonial-card" key={i}>
                <p>{tr(t.text)}</p>
                <cite>{tr(t.attribution)}</cite>
              </blockquote>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
