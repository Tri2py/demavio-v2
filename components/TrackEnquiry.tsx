"use client";
import { useState } from "react";
import { post } from "./api";
import { useTranslation, useLocale } from "./Preferences";
import { enquiryStatusLabels } from "@/server/enquiry-status-labels";
type Result = {
  reference: string;
  status: string;
  created_at: string;
  history: { current: string; created_at: string }[];
};
export function TrackEnquiry({ reference = "" }: { reference?: string }) {
  const tr = useTranslation(),
    locale = useLocale();
  const [result, setResult] = useState<Result | null>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <div className="tracking-layout">
      <section className="form-panel" aria-busy={busy}>
        <h2>{tr("تحقق من حالة طلبك")}</h2>
        <form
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
            {tr(busy ? "جارٍ التحقق…" : "عرض حالة الطلب")}
          </button>
        </form>
        {error && (
          <p className="next-error" role="alert">
            {tr(error)}
          </p>
        )}
        {busy && <p role="status">{tr("نبحث عن طلبك…")}</p>}
        {result && (
          <div className="tracking-result" role="status">
            <p>
              <bdi>{result.reference}</bdi>
            </p>
            <h3>{tr(enquiryStatusLabels[result.status])}</h3>
            <ol className="tracking-timeline">
              {result.history.map((entry, i) => (
                <li key={i}>
                  <strong>{tr(enquiryStatusLabels[entry.current])}</strong>
                  <time dateTime={entry.created_at}>
                    {new Intl.DateTimeFormat(locale, {
                      dateStyle: "medium",
                      timeStyle: "short",
                    }).format(new Date(entry.created_at))}
                  </time>
                </li>
              ))}
            </ol>
          </div>
        )}
      </section>
      <aside className="info-panel">
        <h2>{tr("متابعة واضحة وخصوصية محفوظة")}</h2>
        <p>
          {tr(
            "نعرض حالة الطلب وسجل انتقالاته فقط. تفاصيل الحل وبيانات التواصل والملاحظات الداخلية لا تظهر هنا.",
          )}
        </p>
        <p>{tr("المرجع يؤكد الحفظ، وليس قبول عرض أو موعد تسليم.")}</p>
      </aside>
    </div>
  );
}
