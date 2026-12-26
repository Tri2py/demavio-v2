"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "./Preferences";
import { services } from "./services";

const groups = [
  ["all", "الكل", "الكل"],
  ["build", "التطوير", "تطوير"],
  ["design", "التصميم والجودة", "تصميم"],
  ["operations", "التشغيل والدعم", "تشغيل"],
] as const;

export function ServicesOverview({ home = false }: { home?: boolean }) {
  const tr = useTranslation();
  const [active, setActive] = useState<(typeof groups)[number][0]>("all");
  const visible = services.filter(service => active === "all" || service.group === active);
  const Heading = home ? "h2" : "h1";
  const CardHeading = home ? "h3" : "h2";

  return (
    <section id="services" data-compact={home} aria-labelledby="services-grid-title">
      <header className="studio-intro">
        <div>
          <Heading id="services-grid-title">{tr(home ? "خدماتنا" : "خدماتنا الهندسية")}</Heading>
          {!home && (
            <p>{tr("نصمّم ونطوّر مواقع وتطبيقات وأنظمة تناسب عملك، ونرافق فريقك من الفكرة إلى الإطلاق والصيانة.")}</p>
          )}
        </div>
        {home ? (
          <Link className="studio-link" href="/services/">{tr("كل الخدمات")}</Link>
        ) : (
          <nav aria-label={tr("تعرّف على ديمافيو")}>
            <Link href="/#about">{tr("فريقنا")}</Link>
            <Link href="/#process">{tr("طريقة الشغل")}</Link>
            <Link href="/#work">{tr("أعمالنا")}</Link>
          </nav>
        )}
      </header>
      <div className="service-selector" role="group" aria-label={tr("تصفية الخدمات")}>
        {groups.map(([key, label, short]) => (
          <button type="button" key={key} aria-pressed={active === key}
            aria-controls="service-list" onClick={() => setActive(key)}>
            <span className="service-full">{tr(label)}</span>
            <span className="service-short">{tr(short)}</span>
          </button>
        ))}
        <span className="visually-hidden" role="status">{tr("عدد الخدمات المعروضة")} {visible.length}</span>
      </div>
      <div id="service-list" className="services-grid">
        {visible.map(({ id, title, summary, body }) => (
          <article className="service-card" key={id} id={id}>
            <CardHeading>{tr(title)}</CardHeading>
            <p>{tr(home ? summary : body)}</p>
            <Link
              className="service-request"
              prefetch={false}
              href={`/contact/?source=services&service=${id}`}
              aria-label={`${tr("اطلب الخدمة")} — ${tr(title)}`}
            >
              <span className="service-full">{tr("اطلب الخدمة")}</span>
              <span className="service-short">{tr("اطلب")}</span>
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
