"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Icon } from "./Icon";
import { useTranslation } from "./Preferences";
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
  const heading = tr("خدماتنا الهندسية").split(" ");
  const target = home ? "" : "/";

  return (
    <section id="services" aria-labelledby="services-grid-title">
      <div className="studio-intro">
        <div>
          <h1 id="services-grid-title">{heading.slice(0, -1).join(" ")} <span>{heading.at(-1)}</span></h1>
          <p>{tr("نصمّم ونطوّر مواقع وتطبيقات وأنظمة تناسب عملك، ونرافق فريقك من الفكرة إلى الإطلاق والصيانة.")}</p>
          <nav aria-label={tr("تعرّف على ديمافيو")}>
            <Link href={target + "#work"}>{tr("أعمالنا")} <Icon name="arrow" /></Link>
            <Link href={target + "#process"}>{tr("طريقة الشغل")}</Link>
            <Link href={target + "#about"}>{tr("فريقنا")}</Link>
          </nav>
        </div>
        <div className="studio-visual" aria-hidden="true">
          <Image src="/engineering.webp" alt="" width={900} height={600} unoptimized loading="eager" fetchPriority="high" />
        </div>
      </div>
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
        {visible.map(({ id, icon, title, body }) => (
          <article className="service-card" key={id}>
            <span className="service-icon"><Icon name={icon} duotone /></span>
            <h2>{tr(title)}</h2>
            <p>{tr(body)}</p>
            <Link
              className="service-request"
              href={`/contact/?source=services&service=${id}`}
              aria-label={`${tr("اطلب الخدمة")} — ${tr(title)}`}
            >
              {tr("اطلب الخدمة")} <Icon name="arrow" />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
