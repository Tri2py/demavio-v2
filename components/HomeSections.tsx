"use client";

import Link from "next/link";
import { useTranslation } from "@/components/Preferences";
import { Icon } from "./Icon";

export function HomeSections({ externalAI = false }: { externalAI?: boolean }) {
  const tr = useTranslation();

  return (
    <>
      <section className="lp-section lp-assistant-band" aria-labelledby="guided-title">
        <div className="lp-assistant-bg" aria-hidden="true" />
        <div className="lp-assistant-copy">
          <span className="lp-section-badge">
            <Icon name="spark" />
            <span>{tr("ابحث عن حل")}</span>
          </span>
          <h2 id="guided-title">
            {tr("تعرف المشكلة،")}
            <br />
            <span className="lp-title-accent">{tr("لكن لم تحدد الحل بعد؟")}</span>
          </h2>
          <p>
            {tr(
              "صف كيف تعمل الآن وما الذي تريد تحسينه. نقترح حلًا واضحًا وطريقة عمله وخطوات تنفيذه، ثم تراجعه وترسله لفريقنا إذا ناسبك.",
            )}
          </p>
          <div className="lp-assistant-cta">
            <div className="lp-assistant-actions">
              <Link className="button lp-btn-primary" href="/assistant/">
                <span>{tr("صمّم حلك الآن")}</span>
                <Icon name="arrow" />
              </Link>
              <Link className="button secondary lp-btn-secondary" href="/projects/">
                <Icon name="grid" />
                <span>{tr("استكشف المشاريع")}</span>
              </Link>
            </div>
            <p className="lp-assistant-note">
              <Icon name="info" />
              <span>
                {tr(
                  externalAI
                    ? "يمكنك الحصول على حل مقترح بمساعدة الذكاء الاصطناعي بعد موافقتك، ثم إرساله لفريقنا."
                    : "المتاح حاليًا بحث منظّم، دون مزوّد ذكاء اصطناعي متصل.",
                )}
              </span>
            </p>
          </div>
        </div>

        <div className="lp-blueprint-panel">
          <div className="lp-blueprint-head">
            <span className="lp-blueprint-title">
              <span className="lp-blueprint-dot" aria-hidden="true" />
              <span>{tr("مخطط الحل الموجّه")}</span>
            </span>
            <span className="lp-blueprint-pill">{tr("٣ خطوات واضحة")}</span>
          </div>

          <ol className="lp-blueprint-steps">
            <li className="lp-blueprint-step">
              <span className="lp-step-icon">
                <Icon name="chat" />
              </span>
              <div className="lp-step-body">
                <div className="lp-step-meta">
                  <span className="lp-step-num">{tr("٠١")}</span>
                  <strong>{tr("١. صف عملك بكلامك")}</strong>
                </div>
                <p>{tr("«عندي محل وبسجّل المبيعات والديون على دفتر. بدي طريقة أوضح لمتابعة الشغل.»")}</p>
              </div>
            </li>
            <li className="lp-blueprint-step">
              <span className="lp-step-icon">
                <Icon name="tool" />
              </span>
              <div className="lp-step-body">
                <div className="lp-step-meta">
                  <span className="lp-step-num">{tr("٠٢")}</span>
                  <strong>{tr("٢. نحدد الأجهزة والمميزات والقيود")}</strong>
                </div>
                <p>{tr("نطابق احتياجك مع المشاريع المتاحة أو نقترح بنية حل جديدة.")}</p>
              </div>
            </li>
            <li className="lp-blueprint-step">
              <span className="lp-step-icon">
                <Icon name="document" />
              </span>
              <div className="lp-step-body">
                <div className="lp-step-meta">
                  <span className="lp-step-num">{tr("٠٣")}</span>
                  <strong>{tr("٣. راجع الخطة وأرسلها للتنفيذ")}</strong>
                </div>
                <p>{tr("حل واضح تراجعه وتعدّله بالكامل قبل إرساله إلى فريقنا.")}</p>
              </div>
            </li>
          </ol>

          <div className="lp-blueprint-foot">
            <span>
              <Icon name="check" />
              <span>{tr("مطابقة المشاريع")}</span>
            </span>
            <span>
              <Icon name="layers" />
              <span>{tr("خطة تنفيذ منظّمة")}</span>
            </span>
            <span>
              <Icon name="shield" />
              <span>{tr("مراجعة قبل الحفظ")}</span>
            </span>
          </div>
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
            <Link className="lp-journey-link" href="/assistant/">
              <span>{tr("رتّب احتياجك")}</span>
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
