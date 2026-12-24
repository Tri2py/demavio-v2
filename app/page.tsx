import { getPreferences, getTranslation } from "@/server/preferences";
import { featuredCards } from "@/server/catalog";
import Link from "next/link";
import { all } from "@/server/db";
import { Icon } from "@/components/Icon";
import { ProjectCard } from "@/components/Projects";
import { HomeSections } from "@/components/HomeSections";
import { HomeHeroInteractive } from "@/components/HomeHeroInteractive";
import { ServicesOverview } from "@/components/ServicesOverview";
import { EngineeringWork } from "@/components/EngineeringWork";

export default async function Home() {
  const [tr, items, testimonials] = await Promise.all([
    getTranslation(),
    getPreferences().then(({ locale }) => featuredCards(locale)),
    all("SELECT attribution,text FROM platform_app_testimonial WHERE approved=1"),
  ]);

  return (
    <>
      <ServicesOverview home />
      <EngineeringWork tr={tr} />

      <section id="projects" className="studio-projects" aria-labelledby="home-projects-title">
        <div className="studio-row">
          <h2 id="home-projects-title">{tr("مشاريع مختارة")}</h2>
          <Link className="studio-link" href="/projects/">
            {tr("كل المشاريع")} <Icon name="arrow" />
          </Link>
        </div>
        <form className="studio-search" action="/projects/" method="get" role="search">
          <label className="visually-hidden" htmlFor="home-search">
            {tr("ما الذي تريد تنظيمه في عملك؟")}
          </label>
          <Icon name="search" />
          <input
            id="home-search"
            name="q"
            type="search"
            placeholder={tr("مثل: مبيعات، مخزون، مواعيد…")}
          />
          <button type="submit" className="button">{tr("ابحث")}</button>
        </form>
        <div className="project-grid">
          {items.length ? (
            items.map((p) => <ProjectCard key={p.id} project={p} />)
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
        <HomeHeroInteractive />
      </section>

      <HomeSections />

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
