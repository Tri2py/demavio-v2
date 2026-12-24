"use client";

import Link from "next/link";
import { useTranslation } from "@/components/Preferences";
import { Icon } from "./Icon";

export function HomeSections() {
  const tr = useTranslation();

  return (
    <>
      <section className="lp-section lp-assistant-band" aria-labelledby="guided-title">
        <div className="lp-assistant-bg" aria-hidden="true" />
        <div className="lp-assistant-copy">
          <span className="lp-section-badge">
            <Icon name="spark" />
            <span>{tr("مساعد الموقع")}</span>
          </span>
          <h2 id="guided-title">{tr("عندك سؤال عن خدماتنا؟")}</h2>
          <p>{tr("اسأل عن خدمات ديمافيو أو عن طريقة استخدام الموقع.")}</p>
          <div className="lp-assistant-cta">
            <div className="lp-assistant-actions">
              <Link className="button lp-btn-primary" href="/assistant/">
                <span>{tr("اسأل مساعد الموقع")}</span>
                <Icon name="arrow" />
              </Link>
              <Link className="button secondary lp-btn-secondary" href="/projects/">
                <Icon name="grid" />
                <span>{tr("استكشف المشاريع")}</span>
              </Link>
            </div>

          </div>
        </div>

        <div className="lp-blueprint-panel">
          <div className="lp-blueprint-head">
            <span className="lp-blueprint-title">
              <span className="lp-blueprint-dot" aria-hidden="true" />
              <span>{tr("أمثلة على الأسئلة")}</span>
            </span>
          </div>

          <ul className="lp-blueprint-steps">
            {["شو الخدمات اللي بتقدموها؟", "كيف بجرّب مشروع؟", "كيف بتابع طلبي؟"].map(question => (
              <li className="lp-blueprint-step" key={question}>
                <span className="lp-step-icon"><Icon name="chat" /></span>
                <strong>{tr(question)}</strong>
              </li>
            ))}
          </ul>


        </div>
      </section>

    </>
  );
}
