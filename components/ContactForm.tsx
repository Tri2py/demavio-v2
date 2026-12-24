"use client";
import { useTranslation } from "@/components/Preferences";

import { useState, useRef } from "react";
import Link from "next/link";
import { post } from "./api";
import { Icon } from "./Icon";
import { FlowSteps } from "./FlowSteps";
type Draft = {
  kind: string;
  source: string;
  project_ids: number[];
  summary: string;
  serviceTitle?: string;
  conversation_id?: string;
  conversation_token: string;
  business?: string;
  problem?: string;
  budget?: string;
  timing?: string;
};
export function ContactForm({
  projects,
  initial,
}: {
  projects: { id: number; name: string; availability: string }[];
  initial: Draft;
}) {
  const tr = useTranslation();
  const serviceIntro = initial.serviceTitle
    ? `${tr("طلب خدمة")} — ${tr(initial.serviceTitle)}\n\n`
    : "";
  const hasOffers = projects.some(p => ["ready", "customizable"].includes(p.availability));
  const initialKind = ["general", "purchase", "customization", "new_solution", "maintenance"].includes(initial.kind)
    ? (!hasOffers && ["purchase", "customization"].includes(initial.kind) ? "new_solution" : initial.kind)
    : "general";
  const [kind, setKind] = useState(initialKind),
    [review, setReview] = useState<Record<string, any> | null>(null),
    [values, setValues] = useState<Record<string, string>>({
      summary: initial.summary,
      business: initial.business || "",
      problem: initial.problem || "",
      budget: initial.budget || "",
      timing: initial.timing || "",
    }),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(""),
    [busy, setBusy] = useState(false),
    [consent, setConsent] = useState(false);
  const form = useRef<HTMLFormElement>(null),
    heading = useRef<HTMLHeadingElement>(null),
    errorBox = useRef<HTMLDivElement>(null);
  const [selectedProjects, setSelectedProjects] = useState<number[]>(
    initial.project_ids.filter(id => projects.some(p => p.id === id)),
  );
  const requiresProject = kind === "purchase" || kind === "customization";
  function reviewForm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget),
      data = Object.fromEntries(fd) as Record<string, string>;
    if (!data.email && !data.phone) {
      setError("أضف بريدًا إلكترونيًا أو رقم هاتف لنتمكن من الرد عليك بمقترح واضح.");
      requestAnimationFrame(() => errorBox.current?.focus());
      return;
    }
    if (requiresProject && !selectedProjects.length) {
      const picker = e.currentTarget.querySelector<HTMLDetailsElement>(".project-picker");
      if (picker) picker.open = true;
      setError("اختر المشروع");
      requestAnimationFrame(() => errorBox.current?.focus());
      return;
    }
    setValues(data);
    setError("");
    setConsent(false);
    setReview({
      ...data,
      summary: serviceIntro + data.summary,
      kind,
      source: initial.source,
      project_ids: selectedProjects,
      conversation_id: initial.conversation_id,
      conversation_token: initial.conversation_token,
      idempotency_key: crypto.randomUUID(),
    });
    setTimeout(() => heading.current?.focus(), 0);
  }
  async function confirm() {
    if (!review || !consent || busy) return;
    setBusy(true);
    setError("");
    try {
      const { project, ...data } = review;
      const result = await post("enquiries", {
        ...data,
        consent: true,
        reviewed: true,
      });
      setSaved(result.reference);
    } catch (e) {
      setError((e as Error).message);
      requestAnimationFrame(() => errorBox.current?.focus());
    } finally {
      setBusy(false);
    }
  }
  if (saved)
    return (
      <section className="contact-saved" role="status">
        <FlowSteps step={2} />
        <div className="saved-symbol"><Icon name="check" /></div>
        <h2>{tr("تم حفظ طلبك")}</h2>
        <p>
          {tr("مرجع الطلب:")}
          <bdi>{tr(saved)}</bdi>
        </p>
        <p>{tr("المرجع يؤكد الحفظ، وليس قبول عرض أو موعد تسليم.")}</p>
        <Link className="button" href={`/track/?reference=${encodeURIComponent(saved)}`}>{tr("متابعة طلبك")}</Link>
        <Link className="button secondary" href="/projects/">
          {tr("العودة للمشاريع")}
        </Link>
      </section>
    );
  return (
    <div className="contact-layout">
      <section className="form-panel intake-panel" aria-busy={busy}>
        <FlowSteps step={review ? 1 : 0} />
        {error && (
          <div className="next-error" role="alert" ref={errorBox} tabIndex={-1}>
            {tr(error)}
          </div>
        )}
        {review ? (
          <div id="review-panel">
            <h2 ref={heading} tabIndex={-1}>
              {tr("راجع طلبك قبل الحفظ")}
            </h2>
            <dl className="review-details">
              {[
                [tr("الاسم"), review.name],
                [tr("البريد"), review.email || "—"],
                [tr("الهاتف"), review.phone || "—"],
                [tr("الملخص"), review.summary],
                [
                  tr("نوع الطلب"),
                  tr(
                    (
                      {
                        general: initial.serviceTitle ? "طلب خدمة" : "استفسار عام",
                        purchase: "استفسار عن مشروع",
                        customization: "تخصيص مشروع",
                        new_solution: "حل جديد",
                        maintenance: "صيانة",
                      } as Record<string, string>
                    )[review.kind],
                  ),
                ],
                [tr("النشاط"), review.business || "—"],
                [tr("المشكلة"), review.problem || "—"],
                [
                  tr("المشاريع المختارة"),
                  projects
                    .filter((p) => review.project_ids.includes(p.id))
                    .map((p) => tr(p.name))
                    .join("، ") || "—",
                ],
                [tr("الميزانية"), review.budget || tr("غير محددة")],
                [tr("الموعد"), review.timing || tr("غير محدد")],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt>{tr(label)}</dt>
                  <dd dir="auto">{value}</dd>
                </div>
              ))}
            </dl>
            <label className="check">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => setConsent(e.target.checked)}
              />
              <span>{tr("أوافق على حفظ بيانات الطلب والتواصل معي وفق")}{" "}
              <Link href="/privacy/">{tr("سياسة الخصوصية")}</Link>.</span>
            </label>
            <div className="actions">
              <button
                type="button"
                disabled={!consent || busy}
                onClick={confirm}
              >
                {busy ? tr("جارٍ الحفظ…") : tr("أؤكد حفظ الطلب")}
                <Icon name="check" />
              </button>
              <button
                type="button"
                className="button secondary"
                disabled={busy}
                onClick={() => { setReview(null); requestAnimationFrame(() => form.current?.querySelector<HTMLInputElement>('[name="name"]')?.focus()); }}
              >
                {tr("تعديل الطلب")}
              </button>
            </div>
          </div>
        ) : (
          <form ref={form} onSubmit={reviewForm}>
            <div className="form-section-heading">
              <h2>{tr("لنبدأ بالأساسيات")}</h2>
              <p>{tr("أضف اسمك ووسيلة تواصل واحدة، ثم لخّص ما تحتاجه.")}</p>
            </div>
            <div className="form-grid">
              <label className="full">
                {tr("نوع الطلب")}
                <select
                  name="kind"
                  value={kind}
                  onChange={(e) => {
                    const next = e.target.value;
                    setKind(next);
                    if (["purchase", "customization"].includes(next))
                      setSelectedProjects(ids => ids.filter(id => projects.some(p => p.id === id && ["ready", "customizable"].includes(p.availability))));
                  }}
                >
                  <option value="general">{tr(initial.serviceTitle ? "طلب خدمة" : "استفسار عام")}</option>
                  <option value="purchase" disabled={!hasOffers}>{tr("استفسار عن مشروع")}</option>
                  <option value="customization" disabled={!hasOffers}>{tr("تخصيص مشروع")}</option>
                  <option value="new_solution">{tr("حل جديد")}</option>
                  <option value="maintenance">{tr("صيانة")}</option>
                </select>
              </label>
              {projects.length > 0 && (
                <details
                  className="optional-intake project-picker full"
                  open={requiresProject || selectedProjects.length > 0}
                >
                  <summary>
                    {tr(requiresProject ? "اختر المشروع" : "ربط الطلب بمشروع (اختياري)")}
                    {selectedProjects.length > 0 && <bdi>{selectedProjects.length} / 3</bdi>}
                  </summary>
                  <fieldset>
                    <legend className="visually-hidden">{tr("المشاريع المختارة")}</legend>
                    <p className="status-note">{tr("يمكنك اختيار ثلاثة مشاريع كحد أقصى.")}</p>
                    {projects.map((p) => (
                      <label className="check" key={p.id}>
                        <input
                          type="checkbox"
                          checked={selectedProjects.includes(p.id)}
                          disabled={
                            (requiresProject && !["ready", "customizable"].includes(p.availability)) ||
                            (selectedProjects.length >= 3 && !selectedProjects.includes(p.id))
                          }
                          onChange={(e) =>
                            setSelectedProjects(
                              e.target.checked
                                ? [...selectedProjects, p.id]
                                : selectedProjects.filter((id) => id !== p.id),
                            )
                          }
                        />
                        {tr(p.name)}
                      </label>
                    ))}
                  </fieldset>
                </details>
              )}
              <label className="full">
                <span>{tr("الاسم")} <span className="required-label">{tr("مطلوب")}</span></span>
                <input
                  id="name"
                  name="name"
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="name"
                  defaultValue={values.name || ""}
                />
              </label>
              <label>
                {tr("البريد الإلكتروني")}
                <input
                  aria-describedby="contact-method-help"
                  id="email"
                  name="email"
                  type="email"
                  maxLength={254}
                  autoComplete="email"
                  dir="ltr"
                  defaultValue={values.email || ""}
                />
              </label>
              <label>
                {tr("رقم الهاتف")}
                <input
                  aria-describedby="contact-method-help"
                  id="phone"
                  name="phone"
                  type="tel"
                  maxLength={30}
                  autoComplete="tel"
                  dir="ltr"
                  defaultValue={values.phone || ""}
                />
              </label>
              <p id="contact-method-help" className="field-help full">{tr("أدخل البريد الإلكتروني أو رقم الهاتف؛ لا يلزم إدخال الاثنين.")}</p>
              <label className="full">
                <span>{tr("ملخص الاحتياج")} <span className="required-label">{tr("مطلوب")}</span></span>
                <textarea
                  id="summary"
                  placeholder={tr("ما الذي تريد بناءه أو تحسينه؟")}
                  name="summary"
                  required
                  minLength={5}
                  maxLength={16000 - serviceIntro.length}
                  defaultValue={values.summary || ""}
                />
              </label>
              <details
                className="optional-intake full"
                open={kind === "new_solution" || !!(values.business || values.problem)}
                onInvalidCapture={event => { event.currentTarget.open = true; }}
              >
                <summary>{tr(kind === "new_solution" ? "تفاصيل النشاط والمشكلة" : "النشاط والمشكلة (اختياري)")}</summary>
                <div className="form-grid">
                  <label className="full">
                    <span>{tr("النشاط")} {kind === "new_solution" && <span className="required-label">{tr("مطلوب")}</span>}</span>
                    <input
                      name="business"
                      required={kind === "new_solution"}
                      maxLength={200}
                      defaultValue={values.business || ""}
                    />
                  </label>
                  <label className="full">
                    <span>{tr("المشكلة")} {kind === "new_solution" && <span className="required-label">{tr("مطلوب")}</span>}</span>
                    <textarea
                      name="problem"
                      required={kind === "new_solution"}
                      maxLength={4000}
                      defaultValue={values.problem || ""}
                    />
                  </label>
                </div>
              </details>
              <details className="optional-intake full" open={!!(values.budget || values.timing)}>
                <summary>{tr("الميزانية والموعد (اختياري)")}</summary>
                <div className="form-grid">
              <label>
                {tr("الميزانية (اختياري)")}
                <input
                  name="budget"
                  maxLength={120}
                  defaultValue={values.budget || ""}
                />
              </label>
              <label>
                {tr("الموعد (اختياري)")}
                <input
                  name="timing"
                  maxLength={120}
                  defaultValue={values.timing || ""}
                />
              </label>
                </div>
              </details>
            </div>
            <button type="submit" className="intake-next">
              {tr("مراجعة الطلب")}
              <Icon name="arrow" />
            </button>
          </form>
        )}
      </section>
      <aside className="contact-aside intake-aside">
        <span className="section-symbol"><Icon name="chat" /></span>
        <h2>{tr("خطوة واضحة قبل التواصل")}</h2>
        <ol>
          <li>{tr("صف الاحتياج وحدد وسيلة التواصل.")}</li>
          <li>{tr("راجع ملخصك والبيانات.")}</li>
          <li>{tr("أكد الحفظ واحصل على مرجع.")}</li>
        </ol>
        <p>
          {tr(
            "لا تدخل كلمات مرور أو بيانات عملاء حساسة. لا يتم حفظ الطلب قبل موافقتك.",
          )}
        </p>
      </aside>
    </div>
  );
}
