"use client";
import { useState } from "react";
import { post } from "./api";
import { useTranslation, useLocale } from "./Preferences";
import { enquiryStatusLabels } from "@/server/enquiry-status-labels";
type Result = {
  reference: string;
  kind: string;
  description: string;
  summary: string;
  projects: string[];
  created_at: string;
  history: { current: string; created_at: string }[];
};
const enquiryKinds: Record<string, string> = {
  general: "استفسار عام",
  purchase: "استفسار عن مشروع",
  customization: "تخصيص مشروع",
  new_solution: "حل جديد",
  maintenance: "صيانة",
};
export function TrackEnquiry({ reference = "" }: { reference?: string }) {
  const tr = useTranslation(),
    locale = useLocale();
  const [result, setResult] = useState<Result | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const history = result?.history.filter((entry) => entry.current !== "new") ?? [];
  const dates = new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" });
  return (
    <div className="tracking-layout">
      <section className="form-panel" aria-busy={busy}>
        <h2>{tr("ابحث عن طلبك")}</h2>
        <form
          onChange={() => { setResult(null); setError(""); }}
          onSubmit={async (e) => {
            e.preventDefault();
            if (busy) return;
            const f = new FormData(e.currentTarget);
            setBusy(true);
            setError("");
            setResult(null);
            try {
              setResult(await post("enquiries/track", Object.fromEntries(f)));
            } catch (e) {
              setError((e as Error).message);
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            {tr("مرجع الطلب")}
            <input
              name="reference"
              readOnly={busy}
              defaultValue={reference}
              required
              maxLength={30}
              pattern="[Rr][Ee][Qq]-[A-Fa-f0-9]{16}"
              placeholder="REQ-0123456789ABCDEF"
              dir="ltr"
              autoCapitalize="characters"
              spellCheck={false}
            />
          </label>
          <label>
            {tr("البريد أو الهاتف المستخدم في الطلب")}
            <input
              name="contact"
              readOnly={busy}
              required
              minLength={3}
              maxLength={254}
              dir="ltr"
              autoComplete="off"
              aria-describedby="tracking-help"
            />
          </label>
          <p id="tracking-help" className="field-help">
            {tr("استخدم نفس البريد أو رقم الهاتف الذي أدخلته عند حفظ الطلب.")}
          </p>
          <button type="submit" disabled={busy}>
            {tr(busy ? "جارٍ التحقق…" : "عرض تفاصيل الطلب")}
          </button>
        </form>
        {error && (
          <p className="next-error" role="alert">
            {tr(error)}
          </p>
        )}
        {busy && <p role="status">{tr("نبحث عن طلبك…")}</p>}
        {result && (
          <div className="tracking-result" aria-live="polite">
            <h3>{tr("تفاصيل الطلب")}</h3>
            <dl className="review-details">
              <div>
                <dt>{tr("مرجع الطلب")}</dt>
                <dd><bdi>{result.reference}</bdi></dd>
              </div>
              <div>
                <dt>{tr("نوع الطلب")}</dt>
                <dd>{tr(enquiryKinds[result.kind] ?? "استفسار عام")}</dd>
              </div>
              <div>
                <dt>{tr("تاريخ حفظ الطلب")}</dt>
                <dd><time dateTime={result.created_at}>{dates.format(new Date(result.created_at))}</time></dd>
              </div>
              {result.projects.length > 0 && (
                <div>
                  <dt>{tr("المشاريع المختارة")}</dt>
                  <dd>{new Intl.ListFormat(locale).format(result.projects.map(tr))}</dd>
                </div>
              )}
              {[
                ["وصف الطلب", result.description],
                ["الملخص", result.summary],
              ].map(([label, value]) => value && (
                <div key={label} style={{ gridColumn: "1 / -1", minInlineSize: 0 }}>
                  <dt>{tr(label)}</dt>
                  <dd dir="auto" style={{ overflowWrap: "anywhere" }}>{value}</dd>
                </div>
              ))}
            </dl>
            {history.length > 0 && (
              <>
                <h4>{tr("تحديثات الطلب")}</h4>
                <ol className="tracking-timeline">
                  {history.map((entry, i) => (
                    <li key={i}>
                      <strong>{tr(enquiryStatusLabels[entry.current])}</strong>
                      <time dateTime={entry.created_at}>
                        {dates.format(new Date(entry.created_at))}
                      </time>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </div>
        )}
      </section>
      <aside className="info-panel">
        <h2>{tr("متابعة واضحة وخصوصية محفوظة")}</h2>
        <p>
          {tr(
            "نعرض تفاصيل الطلب الأساسية وتحديثاته بعد التحقق من المرجع ووسيلة التواصل.",
          )}
        </p>
        <p>{tr("المرجع يؤكد الحفظ، وليس قبول عرض أو موعد تسليم.")}</p>
      </aside>
    </div>
  );
}
