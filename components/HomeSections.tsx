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

      <section className="lp-section lp-journey" aria-labelledby="journey-title">
        <div className="lp-section-head">
          <div>
            <span className="lp-section-badge">
              <Icon name="layers" />
              <span>{tr("آلية العمل")}</span>
            </span>
            <h2 id="journey-title">{tr("من الاستكشاف إلى اتفاق واضح")}</h2>
            <p>{tr("القرار لك، والتفاصيل نراجعها معك.")}</p>
          </div>
        </div>

        <div className="lp-journey-grid">
          <article className="lp-journey-card">
            <div className="lp-journey-top">
              <span className="lp-journey-num">{tr("٠١")}</span>
              <span className="lp-journey-icon">
                <Icon name="search" />
              </span>
            </div>
            <h3>{tr("اكتشف وجرّب")}</h3>
            <p>
              {tr(
                "راجع المميزات المنفذة والقيود، وافتح التجربة المتاحة لتفهم كيف يمكن للمشروع أن يخدمك.",
              )}
            </p>
            <Link className="lp-journey-link" href="/projects/">
              <span>{tr("ابدأ من الكتالوج")}</span>
              <Icon name="arrow" />
            </Link>
          </article>

          <article className="lp-journey-card">
            <div className="lp-journey-top">
              <span className="lp-journey-num">{tr("٠٢")}</span>
              <span className="lp-journey-icon">
                <Icon name="document" />
              </span>
            </div>
            <h3>{tr("جهّز طلبك")}</h3>
            <p>
              {tr(
                "اختر المشروع أو التخصيص الذي تحتاجه. تراجع بياناتك وملخص احتياجك قبل تأكيد حفظ الطلب.",
              )}
            </p>
            <Link className="lp-journey-link" href="/contact/">
              <span>{tr("جهّز طلبك")}</span>
              <Icon name="arrow" />
            </Link>
          </article>

          <article className="lp-journey-card">
            <div className="lp-journey-top">
              <span className="lp-journey-num">{tr("٠٣")}</span>
              <span className="lp-journey-icon">
                <Icon name="users" />
              </span>
            </div>
            <h3>{tr("اتفق مع الفريق")}</h3>
            <p>
              {tr(
                "نتواصل معك لمراجعة نطاق العمل والسعر وحقوق الاستخدام وموعد التسليم. الاتفاق يتم مباشرة مع الفريق.",
              )}
            </p>
            <Link className="lp-journey-link" href="/contact/">
              <span>{tr("تواصل معنا")}</span>
              <Icon name="arrow" />
            </Link>
          </article>
        </div>
      </section>
    </>
  );
}
