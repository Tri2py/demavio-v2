"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { post } from "./api";
import { Icon } from "./Icon";
import { useTranslation } from "./Preferences";

type Session = { conversation_id: string; token: string };
type Answer = {
  answer: string;
  link: { href: string; label: string };
};
type Turn = { question: string; reply: Answer };

const examples = [
  "شو الخدمات اللي بتقدموها؟",
  "كيف بجرّب مشروع؟",
  "كيف بتابع طلبي؟",
];

export function Assistant({ provider }: { provider: "gemini" | "zai" | null }) {
  const tr = useTranslation();
  const [session, setSession] = useState<Session | null>(null);
  const [consent, setConsent] = useState(false);
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);

  const thread = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (turns.length || busy) thread.current?.lastElementChild?.scrollIntoView({ block: "nearest" });
  }, [turns.length, busy]);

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
          ...(provider ? { external_ai_consent: consent, external_ai_provider: provider } : {}),
        });
        current = { conversation_id, token };
        setSession(current);
      }
      const reply = await post("assistant/message", { ...current, message });
      setTurns(items => [...items, { question: message, reply }]);
      setQuestion("");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "تعذر إتمام العملية.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="assistant-layout assistant-layout-single">
      <section className="conversation-panel site-guide" aria-labelledby="site-guide-title">
        <h2 id="site-guide-title"><Icon name="chat" duotone /> {tr("كيف نساعدك على الموقع؟")}</h2>
        <div className="assistant-starters-list">
          {examples.map(example => (
            <button key={example} className="assistant-starter-chip" type="button" disabled={busy}
              onClick={() => { setQuestion(tr(example)); field.current?.focus(); }}>
              {tr(example)}
            </button>
          ))}
        </div>
        <div className="site-guide-thread" ref={thread} role="log" aria-labelledby="site-guide-title">
          {turns.map(({ question, reply }, index) => (
            <div className="site-guide-turn" key={index}>
              <p className="site-guide-question" dir="auto">{question}</p>
              <article className="assistant-result site-guide-answer">
                <p>{reply.answer}</p>
                <Link className="text-link" href={reply.link.href}>{reply.link.label}</Link>
              </article>
            </div>
          ))}
          {busy && (
            <div className="site-guide-turn">
              <p className="site-guide-question" dir="auto">{question.trim()}</p>
              <p className="site-guide-pending">{tr("جارٍ الرد…")}</p>
            </div>
          )}
        </div>
        <form className="assistant-composer" onSubmit={event => { event.preventDefault(); void send(); }}>
          <label htmlFor="site-guide-question">{tr("سؤالك عن الموقع أو خدماتنا")}</label>
          <textarea id="site-guide-question" ref={field} dir="auto" value={question} required maxLength={1200} rows={2} placeholder={tr("اكتب سؤالك هنا…")}
            readOnly={busy} onChange={event => setQuestion(event.target.value)} />
          {!session && (
            <label className="check">
              <input type="checkbox" checked={consent} disabled={busy} onChange={event => setConsent(event.target.checked)} />
              <span>{tr(provider
                ? "أوافق على حفظ المحادثة واستخدام مزوّد خارجي لتحديد موضوع سؤالي وفق"
                : "أوافق على حفظ المحادثة لهذا الغرض وفق")}{" "}
                <Link href="/privacy/">{tr("سياسة الخصوصية")}</Link>.</span>
            </label>
          )}
          {error && <p className="next-error" role="alert">{tr(error)}</p>}
          <button type="submit" disabled={busy || !question.trim() || (!session && !consent)}>
            {tr(busy ? "جارٍ الرد…" : "أرسل السؤال")}
          </button>
        </form>
      </section>
    </div>
  );
}
