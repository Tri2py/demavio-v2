"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslation } from "./Preferences";
import { GlassIcon } from "./GlassArt";
import { Icon } from "./Icon";
import { services } from "./services";

const groups = [
  ["all", "الكل"],
  ["build", "التطوير"],
  ["design", "التصميم والجودة"],
  ["operations", "التشغيل والدعم"],
] as const;

export function ServicesOverview({ home = false }: { home?: boolean }) {
  const tr = useTranslation();
  const [active, setActive] = useState<(typeof groups)[number][0]>("all");
  const visible = services.filter(service => active === "all" || service.group === active);

  return (
    <section id="services" className="services" aria-labelledby="services-grid-title">
      <header className="section-row">
        <h2 id="services-grid-title">{tr("خدماتنا")}</h2>
        {home && <Link className="text-link" href="/services/">{tr("كل الخدمات")}<Icon name="arrow" flip /></Link>}
      </header>
      <div className="service-selector" role="group" aria-label={tr("تصفية الخدمات")}>
        {groups.map(([key, label]) => (
          <button type="button" key={key} aria-pressed={active === key}
            aria-controls="service-list" onClick={() => setActive(key)}>
            {tr(label)}
          </button>
        ))}
        <span className="visually-hidden" role="status">{tr("عدد الخدمات المعروضة")} {visible.length}</span>
      </div>
      <div id="service-list" className="services-grid">
        {visible.map(({ id, title, summary, body }) => (
          <article className="service-card" key={id} id={id}>
            <GlassIcon name={id} />
            <h3>{tr(title)}</h3>
            <p>{tr(home ? summary : body)}</p>
            <Link
              className="service-request"
              prefetch={false}
              href={`/contact/?source=services&service=${id}`}
              aria-label={`${tr("اطلب الخدمة")} — ${tr(title)}`}
            >
              {tr("اطلب الخدمة")}<Icon name="arrow" flip />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
