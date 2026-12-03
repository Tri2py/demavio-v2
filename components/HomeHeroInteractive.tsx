"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useTranslation } from "@/components/Preferences";
import { Icon } from "./Icon";

const SCENARIOS = [
  {
    id: "retail",
    icon: "store",
    label: "نقاط البيع والمخزون",
    title: "دفتر مبيعات وفواتير ومخزون في مكان واحد",
    summary: "تابع الكاشير، ديون العملاء، وتنبيهات نفاد الكمية من شاشة واحدة واضحة.",
    chips: ["فواتير باركود", "دفتر الديون", "يعمل محليًا"],
    href: "/projects/?business=retail",
    cta: "استكشف أنظمة التجارة",
  },
  {
    id: "services",
    icon: "calendar",
    label: "العيادات والمواعيد",
    title: "جدولة ذكية تمنع تضارب المواعيد",
    summary: "نظّم حجوزات المراجعين، سجل الزيارات، وتذاكر الصيانة مع رابط متابعة للعميل.",
    chips: ["تقويم يومي", "ملف المراجع", "تتبع الحالة"],
    href: "/projects/?business=services",
    cta: "استكشف أنظمة الخدمات",
  },
  {
    id: "custom",
    icon: "code",
    label: "نظام مخصص لعملك",
    title: "صف مشكلتك واحصل على خطة تنفيذ واضحة",
    summary: "نطابق احتياجك مع أنظمتنا أو نصمّم لك بنية نظام جديدة بمميزات محددة.",
    chips: ["تحليل الاحتياج", "خطة تنفيذ", "مراجعة مباشرة"],
    href: "/assistant/",
    cta: "صمّم حلك الآن",
  },
];

export function HomeHeroInteractive() {
  const tr = useTranslation();
  const [activeId, setActiveId] = useState("retail");
  const current = SCENARIOS.find((s) => s.id === activeId) || SCENARIOS[0];

  return (
    <div className="creative-stage" aria-label={tr("حلول Demavio")}>
      <div className="creative-stage-bar">
        <div className="creative-brand-chip">
          <Image
            src="/static/demavio-brand-mark.png"
            alt=""
            width={28}
            height={28}
            loading="eager"
          />
          <span>Demavio Studio</span>
        </div>
        <div className="creative-tabs" role="tablist" aria-label={tr("استكشف")}>
          {SCENARIOS.map((s, idx) => (
            <button
              key={s.id}
              id={`stage-tab-${s.id}`}
              type="button"
              role="tab"
              aria-selected={activeId === s.id}
              aria-controls="stage-tabpanel"
              tabIndex={activeId === s.id ? 0 : -1}
              className={activeId === s.id ? "creative-tab is-active" : "creative-tab"}
              onClick={() => setActiveId(s.id)}
              onKeyDown={(e) => {
                const isRtl = document.documentElement.dir === "rtl";
                const nextKey = isRtl ? "ArrowLeft" : "ArrowRight";
                const prevKey = isRtl ? "ArrowRight" : "ArrowLeft";
                let nextIdx = -1;
                if (e.key === nextKey) nextIdx = (idx + 1) % SCENARIOS.length;
                else if (e.key === prevKey) nextIdx = (idx - 1 + SCENARIOS.length) % SCENARIOS.length;
                else if (e.key === "Home") nextIdx = 0;
                else if (e.key === "End") nextIdx = SCENARIOS.length - 1;
                if (nextIdx >= 0) {
                  e.preventDefault();
                  const next = SCENARIOS[nextIdx];
                  setActiveId(next.id);
                  document.getElementById(`stage-tab-${next.id}`)?.focus();
                }
              }}
            >
              <Icon name={s.icon} />
              <span>{tr(s.label)}</span>
            </button>
          ))}
        </div>
      </div>

      <div
        id="stage-tabpanel"
        className="creative-stage-body"
        role="tabpanel"
        aria-labelledby={`stage-tab-${current.id}`}
        key={current.id}
      >
        <div className="creative-stage-icon">
          <Icon name={current.icon} />
        </div>
        <div className="creative-stage-content">
          <h2>{tr(current.title)}</h2>
          <p>{tr(current.summary)}</p>
          <div className="creative-chips">
            {current.chips.map((c) => (
              <span className="creative-chip" key={c}>
                <Icon name="check" />
                <span>{tr(c)}</span>
              </span>
            ))}
          </div>
        </div>
        <Link className="button creative-stage-cta" href={current.href}>
          <span>{tr(current.cta)}</span>
          <Icon name="arrow" />
        </Link>
      </div>
    </div>
  );
}
