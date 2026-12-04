"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { post } from "./api";
import { useTranslation } from "./Preferences";

type Session = { conversation_id: string; token: string };
type Answer = {
  answer: string;
  link: { href: string; label: string };
};

const examples = [
  "شو الخدمات اللي بتقدموها؟",
  "كيف بجرّب مشروع؟",
  "كيف بتابع طلبي؟",
];

export function Assistant({ provider }: { provider: "gemini" | "zai" | null }) {
  const tr = useTranslation();
  const [session, setSession] = useState<Session | null>(null);
  const [consent, setConsent] = useState(false);
  const [aiConsent, setAiConsent] = useState(false);
  const [question, setQuestion] = useState("");
  const [answers, setAnswers] = useState<Answer[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const lastAnswer = useRef<HTMLElement>(null);
  useEffect(() => {
    if (answers.length) lastAnswer.current?.focus();
  }, [answers]);

  async function send() {
    const message = question.trim();
    if (busy || !message || (!session && !consent)) return;
    setBusy(true);
    setError("");
    try {
      let current = session;
      if (!current) {
        const { conversation_id, token } = await post("assistant/start", {
          consent: true,
          site_guide: true,
          external_ai_consent: Boolean(provider && aiConsent),
          ...(provider && aiConsent ? { external_ai_provider: provider } : {}),
        });
        current = { conversation_id, token };
        setSession(current);
      }
      const answer = await post("assistant/message", { ...current, message });
      setAnswers(items => [...items, answer]);
      setQuestion("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "تعذر إتمام العملية.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="assistant-layout assistant-layout-single">
      <section className="conversation-panel site-guide" aria-busy={busy}>
        <h2>{tr("كيف نساعدك على الموقع؟")}</h2>
        <div className="assistant-starters-list">
          {examples.map(example => (
            <button key={example} className="assistant-starter-chip" type="button" disabled={busy}
              onClick={() => { setQuestion(tr(example)); field.current?.focus(); }}>
              {tr(example)}
            </button>
          ))}
        </div>
        <form className="assistant-composer" onSubmit={event => { event.preventDefault(); void send(); }}>
          <label htmlFor="site-guide-question">{tr("سؤالك عن الموقع أو خدماتنا")}</label>
          <textarea id="site-guide-question" ref={field} value={question} required maxLength={1200} rows={3}
            onChange={event => setQuestion(event.target.value)} />
          {!session && (
            <>
              <label className="check">
                <input type="checkbox" checked={consent} onChange={event => setConsent(event.target.checked)} />
                <span>{tr("أوافق على حفظ المحادثة لهذا الغرض وفق")}{" "}
                  <Link href="/privacy/">{tr("سياسة الخصوصية")}</Link>.</span>
              </label>
              {provider && (
                <label className="assistant-ai-option">
                  <input type="checkbox" checked={aiConsent} onChange={event => setAiConsent(event.target.checked)} />
                  <span>{tr("اختياري: أوافق على إرسال سؤالي إلى {provider} لتحديد موضوعه. تجنّب كتابة معلومات حساسة.")
                    .replace("{provider}", provider === "zai" ? "Z.ai" : "Google Gemini")}</span>
                </label>
              )}
            </>
          )}
          {error && <p className="next-error" role="alert">{tr(error)}</p>}
          <button type="submit" disabled={busy || !question.trim() || (!session && !consent)}>
            {tr(busy ? "جارٍ الرد…" : "أرسل السؤال")}
          </button>
        </form>
        {answers.length > 0 && (
          <div className="discovery-results" aria-live="polite">
            {answers.map((answer, i) => (
              <article className="assistant-result site-guide-answer" key={i}
                tabIndex={-1} ref={i === answers.length - 1 ? lastAnswer : undefined}>
                <p>{answer.answer}</p>
                <Link className="text-link" href={answer.link.href}>{answer.link.label}</Link>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
