"use client";
import { useEffect, useState } from "react";
import type { Row } from "@/server/db";
import { useTranslation, useLocale } from "./Preferences";
import { post } from "./api";
import { EnglishFields } from "./AdminResources";
import { readTranslations } from "@/server/content";
type Perform = (path: string, data: unknown) => Promise<any>;

export function EnquiryList({
  onOpen,
  labels,
}: {
  onOpen: (id: number) => void;
  labels: Record<string, string>;
}) {
  const locale=useLocale();
  const tr = useTranslation(),
    [params, setParams] = useState({ q: "", status: "", kind: "", sort: "newest", unassigned: "", page: 1 }),
    [data, setData] = useState<Row | null>(null),
    [error, setError] = useState("");
  const query = new URLSearchParams({
    q: params.q,
    status: params.status, kind: params.kind, sort: params.sort, unassigned: params.unassigned,
    page: String(params.page),
  }).toString();
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setData(null);
    fetch(`/api/v1/admin/enquiries/?${query}`, { signal: controller.signal })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw Error(d.error.message);
        setData(d);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, [query]);
  return (
    <div>
      <form
        className="admin-query"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          setParams({
            q: String(f.get("q") || ""),
            status: String(f.get("status") || ""),
            kind: String(f.get("kind") || ""),sort: String(f.get("sort") || "newest"),unassigned: f.get("unassigned") === "on" ? "yes" : "",
            page: 1,
          });
        }}
      >
        <label>
          {tr("البحث في الطلبات")}
          <input
            name="q"
            defaultValue={params.q}
            placeholder={tr("المرجع أو الاسم أو وسيلة التواصل")}
          />
        </label>
        <label>
          {tr("الحالة")}
          <select name="status" defaultValue={params.status}>
            <option value="">{tr("الكل")}</option>
            {Object.entries(labels).map(([key, label]) => (
              <option key={key} value={key}>
                {tr(label)}
              </option>
            ))}
          </select>
        </label>
        <label>{tr("نوع الطلب")}<select name="kind" defaultValue={params.kind}><option value="">{tr("الكل")}</option>{Object.entries({general:"استفسار عام",purchase:"استفسار عن مشروع",customization:"تخصيص مشروع",new_solution:"حل جديد",maintenance:"صيانة"}).map(([key,label])=><option key={key} value={key}>{tr(label)}</option>)}</select></label>
        <label>{tr("ترتيب الطلبات")}<select name="sort" defaultValue={params.sort}><option value="newest">{tr("الأحدث أولًا")}</option><option value="oldest">{tr("الأقدم أولًا")}</option></select></label>
        <label className="check"><input type="checkbox" name="unassigned"/>{tr("غير معيّن لمسؤول")}</label>
        <button type="submit">{tr("بحث")}</button>
        <a
          className="button secondary"
          href={`/api/v1/admin/enquiries/export/?${query}`}
        >
          {tr("تصدير النتائج CSV")}
        </a>
      </form>
      {error && (
        <p role="alert" className="next-error">
          {tr(error)}
        </p>
      )}
      {!data && !error && <p role="status">{tr("جارٍ التحميل…")}</p>}
      {data && (
        <>
          <p role="status">
            {data.count} {tr("طلب ظاهر حسب صلاحياتك")}
          </p>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  {["المرجع", "الاسم", "الحالة", "تاريخ الطلب", "متابعة"].map((x) => (
                    <th key={x}>{tr(x)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.results.map((e: Row) => (
                  <tr key={e.id}>
                    <td>
                      <bdi>{e.reference}</bdi>
                    </td>
                    <td>{e.name}</td>
                    <td><span className={`enquiry-badge status-${e.status}`}>{tr(labels[e.status])}</span></td>
                    <td><time dateTime={e.created_at}>{new Intl.DateTimeFormat(locale,{dateStyle:"medium"}).format(new Date(e.created_at))}</time></td>
                    <td>
                      <button
                        type="button"
                        className="button secondary small"
                        onClick={() => onOpen(e.id)}
                      >
                        {tr("فتح الطلب")}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!data.count && <p>{tr("لا توجد طلبات متاحة.")}</p>}
          <nav aria-label={tr("صفحات الطلبات")} className="pagination">
            <button
              type="button"
              className="button secondary small"
              disabled={data.page <= 1}
              onClick={() => setParams({ ...params, page: data.page - 1 })}
            >
              {tr("السابق")}
            </button>
            <span>
              {data.page} / {data.pages}
            </span>
            <button
              type="button"
              className="button secondary small"
              disabled={data.page >= data.pages}
              onClick={() => setParams({ ...params, page: data.page + 1 })}
            >
              {tr("التالي")}
            </button>
          </nav>
        </>
      )}
    </div>
  );
}
export function ContentEditor({
  page,
  perform,
  busy,
}: {
  page: Row;
  perform: Perform;
  busy: boolean;
}) {
  const locale = useLocale();
  const tr = useTranslation(),
    [translations, setTranslations] = useState(
      readTranslations(page.translations),
    );
  return (
    <details className="info-panel">
      <summary>{tr(page.title)}</summary>
      <form
        className="admin-editor"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void perform("admin/content", {
            slug: page.slug,
            title: f.get("title"),
            body: f.get("body"),
            approved: f.get("approved") === "on",
            translations,
          });
        }}
      >
        <label>
          {tr("العنوان")}
          <input name="title" defaultValue={page.title} required />
        </label>
        <label>
          {tr("المحتوى النصي")}
          <textarea name="body" defaultValue={page.body} required />
        </label>
        <EnglishFields
          fields={[
            ["title", "العنوان"],
            ["body", "المحتوى النصي"],
          ]}
          value={translations}
          onChange={setTranslations}
        />
        <label className="check">
          <input
            type="checkbox"
            name="approved"
            defaultChecked={!!page.approved}
          />
          {tr("معتمد للنشر")}
        </label>
        <button type="submit" disabled={busy}>
          {tr("حفظ الصفحة")}
        </button>
      </form>
    </details>
  );
}
export function TaxonomyEditor({
  term,
  perform,
  busy,
}: {
  term: Row;
  perform: Perform;
  busy: boolean;
}) {
  const tr = useTranslation();
  return (
    <details className="info-panel">
      <summary>
        {tr(term.name)} · <bdi>{term.slug}</bdi>
      </summary>
      <form
        className="admin-editor"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void perform(`admin/taxonomies/${term.id}`, {
            name: f.get("name"),
            translations: { en: { name: String(f.get("name_en") || "") } },
          });
        }}
      >
        <label>
          {tr("الاسم")}
          <input name="name" required defaultValue={term.name} />
        </label>
        <label>
          {tr("الاسم بالإنكليزية")}
          <input
            name="name_en"
            dir="ltr"
            defaultValue={readTranslations(term.translations).en?.name || ""}
          />
        </label>
        <button type="submit" disabled={busy}>
          {tr("حفظ التصنيف")}
        </button>
      </form>
    </details>
  );
}
export function Testimonials({
  perform,
  busy,
}: {
  perform: Perform;
  busy: boolean;
}) {
  const locale = useLocale();
  const tr = useTranslation(),
    [items, setItems] = useState<Row[]>([]),
    [item, setItem] = useState<Row>({
      attribution: "",
      text: "",
      approval_evidence: "",
      approved: false,
    }),
    [error, setError] = useState("");
  useEffect(() => {
    const c = new AbortController();
    fetch("/api/v1/admin/testimonials/", { signal: c.signal })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw Error(d.error.message);
        setItems(d.results);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => c.abort();
  }, []);
  return (
    <section className="info-panel">
      <h2>{tr("شهادات العملاء")}</h2>
      {error && <p role="alert">{tr(error)}</p>}
      <form
        className="admin-editor"
        onSubmit={async (e) => {
          e.preventDefault();
          const { id, ...data } = item;
          if (
            await perform("admin/testimonials" + (id ? `/${id}` : ""), data)
          ) {
            const response = await fetch("/api/v1/admin/testimonials/");
            const d = await response.json();
            if (response.ok) setItems(d.results);
            setItem({
              attribution: "",
              text: "",
              approval_evidence: "",
              approved: false,
            });
          }
        }}
      >
        {[
          ["attribution", "صاحب الشهادة"],
          ["text", "نص الشهادة"],
          ["approval_evidence", "دليل الموافقة على النشر"],
        ].map(([key, label]) => (
          <label key={key}>
            {tr(label)}
            <textarea
              value={item[key]}
              onChange={(e) => setItem({ ...item, [key]: e.target.value })}
              required={key !== "approval_evidence" || item.approved}
            />
          </label>
        ))}
        <label className="check">
          <input
            type="checkbox"
            checked={!!item.approved}
            onChange={(e) => setItem({ ...item, approved: e.target.checked })}
          />
          {tr("معتمد للنشر")}
        </label>
        <button disabled={busy} type="submit">
          {tr("حفظ الشهادة")}
        </button>
      </form>
      {items.map((r) => (
        <div key={r.id}>
          <p>
            {r.attribution} — {r.text}
          </p>
          <button
            type="button"
            className="button secondary small"
            onClick={() => setItem({ ...r, approved: !!r.approved })}
          >
            {tr("تحرير")}
          </button>
        </div>
      ))}
    </section>
  );
}
export function RevisionHistory({
  id,
  perform,
  onRestored,
}: {
  id: number;
  perform: Perform;
  onRestored: () => void;
}) {
  const locale = useLocale();
  const tr = useTranslation(),
    [items, setItems] = useState<Row[]>([]),
    [error, setError] = useState("");
  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/v1/admin/projects/${id}/revisions/`, {
      signal: controller.signal,
    })
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw Error(d.error.message);
        setItems(d.revisions);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => controller.abort();
  }, [id]);
  return (
    <section className="info-panel">
      <h2>{tr("نسخ المشروع السابقة")}</h2>
      <p>
        {tr(
          "تُستعاد النسخة كمسودة للمراجعة قبل النشر. تبقى روابط الديمو الحالية محفوظة.",
        )}
      </p>
      {error && <p role="alert">{tr(error)}</p>}
      {!items.length && <p>{tr("لا توجد نسخ محفوظة بعد.")}</p>}
      {items.map((r) => (
        <details key={r.id}>
          <summary>
            <time>{new Date(r.created_at).toLocaleString()}</time> · {r.actor}
          </summary>
          <button
            className="button secondary"
            type="button"
            onClick={async () => {
              if (
                await perform(`admin/projects/${id}/restore`, {
                  revision_id: r.id,
                })
              )
                onRestored();
            }}
          >
            {tr("استعادة هذه النسخة كمسودة")}
          </button>
        </details>
      ))}
    </section>
  );
}
export function TeamMember({
  member,
  currentId,
  perform,
  busy,
}: {
  member: Row;
  currentId: number;
  perform: Perform;
  busy: boolean;
}) {
  const tr = useTranslation();
  return (
    <tr>
      <td>
        <bdi>{member.email || member.username}</bdi>
      </td>
      <td>
        <form
          className="team-member-form"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void perform(`admin/users/${member.id}`, {
              role: f.get("role"),
              active: f.get("active") === "on",
            });
          }}
        >
          <select
            aria-label={tr("الصلاحية")}
            name="role"
            defaultValue={member.role}
            disabled={member.id === currentId}
          >
            {[
              ["administrator", "مدير المنصة"],
              ["editor", "محرر المحتوى"],
              ["handler", "مسؤول الطلبات"],
            ].map(([key, label]) => (
              <option key={key} value={key}>
                {tr(label)}
              </option>
            ))}
          </select>
          <label className="check">
            <input
              name="active"
              type="checkbox"
              defaultChecked={!!member.is_active}
              disabled={member.id === currentId}
            />
            {tr("حساب فعّال")}
          </label>
          <button
            type="submit"
            className="button secondary small"
            disabled={busy || member.id === currentId}
          >
            {tr("حفظ الصلاحيات")}
          </button>
        </form>
      </td>
      <td>
        <button
          type="button"
          className="button secondary"
          disabled={busy}
          onClick={() =>
            perform("admin/sessions/revoke", { user_id: member.id })
          }
        >
          {tr("إنهاء جلسات الدخول")}
        </button>
      </td>
    </tr>
  );
}
export function OperationsPanel({
  site,
  perform,
  busy,
}: {
  site: Row;
  perform: Perform;
  busy: boolean;
}) {
  const locale = useLocale();
  const tr = useTranslation(),
    [data, setData] = useState<Row | null>(null),
    [evaluations, setEvaluations] = useState<Row | null>(null),
    [telegramNotice, setTelegramNotice] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    const c = new AbortController();
    Promise.all([
      fetch("/api/v1/admin/operations/", { signal: c.signal }),
      fetch("/api/v1/admin/assistant/evaluations/", { signal: c.signal }),
    ])
      .then(async (responses) => {
        const values = await Promise.all(responses.map((r) => r.json()));
        if (responses.some((r) => !r.ok))
          throw Error(values.find((v) => v.error)?.error.message);
        setData(values[0]);
        setEvaluations(values[1]);
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(e.message);
      });
    return () => c.abort();
  }, []);
  return (
    <div className="operations-panel">
      <h2>{tr("الإحصاءات والتشغيل")}</h2>
      {error && (
        <p role="alert" className="next-error">
          {tr(error)}
        </p>
      )}
      {data && (
        <>
          <div className="operation-metrics">
            {[
              ["projects", "المشاريع المنشورة"],
              ["enquiries", "طلبات جديدة"],
              ["demos", "تجارب تحتاج متابعة"],
              ["messages", "رسائل المساعد خلال 30 يومًا"],
            ].map(([key, label]) => (
              <div className="info-panel" key={key}>
                <strong>{data.counts[key]}</strong>
                <span>{tr(label)}</span>
              </div>
            ))}
          </div>
          <section className="info-panel">
            <h3>{tr("حالة الخدمات")}</h3>
            <ul>
              {[
                ["email", "البريد الإلكتروني"],
                ["whatsapp", "واتساب"],
                ["demo_hosts", "نطاقات الديمو"],
                ["privacy_approved", "اعتماد سياسة الحفظ"],
              ].map(([key, label]) => (
                <li key={key}>
                  {tr(label)}:{" "}
                  {tr(data.services[key] ? "مضبوط" : "يحتاج إعدادًا")}
                </li>
              ))}
            </ul>
            <p>
              {tr(
                ["gemini_assisted", "zai_assisted"].includes(data.services.assistant)
                  ? "المساعد الذكي متصل ويعمل بعد موافقة الزائر، مع بحث محلي بديل وحدود استخدام يومية."
                  : "المساعد يعمل حاليًا بالبحث المنظم. الربط الخارجي يؤجل حتى اختيار المزوّد وإعداد مفاتيحه في الخادم.",
              )}
            </p>
          </section>
          {data.telegram && (
            <section className="info-panel">
              <h3>{tr("إشعارات تيليجرام")} (<bdi>{data.telegram.botUsername}</bdi>)</h3>
              <ul>
                <li>
                  {tr("اتصال البوت")}:{" "}
                  {tr(data.telegram.configured ? "مضبوط" : "يحتاج إعدادًا")}
                </li>
                <li>
                  {tr("حالة الإشعارات")}:{" "}
                  {tr(data.telegram.enabled ? "مفعّلة" : "معطّلة")}
                </li>
                <li>
                  {tr("معرّف المجموعة")}:{" "}
                  <bdi>{data.telegram.maskedChatId || tr("غير مضبوط")}</bdi>
                </li>
                <li>
                  {tr("آخر إشعار ناجح")}:{" "}
                  {data.telegram.lastSuccessAt
                    ? new Intl.DateTimeFormat(locale, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(data.telegram.lastSuccessAt))
                    : tr("لا يوجد بعد")}
                </li>
                <li>
                  {tr("آخر فشل")}:{" "}
                  {data.telegram.lastFailureAt
                    ? `${new Intl.DateTimeFormat(locale, {
                        dateStyle: "medium",
                        timeStyle: "short",
                      }).format(new Date(data.telegram.lastFailureAt))} (${data.telegram.lastFailureMessage || ""})`
                    : tr("لا يوجد")}
                </li>
              </ul>
              {telegramNotice && (
                <p role="status" className="status-note">
                  {tr(telegramNotice)}
                </p>
              )}
              <button
                type="button"
                className="button secondary small"
                disabled={busy}
                onClick={async () => {
                  setTelegramNotice("");
                  try {
                    const res = await fetch("/api/telegram/test/", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                    });
                    const body = await res.json();
                    if (body.telegram) {
                      setData((prev: Row | null) =>
                        prev ? { ...prev, telegram: body.telegram } : prev,
                      );
                    }
                    setTelegramNotice(
                      body.result?.ok
                        ? "تم إرسال إشعار التجربة إلى مجموعة تيليجرام بنجاح."
                        : body.result?.errorMessage ||
                            body.error?.message ||
                            "تعذر إرسال إشعار التجربة.",
                    );
                  } catch (e) {
                    setTelegramNotice((e as Error).message);
                  }
                }}
              >
                {tr("إرسال إشعار تجريبي")}
              </button>
            </section>
          )}
          <section className="info-panel">
            <h3>{tr("أحداث آخر 30 يومًا")}</h3>
            <ul>
              {data.events.map((r: Row) => (
                <li key={r.kind}>
                  <bdi>{tr(r.kind)}</bdi>: {r.count}
                </li>
              ))}
            </ul>
            <p className="status-note">
              {tr("الأرقام أحداث مسجلة وليست زوارًا فريدين أو مبيعات.")}
            </p>
          </section>
        </>
      )}
      <form
        className="form-panel admin-editor"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void perform("admin/assistant/settings", {
            assistant_daily_limit: Number(f.get("assistant_daily_limit")),
            assistant_conversation_limit: Number(
              f.get("assistant_conversation_limit"),
            ),
            conversation_days: Number(f.get("conversation_days")),
            closed_enquiry_days: Number(f.get("closed_enquiry_days")),
            privacy_approved: f.get("privacy_approved") === "on",
          });
        }}
      >
        <h3>{tr("حدود المساعد وسياسة الاحتفاظ")}</h3>
        {[
          ["assistant_daily_limit", "الحد اليومي للرسائل", 100000],
          ["assistant_conversation_limit", "الحد لكل محادثة", 200],
          ["conversation_days", "أيام الاحتفاظ بالمحادثات", 365],
          ["closed_enquiry_days", "أيام الاحتفاظ بعد إغلاق الطلب", 3650],
        ].map(([key, label, max]) => (
          <label key={key}>
            {tr(String(label))}
            <input
              type="number"
              min="1"
              max={Number(max)}
              name={String(key)}
              defaultValue={site[key]}
              required
            />
          </label>
        ))}
        <label className="check">
          <input
            type="checkbox"
            name="privacy_approved"
            defaultChecked={!!site.privacy_approved}
          />
          {tr("أعتمد مدد الاحتفاظ والحذف التلقائي وفق سياسة الخصوصية المنشورة")}
        </label>
        <p className="status-note">
          {tr(
            "لا يحذف عامل الصيانة بيانات الطلبات والمحادثات ما لم تعتمد السياسة.",
          )}
        </p>
        <button disabled={busy} type="submit">
          {tr("حفظ الإعدادات")}
        </button>
      </form>
      <section className="info-panel">
        <h3>{tr("معرفة المساعد")}</h3>
        <p>
          {tr(
            "الترشيح يقرأ المشاريع المنشورة مباشرة. إعادة الفهرسة تحفظ نسخة المعرفة الحالية للمراجعة.",
          )}
        </p>
        <button
          className="button secondary"
          type="button"
          disabled={busy}
          onClick={() => perform("admin/assistant/reindex", {})}
        >
          {tr("إعادة فهرسة المعرفة")}
        </button>
      </section>
      <form
        className="form-panel admin-editor"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget,
            f = new FormData(form);
          if (
            await perform("admin/assistant/evaluations", {
              name: f.get("name"),
              message: f.get("message"),
              expected: f.get("expected"),
              approved: f.get("approved") === "on",
              fixture: f.get("fixture") === "on",
            })
          )
            form.reset();
        }}
      >
        <h3>{tr("إضافة حالة تقييم للمساعد")}</h3>
        <label>
          {tr("الاسم")}
          <input name="name" required />
        </label>
        <label>
          {tr("رسالة الاختبار")}
          <textarea name="message" required />
        </label>
        <label>
          {tr("النتيجة المتوقعة")}
          <select name="expected">
            {[
              ["match", "مطابقة"],
              ["customization", "تخصيص"],
              ["new_solution", "حل جديد"],
              ["advice", "نصيحة"],
              ["clarification", "طلب توضيح"],
            ].map(([v, l]) => (
              <option key={v} value={v}>
                {tr(l)}
              </option>
            ))}
          </select>
        </label>
        <label className="check">
          <input type="checkbox" name="approved" />
          {tr("حالة معتمدة")}
        </label>
        <label className="check">
          <input type="checkbox" name="fixture" />
          {tr("مثال تطوير فقط")}
        </label>
        <button type="submit" disabled={busy}>
          {tr("حفظ حالة التقييم")}
        </button>
      </form>
      <section className="info-panel">
        <h3>{tr("نتائج التقييم")}</h3>
        <button
          className="button secondary"
          type="button"
          disabled={busy}
          onClick={async () => {
            const r = await perform("admin/assistant/evaluate", {});
            if (r)
              setEvaluations({
                ...evaluations,
                runs: [r, ...(evaluations?.runs || [])],
              });
          }}
        >
          {tr("تشغيل الحالات المعتمدة")}
        </button>
        {evaluations?.runs.map((r: Row, i: number) => (
          <p key={r.id || `latest-${i}`}>
            {r.passed} / {r.total} —{" "}
            {r.created_at
              ? new Date(r.created_at).toLocaleString()
              : tr("الآن")}
          </p>
        ))}
        <p>
          {tr(
            "اختبارات اصطناعية للبحث المنظم؛ لا تثبت جودة نموذج ذكاء اصطناعي خارجي.",
          )}
        </p>
      </section>
    </div>
  );
}
