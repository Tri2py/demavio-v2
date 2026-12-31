import Link from "next/link";
import { Suspense } from "react";
import { getPreferences, getTranslation } from "@/server/preferences";
import { featuredCards, projectCardData } from "@/server/catalog";
import { all } from "@/server/db";
import { HomeDiscovery } from "@/components/Discovery";
import { HomeSections } from "@/components/HomeSections";
import { Panorama } from "@/components/Panorama";
import { GlassArt } from "@/components/GlassArt";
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
  const [tr, { locale }] = await Promise.all([getTranslation(), getPreferences()]);
  const items = await featuredCards(locale, 6);

  return (
    <>
      <section id="home" className="hero bleed on-dark" aria-labelledby="hero-title">
        <div className="wrap">
          <div className="hero-copy">
            <h1 id="hero-title">{tr("شو بتعمل")} <span>{tr("ديمافيو؟")}</span></h1>
            <p>{tr("مواقع وتطبيقات وأنظمة على قياس شغلك.")}</p>
            <div className="hero-actions">
              <Link className="button" href="/contact/">{tr("احكيلنا عن مشروعك")}</Link>
              <a className="button secondary" href="#services">{tr("استكشف خدماتنا")}</a>
            </div>
          </div>
          <div className="hero-art">
            <GlassArt name="mark" priority sizes="(min-width: 62rem) 32vw, 60vw" />
            <GlassArt name="bubbles" sizes="14rem" />
            <GlassArt name="phone" sizes="10rem" />
            <GlassArt name="bag" sizes="12rem" />
          </div>
        </div>
      </section>
      <Panorama tr={tr} locale={locale} />
      {items.length > 0 && <ProjectShowcase projects={items.map(projectCardData)} />}
      <ServicesOverview home />
      <EngineeringWork tr={tr} />
      <Suspense fallback={null}><Testimonials /></Suspense>
      <HomeSections />
      <HomeDiscovery />
    </>
  );
}
