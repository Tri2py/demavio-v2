"use client";
import {
  EnquiryList,
  ContentEditor,
  RevisionHistory,
  TeamMember,
  OperationsPanel,
  TaxonomyEditor,
  Testimonials,
} from "./AdminOperations";
import { useTranslation } from "@/components/Preferences";

import { useState, useRef } from "react";
import { enquiryTransitions } from "@/server/enquiry-status-labels";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { post } from "./api";
import type { Row } from "@/server/db";
import {
  ProjectResources,
  initialResources,
  EnglishFields,
} from "./AdminResources";
export function Login() {
  const tr = useTranslation();
  const router = useRouter(),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [showPassword, setShowPassword] = useState(false);
  return (
    <form
      className="form-panel admin-editor auth-form"
      aria-busy={busy}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        setError("");
        try {
          await post("auth/login", {
            email: f.get("email"),
            password: f.get("password"),
          });
          router.replace("/admin/");
          router.refresh();
        } catch (e) {
          setError((e as Error).message);
        } finally {
          setBusy(false);
        }
      }}
    >
      <label>
        {tr("البريد الإلكتروني")}
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          dir="ltr"
        />
      </label>
      <label>
        {tr("كلمة المرور")}
        <input
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          required
          dir="ltr"
        />
      </label>
      <label className="check"><input type="checkbox" checked={showPassword} onChange={e => setShowPassword(e.target.checked)} />{tr("إظهار كلمة المرور")}</label>
      {error && (
        <p className="next-error" role="alert">
          {tr(error)}
        </p>
      )}
      <button type="submit" disabled={busy}>
        {busy ? tr("جارٍ الدخول…") : tr("تسجيل الدخول")}
      </button>
      {<Link href="/admin/forgot-password/">{tr("نسيت كلمة المرور؟")}</Link>}
    </form>
  );
}
const statusLabels: Record<string, string> = {
  new: "جديد",
  review: "قيد المراجعة",
  contacted: "تم التواصل",
  awaiting: "بانتظار العميل",
  offered: "عرض مقدم",
  agreed: "متفق عليه",
  progress: "قيد التنفيذ",
  completed: "مكتمل",
  closed: "مغلق",
};
const fields = [
  "name",
  "slug",
  "description",
  "problem",
  "audience",
  "story",
  "limitations",
  "operating_requirements",
  "roles",
  "publication",
  "availability",
  "offline_capable",
  "fixture",
  "business_area_id",
  "project_type_id",
  "featured_order",
  "offer_rights",
  "offer_installation",
  "offer_hosting",
  "offer_support",
  "offer_updates",
  "price_kind",
  "price",
  "currency",
  "price_notes",
];
export function AdminDashboard({
  user,
  projects,
  pages,
  terms,
  site,
  team,
  canCreateStaff,
}: {
  user: Row;
  projects: Row[];
  pages: Row[];
  terms: Row[];
  site: Row | null;
  team: Row[];
  canCreateStaff: boolean;
}) {
  const tr = useTranslation();
  const router = useRouter(),
    [tab, setTab] = useState(user.role === "editor" ? "projects" : "enquiries"),
    [selected, setSelected] = useState<Row | null>(null),
    [project, setProject] = useState<Row | null>(null),
    [notice, setNotice] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [historyId, setHistoryId] = useState<number | null>(null);
  async function perform(path: string, data: unknown) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const r = await post(path, data);
      setNotice(
        path === "admin/users"
          ? `${tr("تم حفظ الحساب")} ${r.user.email}. ${tr("يمكن لصاحبه تسجيل الدخول الآن بالبريد وكلمة المرور المحددين.")}`
          : tr("تم الحفظ"),
      );
      router.refresh();
      return r;
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const detailRequest = useRef(0);
  async function openEnquiry(id: number) {
    const request = ++detailRequest.current;
    setError("");
    try {
      const response = await fetch(`/api/v1/admin/enquiries/${id}/`),
        data = await response.json();
      if (!response.ok) throw new Error(data.error.message);
      if(request === detailRequest.current) setSelected(data.enquiry);
    } catch (e) {
      setError((e as Error).message);
    }
  }
  const tabs = [
    ...(user.role !== "editor" ? [["enquiries", tr("طلبات التواصل")]] : []),
    ...(user.role !== "handler"
      ? [
          ["projects", tr("المشاريع")],
          ["content", tr("الصفحات")],
          ["taxonomy", tr("التصنيفات")],
        ]
      : []),
    ...(user.role === "administrator"
      ? [
          ["operations", tr("الإحصاءات والتشغيل")],
          ["settings", tr("الإعدادات")],
          ["team", tr("الفريق")],
        ]
      : []),
  ];
  return (
    <section className="admin-shell">
      <div className="split">
        <div>
          <h1>{tr("إدارة Demavio")}</h1>
          <p>
            {tr(user.username)} ·{" "}
            {user.role === "administrator"
              ? tr("مدير المنصة")
              : user.role === "editor"
                ? tr("محرر المحتوى")
                : tr("مسؤول الطلبات")}
          </p>
        </div>
        <button
          className="button secondary"
          onClick={async () => {
            await post("auth/logout", {});
            router.replace("/admin/login/");
            router.refresh();
          }}
        >
          {tr("تسجيل الخروج")}
        </button>
      </div>
      <nav className="admin-tabs" aria-label={tr("أقسام الإدارة")}>
        {tabs.map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={`button ${tab === key ? "" : "secondary"}`}
            aria-pressed={tab === key}
            onClick={() => {
              setTab(key);
              setSelected(null);
              setProject(null);
              setHistoryId(null);
              setError("");
              setNotice("");
            }}
          >
            {tr(label)}
          </button>
        ))}
      </nav>
      {error && (
        <p className="next-error" role="alert">
          {tr(error)}
        </p>
      )}
      {notice && (
        <p className="next-success" role="status">
          {tr(notice)}
        </p>
      )}
      {tab === "enquiries" &&
        (selected ? (
          <div className="form-panel">
            <button
              className="button secondary"
              onClick={() => setSelected(null)}
            >
              {tr("كل الطلبات")}
            </button>
            <h2>
              <bdi>{tr(selected.reference)}</bdi>
            </h2>
            <p>
              {tr(selected.name)} ·{" "}
              <bdi>{selected.email || selected.phone}</bdi>
            </p>
            <dl className="review-details">{[["النشاط",selected.business],["المشكلة",selected.problem],["الميزانية",selected.budget],["الموعد",selected.timing]].filter(([,value])=>value).map(([label,value])=><div key={label}><dt>{tr(label)}</dt><dd>{value}</dd></div>)}</dl>
            <h3>{tr("الحل وملخص التنفيذ")}</h3>
            <p className="plain-copy execution-copy">{selected.summary}</p>
            <form
              className="admin-editor"
              key={`${selected.id}-${selected.history.length}-${selected.notes.length}`}
              onSubmit={async (e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget),
                  r = await perform(`admin/enquiries/${selected.id}`, {
                    status: f.get("status"),
                    closure_reason: f.get("closure_reason"),
                    note: f.get("note"),
                    ...(user.role === "administrator"
                      ? {
                          assigned_to: f.get("assigned_to")
                            ? Number(f.get("assigned_to"))
                            : null,
                        }
                      : {}),
                  });
                if (r) setSelected(r.enquiry);
              }}
            >
              <label>
                {tr("الحالة")}
                <select name="status" key={`${selected.id}-${selected.status}`} defaultValue={selected.status}>
                  {Object.entries(statusLabels).filter(([key])=>key===selected.status || enquiryTransitions[selected.status]?.includes(key)).map(([key, label]) => (
                    <option key={key} value={key}>
                      {tr(label)}
                    </option>
                  ))}
                </select>
              </label>
              {user.role === "administrator" && (
                <label>
                  {tr("المسؤول")}
                  <select
                    name="assigned_to"
                    defaultValue={selected.assigned_to_id || ""}
                  >
                    <option value="">{tr("غير معين")}</option>
                    {team
                      .filter((u) => u.role !== "editor")
                      .map((u) => (
                        <option key={u.id} value={u.id}>
                          {tr(u.username)}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <label>
                {tr("سبب الإغلاق")}
                <textarea
                  name="closure_reason"
                  defaultValue={selected.closure_reason}
                />
              </label>
              <label>
                {tr("ملاحظة داخلية")}
                <textarea name="note" />
              </label>
              <button type="submit" disabled={busy}>
                {tr("حفظ المتابعة")}
              </button>
            </form>
            <h3>{tr("سجل الحالات")}</h3>
            <ul>
              {selected.history.map((h: Row) => (
                <li key={h.id}>
                  {tr(statusLabels[h.previous] || "جديد")} {tr("إلى")}{" "}
                  {tr(statusLabels[h.current])} — {tr(h.created_at)} —{" "}
                  {h.actor || tr("الزائر")}
                </li>
              ))}
            </ul>
            <h3>{tr("ملاحظات داخلية")}</h3>
            {selected.notes.map((n: Row) => (
              <p key={n.id}>
                {tr(n.text)} — {n.actor} — {n.created_at}
              </p>
            ))}
            <details>
              <summary>{tr("بيانات المشاريع وقت حفظ الطلب")}</summary>
              {selected.snapshots.map((p: Row, i: number) => (
                <section key={i} className="info-panel">
                  <h3>{tr(p.name)}</h3>
                  <p>{tr(p.availability_label)}</p>
                  {[
                    "offer_rights",
                    "offer_installation",
                    "offer_hosting",
                    "offer_support",
                    "offer_updates",
                    "price_notes",
                  ].map((key) => (
                    <p key={key}>{tr(p[key])}</p>
                  ))}
                </section>
              ))}
            </details>
          </div>
        ) : (
          <EnquiryList onOpen={openEnquiry} labels={statusLabels} />
        ))}
      {historyId && (
        <RevisionHistory
          id={historyId}
          perform={perform}
          onRestored={() => setHistoryId(null)}
        />
      )}
      {tab === "operations" && site && (
        <OperationsPanel site={site} perform={perform} busy={busy} />
      )}
      {tab === "projects" &&
        (project ? (
          <ProjectEditor
            key={project.id || "new"}
            project={project}
            terms={terms}
            busy={busy}
            save={async (data) => {
              const r = await perform(
                "admin/projects" + (project.id ? "/" + project.id : ""),
                data,
              );
              if (r) setProject(null);
            }}
            cancel={() => setProject(null)}
          />
        ) : (
          <>
            <button className="button" onClick={() => setProject({})}>
              {tr("إضافة مشروع")}
            </button>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>{tr("المشروع")}</th>
                    <th>{tr("النشر")}</th>
                    <th>{tr("التعديل")}</th>
                  </tr>
                </thead>
                <tbody>
                  {projects.map((p) => (
                    <tr key={p.id}>
                      <td>{tr(p.name)}</td>
                      <td>{tr(p.publication)}</td>
                      <td>
                        <button
                          className="button secondary small"
                          onClick={() => setProject(p)}
                        >
                          {tr("تحرير")}
                        </button>{" "}
                        <button
                          type="button"
                          className="button secondary small"
                          onClick={() => setHistoryId(p.id)}
                        >
                          {tr("النسخ السابقة")}
                        </button>{" "}
                        <Link
                          className="text-link"
                          href={`/admin/projects/${p.id}/preview/`}
                          target="_blank"
                        >
                          {tr("معاينة")}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ))}
      {tab === "content" &&
        pages.map((page) => (
          <ContentEditor
            key={page.id}
            page={page}
            perform={perform}
            busy={busy}
          />
        ))}
      {tab === "content" && <Testimonials perform={perform} busy={busy} />}
      {tab === "taxonomy" && (
        <>
          <form
            className="admin-editor"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget,
                f = new FormData(form);
              const { name_en, ...data } = Object.fromEntries(f);
              if (
                await perform("admin/taxonomies", {
                  ...data,
                  translations: { en: { name: String(name_en || "") } },
                })
              )
                form.reset();
            }}
          >
            <label>
              {tr("النوع")}
              <select name="kind">
                {[
                  ["business", tr("مجال النشاط")],
                  ["type", tr("نوع المشروع")],
                  ["platform", tr("المنصة")],
                  ["technology", tr("التقنية")],
                  ["tag", tr("كلمة دلالية")],
                ].map(([k, l]) => (
                  <option key={k} value={k}>
                    {tr(l)}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {tr("الاسم")}
              <input name="name" required />
            </label>
            <label>
              {tr("الاسم بالإنكليزية")}
              <input name="name_en" dir="ltr" />
            </label>
            <label>
              {tr("المعرف في الرابط")}
              <input name="slug" pattern="[a-z0-9-]+" dir="ltr" required />
            </label>
            <button type="submit" disabled={busy}>
              {tr("إضافة تصنيف")}
            </button>
          </form>
          {terms.map((term) => (
            <TaxonomyEditor
              key={term.id}
              term={term}
              perform={perform}
              busy={busy}
            />
          ))}
        </>
      )}
      {tab === "settings" && site && (
        <form
          className="admin-editor"
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            void perform("admin/settings", {
              name: f.get("name"),
              primary_color: f.get("primary_color"),
              whatsapp_number: f.get("whatsapp_number"),
              assistant_enabled: f.get("assistant_enabled") === "on",
              demos_enabled: f.get("demos_enabled") === "on",
            });
          }}
        >
          <label>
            {tr("اسم المنصة")}
            <input name="name" defaultValue={site.name} required />
          </label>
          <label>
            {tr("لون الهوية")}
            <input
              name="primary_color"
              defaultValue={site.primary_color}
              pattern="#[0-9a-fA-F]{6}"
            />
          </label>
          <label>
            {tr("رقم واتساب الدولي دون +")}
            <input
              name="whatsapp_number"
              defaultValue={site.whatsapp_number}
              dir="ltr"
            />
          </label>
          {[
            ["assistant_enabled", tr("تفعيل البحث الموجه")],
            ["demos_enabled", tr("تفعيل التجارب")],
          ].map(([key, label]) => (
            <label className="check" key={key}>
              <input type="checkbox" name={key} defaultChecked={!!site[key]} />
              {tr(label)}
            </label>
          ))}
          <button type="submit" disabled={busy}>
            {tr("حفظ الإعدادات")}
          </button>
        </form>
      )}
      {tab === "team" && (
        <>
          {canCreateStaff ? (
            <form
              className="form-panel admin-editor"
              onSubmit={async (e) => {
                e.preventDefault();
                const form = e.currentTarget;
                if (
                  await perform(
                    "admin/users",
                    Object.fromEntries(new FormData(form)),
                  )
                )
                  form.reset();
              }}
            >
              <h2>{tr("إضافة حساب للفريق")}</h2>
              <label>
                {tr("الاسم")}
                <input
                  name="name"
                  required
                  minLength={2}
                  maxLength={120}
                  autoComplete="off"
                />
              </label>
              <label>
                {tr("البريد الإلكتروني")}
                <input
                  name="email"
                  type="email"
                  required
                  dir="ltr"
                  autoComplete="off"
                />
              </label>
              <label>
                {tr("كلمة المرور")}
                <input
                  name="password"
                  type="password"
                  required
                  minLength={12}
                  maxLength={128}
                  dir="ltr"
                  autoComplete="new-password"
                />
              </label>
              <p>
                {tr(
                  "استخدم كلمة مرور من 12 حرفًا على الأقل وشاركها مع صاحب الحساب بطريقة آمنة.",
                )}
              </p>
              <label>
                {tr("الصلاحية")}
                <select name="role" defaultValue="editor">
                  <option value="editor">{tr("محرر المحتوى")}</option>
                  <option value="handler">{tr("مسؤول الطلبات")}</option>
                  <option value="administrator">{tr("مدير المنصة")}</option>
                </select>
              </label>
              <button type="submit" disabled={busy}>
                {busy ? tr("جارٍ الإنشاء…") : tr("إنشاء الحساب")}
              </button>
            </form>
          ) : (
            <p className="info-panel">
              {tr("إدارة الحسابات متاحة لمدير المنصة.")}
            </p>
          )}
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>{tr("الحساب")}</th>
                  <th>{tr("الدور")}</th>
                  <th>{tr("الأمان")}</th>
                </tr>
              </thead>
              <tbody>
                {team.map((u) => (
                  <TeamMember
                    key={`${u.id}-${u.role}-${u.is_active}`}
                    member={u}
                    currentId={user.id}
                    perform={perform}
                    busy={busy}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </section>
  );
}
function ProjectEditor({
  project: p,
  terms,
  busy,
  save,
  cancel,
}: {
  project: Row;
  terms: Row[];
  busy: boolean;
  save: (data: Row) => Promise<void>;
  cancel: () => void;
}) {
  const tr = useTranslation();
  const [resources, setResources] = useState<Row>(() => initialResources(p));
  const [uploading, setUploading] = useState(false);
  const [readiness, setReadiness] = useState({
    audience: !!p.audience,
    limitations: !!p.limitations,
    platforms: !!p.platforms?.length,
  });
  return (
    <form
      className="admin-editor form-panel"
      onChange={(e) => {
        const f = new FormData(e.currentTarget);
        setReadiness({
          audience: !!String(f.get("audience") || "").trim(),
          limitations: !!String(f.get("limitations") || "").trim(),
          platforms: f.getAll("platform_ids").length > 0,
        });
      }}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget),
          data: Row = {};
        for (const field of fields) {
          if (["offline_capable", "fixture"].includes(field))
            data[field] = f.get(field) === "on";
          else if (
            ["business_area_id", "project_type_id", "featured_order"].includes(
              field,
            )
          )
            data[field] = Number(f.get(field));
          else if (field === "price")
            data[field] = f.get(field) ? Number(f.get(field)) : null;
          else data[field] = String(f.get(field) || "");
        }
        data.platform_ids = f.getAll("platform_ids").map(Number);
        data.technology_ids = f.getAll("technology_ids").map(Number);
        if (!uploading) await save({ ...data, ...resources });
      }}
    >
      <h2>{p.id ? tr("تحرير المشروع") : tr("مشروع جديد")}</h2>
      {[
        ["name", tr("الاسم")],
        ["slug", tr("معرف الرابط")],
        ["description", tr("الوصف")],
        ["problem", tr("المشكلة")],
        ["audience", tr("الجمهور")],
        ["story", tr("قصة المشروع")],
        ["limitations", tr("القيود")],
        ["operating_requirements", tr("متطلبات التشغيل")],
        ["roles", tr("الأدوار")],
        ["offer_rights", tr("حقوق الاستخدام")],
        ["offer_installation", tr("التركيب")],
        ["offer_hosting", tr("الاستضافة")],
        ["offer_support", tr("الدعم")],
        ["offer_updates", tr("التحديثات")],
        ["price_notes", tr("ملاحظات السعر")],
      ].map(([key, label]) => (
        <label key={key}>
          {tr(label)}
          {["name", "slug", "roles"].includes(key) ? (
            <input
              name={key}
              defaultValue={p[key] || ""}
              required={["name", "slug"].includes(key)}
              pattern={key === "slug" ? "[a-z0-9-]+" : undefined}
            />
          ) : (
            <textarea
              name={key}
              defaultValue={p[key] || ""}
              required={["description", "problem"].includes(key)}
            />
          )}
        </label>
      ))}
      {[
        ["business_area_id", "business", tr("النشاط")],
        ["project_type_id", "type", tr("نوع المشروع")],
      ].map(([key, kind, label]) => (
        <label key={key}>
          {tr(label)}
          <select name={key} defaultValue={p[key] || ""} required>
            <option value="">{tr("اختر")}</option>
            {terms
              .filter((t) => t.kind === kind)
              .map((t) => (
                <option key={t.id} value={t.id}>
                  {tr(t.name)}
                </option>
              ))}
          </select>
        </label>
      ))}
      <label>
        {tr("النشر")}
        <select name="publication" defaultValue={p.publication || "draft"}>
          <option value="draft">{tr("مسودة")}</option>
          <option value="published">{tr("منشور")}</option>
          <option value="archived">{tr("مؤرشف")}</option>
        </select>
      </label>
      <label>
        {tr("الإتاحة")}
        <select name="availability" defaultValue={p.availability || "showcase"}>
          <option value="ready">{tr("جاهز")}</option>
          <option value="customizable">{tr("قابل للتخصيص")}</option>
          <option value="development">{tr("قيد التطوير")}</option>
          <option value="showcase">{tr("للعرض فقط")}</option>
        </select>
      </label>
      {[
        ["platform_ids", "platform", tr("المنصات"), "platforms"],
        ["technology_ids", "technology", tr("التقنيات"), "technologies"],
      ].map(([field, kind, label, relation]) => (
        <fieldset key={field}>
          <legend>{tr(label)}</legend>
          {terms
            .filter((t) => t.kind === kind)
            .map((t) => (
              <label className="check" key={t.id}>
                <input
                  type="checkbox"
                  name={field}
                  value={t.id}
                  defaultChecked={p[relation]?.some((x: Row) => x.id === t.id)}
                />
                {tr(t.name)}
              </label>
            ))}
        </fieldset>
      ))}
      <ProjectResources
        value={resources}
        onChange={setResources}
        terms={terms}
        onBusy={setUploading}
      />
      <section className="info-panel" aria-live="polite">
        <h3>{tr("اكتمال متطلبات النشر")}</h3>
        <ul>
          {[
            ["الجمهور", readiness.audience],
            ["القيود", readiness.limitations],
            ["المنصات", readiness.platforms],
            ["المميزات", resources.features.length > 0],
            [
              "صورة أو رسم بديل معتمد",
              resources.fallback_approved ||
                resources.media.some(
                  (m: Row) => m.kind === "image" && (m.image || m.url),
                ),
            ],
          ].map(([label, ready]) => (
            <li key={String(label)}>
              {tr(String(label))}: {tr(ready ? "مكتمل" : "يحتاج استكمالًا")}
            </li>
          ))}
        </ul>
      </section>
      {[
        ["offline_capable", tr("يدعم العمل دون اتصال")],
        ["fixture", tr("مثال تطوير وليس عرضًا تجاريًا")],
      ].map(([key, label]) => (
        <label className="check" key={key}>
          <input type="checkbox" name={key} defaultChecked={!!p[key]} />
          {tr(label)}
        </label>
      ))}
      <label>
        {tr("ترتيب العرض")}
        <input
          type="number"
          name="featured_order"
          min="0"
          defaultValue={p.featured_order || 0}
        />
      </label>
      <label>
        {tr("نوع السعر")}
        <select name="price_kind" defaultValue={p.price_kind || "none"}>
          <option value="none">{tr("غير منشور")}</option>
          <option value="fixed">{tr("ثابت")}</option>
          <option value="from">{tr("يبدأ من")}</option>
          <option value="custom">{tr("حسب المتطلبات")}</option>
        </select>
      </label>
      <label>
        {tr("السعر")}
        <input
          name="price"
          type="number"
          step="0.01"
          min="0"
          defaultValue={p.price ?? ""}
        />
      </label>
      <label>
        {tr("العملة")}
        <input
          name="currency"
          maxLength={3}
          defaultValue={p.currency || "USD"}
        />
      </label>
      <div className="actions">
        <button type="submit" disabled={busy || uploading}>
          {tr("حفظ المشروع")}
        </button>
        <button type="button" className="button secondary" onClick={cancel}>
          {tr("العودة")}
        </button>
      </div>
    </form>
  );
}
