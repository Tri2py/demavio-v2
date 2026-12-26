import Image from "next/image";
import { Suspense } from "react";
import { getPreferences, getTranslation } from "@/server/preferences";
import { featuredCards, projectCardData } from "@/server/catalog";
import { all } from "@/server/db";
import { HomeDiscovery } from "@/components/Discovery";
import { HomeSections } from "@/components/HomeSections";
import { ProjectShowcase } from "@/components/ProjectShowcase";
import { ServicesOverview } from "@/components/ServicesOverview";
import { EngineeringWork } from "@/components/EngineeringWork";

export { homeMetadata as generateMetadata } from "@/server/seo";

async function Testimonials() {
  const [tr, testimonials] = await Promise.all([
    getTranslation(),
    all("SELECT attribution,text FROM platform_app_testimonial WHERE approved=1"),
  ]);
  if (!testimonials.length) return null;
  return (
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
  );
}

export default async function Home() {
  const [tr, items] = await Promise.all([
    getTranslation(),
    getPreferences().then(({ locale }) => featuredCards(locale, 6)),
  ]);

  return (
    <>
      <section id="home" aria-labelledby="hero-title">
        <div className="intro-statement">
          <Image
            src="/static/demavio-mark-256.webp"
            alt=""
            width={88}
            height={88}
            unoptimized
            loading="eager"
          />
          <h1 id="hero-title">
            {tr("نصمّم ونبني ونشغّل")}{" "}
            <span>{tr("منتجاتك الرقمية")}</span>
          </h1>
          <p>{tr("فريق هندسي واحد لتطبيقات الويب والموبايل، والأنظمة الخلفية، وتخصيص الأنظمة الجاهزة.")}</p>
          <div className="intro-actions">
            <a className="button" href="#services">{tr("استكشف خدماتنا")}</a>
            <a className="button secondary" href={items.length ? "#projects" : "/projects/"}>{tr("المشاريع")}</a>
          </div>
        </div>
        {items.length > 0 && <ProjectShowcase projects={items.map(projectCardData)} />}
      </section>
      <ServicesOverview home />
      <EngineeringWork tr={tr} />
      <HomeSections />
      <Suspense fallback={null}><Testimonials /></Suspense>
      <HomeDiscovery />
    </>
  );
}
