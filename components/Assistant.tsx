"use client";
import { useTranslation } from "@/components/Preferences";

import { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { post } from "./api";
import { Icon } from "./Icon";
import { SolutionPlan } from "./SolutionPlan";
import type { Row } from "@/server/db";
import { requestKind } from "@/server/discovery";
const STARTER_PROMPTS = [
  {
    icon: "store",
    label: "مبيعات وديون محل",
    prompt: "عندي محل وبسجل المبيعات والديون على دفتر، وأحتاج نظام كاشير وفواتير ومخزون واضح ويعمل حتى عند انقطاع الإنترنت.",
  },
  {
    icon: "calendar",
    label: "حجوزات ومواعيد عيادة",
    prompt: "أدير عيادة ونعاني من تضارب مواعيد المراجعين، وأحتاج تقويم يومي واضح مع ملف لكل مراجع ومتابعة الزيارات.",
  },
  {
    icon: "tool",
    label: "مكتب صيانة وطلبات",
    prompt: "أدير ورشة صيانة وأحتاج نظامًا لاستلام الأجهزة، طباعة تذكرة متابعة للعميل، وتسجيل قطع الغيار وتنبيه الجهوزية.",
  },
] as const;

export function Assistant({ externalAI = null }: { externalAI?: "gemini" | "zai" | null }) {
  const tr = useTranslation();
  const router = useRouter(),
    [session, setSession] = useState<{
      conversation_id: string;
      token: string;
    } | null>(null),
    [consent, setConsent] = useState(false),
    [aiConsent, setAIConsent] = useState(false),
    [message, setMessage] = useState(""),
    [output, setOutput] = useState<Row | null>(null),
    [summary, setSummary] = useState(""),
    [selected, setSelected] = useState<number[]>([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [goal, setGoal] = useState("find"), [slow,setSlow]=useState(false);
  const messageField=useRef<HTMLTextAreaElement>(null);
  const resultHeading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{if(!busy){setSlow(false);return;}const timer=setTimeout(()=>setSlow(true),10000);return()=>clearTimeout(timer);},[busy]);
  useEffect(()=>{if(output) resultHeading.current?.focus();},[output]);
  function revise(instruction:string){setMessage(tr(instruction));messageField.current?.focus();}

  async function send(requirements?: Row, instruction?: string) {
    if (busy) return;
    if (!session && !consent) {
      setError("يرجى الموافقة على حفظ المحادثة قبل المتابعة.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const s =
        session || (await post("assistant/start", {
          consent: true,
          goal,
          external_ai_consent: Boolean(externalAI && aiConsent),
          ...(externalAI && aiConsent ? { external_ai_provider: externalAI } : {}),
        }));
      setSession({ conversation_id: s.conversation_id, token: s.token });
      const result = await post("assistant/message", {
        conversation_id: s.conversation_id,
        token: s.token,
        message: requirements ? "" : (instruction || message),
        ...(requirements ? { requirements } : {}),
      });
      setOutput(result);
      setSummary(result.summary);
      setSelected(current => current.filter(id => result.recommendations.some((p: Row) => p.project_id === id)));
      setMessage("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function handoff(implementation = false) {
    if (!session) return;
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const r = await post("assistant/handoff", {
        ...session,
        summary,
        project_ids: selected,
        solution_requested: implementation,
        kind: requestKind(
          (output?.recommendations || []).filter((p: Row) => selected.includes(p.project_id))
            .map((p: Row) => ({ availability: p.availability_code, kind: p.kind })),
          output?.outcome,
        ),
      });
      router.push(r.url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className={output ? "assistant-layout" : "assistant-layout assistant-layout-single"}>
      <section className="conversation-panel" aria-busy={busy}>
        <div className="conversation-panel-head">
          <span className="conversation-head-icon" aria-hidden="true">
            <Icon name="chat" />
          </span>
          <div>
            <h2>{tr("صف كيف تعمل الآن")}</h2>
            <p className="field-help">{tr("كلما كان الوصف أوضح، كان المقترح أدق وأقرب لتشغيلك اليومي.")}</p>
          </div>
        </div>
        {!session && (
          <fieldset className="discovery-goals">
            <legend>{tr("كيف نساعدك؟")}</legend>
            <label className="check">
              <input
                type="radio"
                name="goal"
                value="find"
                checked={goal === "find"}
                onChange={() => setGoal("find")}
              />
              <span className="goal-card-content">
                <span className="goal-card-title">
                  <Icon name="grid" />
                  <strong>{tr("ابحث عن مشروع مناسب")}</strong>
                </span>
                <small>{tr("نراجع المشاريع المنشورة ومميزاتها مع احتياجك.")}</small>
              </span>
            </label>
            <label className="check">
              <input
                type="radio"
                name="goal"
                value="solve"
                checked={goal === "solve"}
                onChange={() => setGoal("solve")}
              />
              <span className="goal-card-content">
                <span className="goal-card-title">
                  <Icon name="spark" />
                  <strong>{tr("ساعدني في حل مشكلة")}</strong>
                </span>
                <small>{tr("نقترح حلًا وخطوات لتنفيذه، ثم تراجعه مع فريقنا.")}</small>
              </span>
            </label>
          </fieldset>
        )}
        {!session && (
          <div className="assistant-starters">
            <span className="assistant-starters-label">{tr("أمثلة سريعة لتعبئة الوصف:")}</span>
            <div className="assistant-starters-list">
              {STARTER_PROMPTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  className="assistant-starter-chip"
                  disabled={busy}
                  onClick={() => {
                    setMessage(tr(item.prompt));
                    messageField.current?.focus();
                  }}
                >
                  <Icon name={item.icon} />
                  <span>{tr(item.label)}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {busy && <p className="inline-wait" role="status"><span className="wait-spinner" aria-hidden="true" />{tr(slow ? "ما زلنا ننتظر الرد. قد يستغرق إعداد الحل قليلًا…" : "جارٍ معالجة طلبك…")}</p>}
        {error && (
          <p className="next-error" role="alert">
            {tr(error)}
          </p>
        )}
        <form className="assistant-composer"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <label htmlFor="assistant-message">
            {tr("احتياجك أو تصحيح المعلومات")}
          </label>
          <p id="assistant-writing-hint" className="field-help">{tr("اذكر المشكلة، وكيف تنجز العمل الآن، وما الذي تريد تحسينه.")}</p>
          <textarea
            id="assistant-message"
            ref={messageField}
            required
            aria-describedby="assistant-writing-hint"
            maxLength={4000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder={tr("عندي محل وبسجل المبيعات والديون على دفتر…")}
          />
        {!session && (
          <label className="check">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>{tr("أوافق على حفظ المحادثة لهذا الغرض وفق")}{" "}
            <Link href="/privacy/">{tr("سياسة الخصوصية")}</Link>.</span>
          </label>
        )}
        {!session && externalAI && (
          <label className="assistant-ai-option">
            <input type="checkbox" checked={aiConsent} onChange={e => setAIConsent(e.target.checked)} />
            <span>
              <strong>{tr("إعداد خطة بالذكاء الاصطناعي")}</strong>
              <small>{tr("بموافقتك، نعالج وصف المشكلة وملخصها والمقترح السابق عبر {provider}. تجنّب كتابة معلومات حساسة. قد يستغرق الرد نحو نصف دقيقة.")
                .replace("{provider}", externalAI === "zai" ? "Z.ai" : "Google Gemini")}</small>
            </span>
          </label>
        )}
          <button type="submit" disabled={busy}>
            {busy ? tr("جارٍ إعداد الحل…") : output ? tr("حدّث الحل") : aiConsent || goal === "solve" ? tr("صمّم حلك الآن") : tr("ابحث عن مشروع مناسب")}
            <Icon name="search" />
          </button>
        </form>
        {output && (
          <div className="discovery-results">
            <p role="status" className="visually-hidden">{tr("تم تحديث الحل والملخص.")}</p>
            <p className="status-note">{tr(output.solution_source === "local"
              ? "أعددنا خطة أولية من وصفك لتراجعها مع فريقنا."
              : output.provider_status === "ready"
              ? "أُعدّ المقترح بمساعدة الذكاء الاصطناعي. المشاريع المعروضة مأخوذة من كتالوج المشاريع المنشورة."
              : ["unavailable", "quota_exceeded"].includes(output.provider_status)
                ? "تعذّر إعداد مقترح بالذكاء الاصطناعي الآن. يمكنك مراجعة نتائج البحث وتعديل الملخص."
                : "نستخدم البحث المحلي؛ يمكنك تصحيح الملخص والحقول.")}</p>
            <h3 className="result-heading" ref={resultHeading} tabIndex={-1}>{tr("الخطوة المناسبة لاحتياجك")}</h3>
            {output.solution && (
              <>
              <SolutionPlan solution={output.solution} busy={busy} onProceed={() => handoff(true)} />
              <div className="solution-revisions" role="group" aria-label={tr("تعديل الحل")}><p>{tr("هل تريد تعديل المقترح؟")}</p>{[["بسّط الحل","بسّط الحل الحالي وقلل المميزات إلى الأساسيات مع الحفاظ على القيود المذكورة."],["وضّح خطوات التنفيذ","وضّح خطوات تنفيذ الحل الحالي وما نحتاجه للبدء دون افتراض سعر أو موعد."]].map(([label,instruction])=><button type="button" className="button secondary small" key={label} disabled={busy} onClick={()=>revise(instruction)}>{tr(label)}</button>)}</div>
              </>
            )}
            {!output.solution && externalAI && aiConsent && (
              <button type="button" className="button secondary" disabled={busy}
                onClick={() => send(undefined, tr("اقترح حلًا عمليًا للمشكلة وفق الملخص الحالي، مع طريقة العمل وخطوات التنفيذ."))}>
                {tr("أعد إعداد الحل من الملخص")}
              </button>
            )}
            <details open={!output.solution}>
              <summary>{tr("توضيح تفاصيل الاحتياج")}</summary>
            {output.questions.map((q: string, i: number) => (
              <div className="assistant-result" key={q}>
                <p>{tr(q)}</p>
                <QuestionAnswer
                  key={`${output.question_fields[i]}-${JSON.stringify(output.requirements)}`}
                  field={output.question_fields[i]}
                  disabled={busy}
                  onAnswer={(value) =>
                    send({
                      ...output.requirements,
                      [output.question_fields[i]]: value,
                    })
                  }
                />
                {!["business", "problem"].includes(
                  output.question_fields[i],
                ) && (
                  <button
                    type="button"
                    className="button secondary small"
                    disabled={busy}
                    onClick={() =>
                      send({
                        ...output.requirements,
                        skipped_fields: [
                          ...output.requirements.skipped_fields,
                          output.question_fields[i],
                        ],
                      })
                    }
                  >
                    {tr("تخطي السؤال")}
                  </button>
                )}
              </div>
            ))}
            </details>
            {output.recommendations.map((r: Row) => (
              <article className="assistant-result" key={r.project_id}>
                <h3>
                  <Link href={r.url}>{tr(r.name)}</Link>
                </h3>
                <p>{tr(r.reason)}</p>
                {r.matched_features?.length > 0 && (
                  <p>{tr("المميزات المطابقة لاحتياجك")}: {r.matched_features.map((f: string) => tr(f)).join("، ")}</p>
                )}
                {["showcase", "development"].includes(r.availability_code) && (
                  <p className="status-note">{tr("هذا مرجع لحل مشابه يحتاج مراجعة الفريق، وليس عرضًا جاهزًا للشراء.")}</p>
                )}
                {r.fixture && (
                  <p className="fixture-label">
                    {tr("مثال تطوير، وليس عرضًا تجاريًا")}
                  </p>
                )}
                <h4>{tr("الموجود فعلًا")}</h4>
                <ul>
                  {r.implemented_features.map((f: string) => (
                    <li key={f}>{tr(f)}</li>
                  ))}
                </ul>
                {r.proposed_work.length > 0 && (
                  <>
                    <h4>{tr("يحتاج تطويرًا أو مراجعة")}</h4>
                    <ul>
                      {r.proposed_work.map((f: string) => (
                        <li key={f}>{tr(f)}</li>
                      ))}
                    </ul>
                  </>
                )}
                <p>{tr(r.limitations)}</p>
                {r.review_notes?.length > 0 && (
                  <ul>{r.review_notes.map((note: string) => <li key={note}>{tr(note)}</li>)}</ul>
                )}
                {r.demo_url && (
                  <Link href={r.demo_url}>{tr(r.demo_kind === "video" ? "شاهد الفيديو التوضيحي" : r.demo_kind === "representation" ? "عن التمثيل التجريبي" : "عن التجربة")}</Link>
                )}
                <label>
                  <input
                    type="checkbox"
                    checked={selected.includes(r.project_id)}
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? [...selected, r.project_id]
                          : selected.filter((id) => id !== r.project_id),
                      )
                    }
                  />
                  {tr("أضف هذا المشروع إلى طلب التواصل")}
                </label>
              </article>
            ))}
            {output.proposal && !output.solution && (
              <article className="assistant-result">
                <h3>{tr("حل جديد مقترح")}</h3>
                <p>{tr(output.proposal.description)}</p>
                <ul>
                  {output.proposal.proposed_features.map((f: string) => (
                    <li key={f}>{tr(f)}</li>
                  ))}
                </ul>
                <p>{tr(output.proposal.disclaimer)}</p>
                <h4>{tr("أسئلة تحتاج حسمًا")}</h4>
                <ul>
                  {output.proposal.open_questions.map((q: string) => (
                    <li key={q}>{tr(q)}</li>
                  ))}
                </ul>
              </article>
            )}
            {output.recommendations.length > 1 && (
              <p className="status-note">{tr("قارن المميزات المطابقة والفجوات في الخيارات؛ أي تطوير إضافي يحتاج مراجعة الفريق.")}</p>
            )}
            {output.advice.map((a: string) => (
              <p key={a}>{tr(a)}</p>
            ))}
          </div>
        )}
      </section>
      {output && (
        <aside className="requirements-panel discovery-summary" aria-label={tr("ملخص احتياجك")}>
        <p className="fallback-links">
          <Link href="/projects/">{tr("استكشف المشاريع")}</Link> ·{" "}
          <Link href="/contact/">{tr("تواصل مع الفريق")}</Link>
        </p>
        <span className="section-symbol"><Icon name="document" /></span>
        <h2>{tr(output?.solution ? "الحل وملخص التنفيذ" : "ملخص احتياجك")}</h2>
        {output ? (
          <>
            {output.solution && <div className="brief-overview">
              <span className="brief-tag">{tr(output.solution.approach === "process" ? "تنظيم طريقة العمل" : "حل برمجي مقترح")}</span>
              <h3>{output.solution.title}</h3>
              <dl className="brief-facts">
                {output.requirements.business && <div><dt>{tr("النشاط")}</dt><dd>{output.requirements.business}</dd></div>}
                {output.requirements.offline !== null && <div><dt>{tr("دون اتصال")}</dt><dd>{tr(output.requirements.offline ? "ضروري" : "غير ضروري")}</dd></div>}
                {output.requirements.users && <div><dt>{tr("المستخدمون")}</dt><dd>{output.requirements.users}</dd></div>}
              </dl>
            </div>}
            <details className="brief-editor" open={!output.solution} key={output.solution ? "solution" : "needs"}>
              <summary>{tr("راجع الملخص وعدّله")}</summary>
            <label htmlFor="handoff-summary">{tr("راجع الملخص وعدّله")}</label>
            <textarea
              id="handoff-summary"
              maxLength={16000}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              rows={12}
            />
            </details>
            <button
              type="button"
              onClick={() => handoff(!!output.solution)}
              disabled={busy || summary.trim().length < 5}
            >
              {tr(output.solution ? "أرسل الحل لفريق التنفيذ" : "مراجعة طلب التواصل")}
              <Icon name="arrow" />
            </button>
            <p className="status-note">
              {tr(
                "هذه الخطوة لا تحفظ طلبًا. تراجع بيانات الاتصال وتؤكد الحفظ في الصفحة التالية.",
              )}
            </p>
            <details>
              <summary>{tr("تصحيح الحقول المنظمة")}</summary>
              <form
                key={JSON.stringify(output.requirements)}
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  void send({
                    ...output.requirements,
                    business: String(f.get("business") || "") || null,
                    problem: String(f.get("problem") || "") || null,
                    offline:
                      f.get("offline") === ""
                        ? null
                        : f.get("offline") === "yes",
                    users: String(f.get("users") || "") || null,
                  });
                }}
              >
                <label>
                  {tr("النشاط")}
                  <input
                    name="business"
                    defaultValue={output.requirements.business || ""}
                  />
                </label>
                <label>
                  {tr("المشكلة")}
                  <textarea
                    name="problem"
                    defaultValue={output.requirements.problem || ""}
                  />
                </label>
                <label>
                  {tr("دون اتصال")}
                  <select
                    name="offline"
                    defaultValue={
                      output.requirements.offline === null
                        ? ""
                        : output.requirements.offline
                          ? "yes"
                          : "no"
                    }
                  >
                    <option value="">{tr("غير معروف")}</option>
                    <option value="yes">{tr("ضروري")}</option>
                    <option value="no">{tr("غير ضروري")}</option>
                  </select>
                </label>
                <label>
                  {tr("المستخدمون")}
                  <input
                    name="users"
                    defaultValue={output.requirements.users || ""}
                  />
                </label>
                <button type="submit" disabled={busy}>
                  {tr("تحديث الخيارات")}
                </button>
              </form>
            </details>
          </>
        ) : (
          <div className="brief-empty">
            <p>{tr("يظهر الملخص بعد وصف احتياجك. المعلومات غير المعروفة تبقى كذلك.")}</p>
            <ol><li>{tr("صف المشكلة")}</li><li>{tr("راجع الحل المقترح")}</li><li>{tr("أرسله لفريق التنفيذ")}</li></ol>
          </div>
        )}
        </aside>
      )}
    </div>
  );
}
function QuestionAnswer({
  field,
  disabled,
  onAnswer,
}: {
  field: string;
  disabled: boolean;
  onAnswer: (value: any) => void;
}) {
  const tr = useTranslation(),
    [answer, setAnswer] = useState("");
  return (
    <form
      className="question-answer"
      onSubmit={(e) => {
        e.preventDefault();
        onAnswer(
          field === "offline"
            ? answer === "yes"
            : field === "platforms"
              ? [answer]
              : answer,
        );
        setAnswer("");
      }}
    >
      <label>
        {tr("إجابتك")}
        {["offline", "platforms"].includes(field) ? (
          <select
            value={answer}
            required
            onChange={(e) => setAnswer(e.target.value)}
          >
            <option value="">{tr("اختر")}</option>
            {(field === "offline"
              ? [
                  ["yes", "ضروري"],
                  ["no", "غير ضروري"],
                ]
              : [
                  ["mobile-web", "متصفح الهاتف"],
                  ["web", "متصفح الكمبيوتر"],
                  ["android", "Android"],
                ]
            ).map(([key, label]) => (
              <option key={key} value={key}>
                {tr(label)}
              </option>
            ))}
          </select>
        ) : (
          <input
            value={answer}
            maxLength={field === "problem" ? 4000 : 120}
            required
            onChange={(e) => setAnswer(e.target.value)}
          />
        )}
      </label>
      <button
        type="submit"
        className="button secondary small"
        disabled={disabled}
      >
        {tr("حفظ الإجابة")}
      </button>
    </form>
  );
}
