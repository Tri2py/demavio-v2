import { z } from "zod";
import { all, one, run, transaction, insert, now, type Row } from "./db";
import { authorizeStaff } from "./auth";
import { administrator, ServiceError, audit } from "./security";
import { projects, settings } from "./catalog";
import { projectSchema, saveProject } from "./admin";
import { readTranslations } from "./content";
import { workflow } from "./assistant";
import { geminiConfigured } from "./assistant-provider";
import { getTelegramAdminStatus } from "./telegram";
import { requirementsSchema, states } from "./contracts";

export async function enquiryPage(
  user: Row,
  params: URLSearchParams,
  exporting = false,
) {
  authorizeStaff(user, ["administrator", "handler"]);
  const filters: string[] = [],
    values: unknown[] = [];
  if (!administrator(user)) {
    filters.push("assigned_to_id=?");
    values.push(user.id);
  }
  const status = params.get("status");
  if (status) {
    z.enum(states).parse(status);
    filters.push("status=?");
    values.push(status);
  }
  const kind=params.get("kind");
  if(kind){z.enum(["general","purchase","customization","new_solution","maintenance"]).parse(kind);filters.push("kind=?");values.push(kind);}
  if(params.get("unassigned")==="yes"){filters.push("assigned_to_id IS NULL");}
  const sort=z.enum(["newest","oldest"]).parse(params.get("sort")||"newest");
  const q = (params.get("q") || "").trim().slice(0, 200);
  if (q) {
    filters.push(
      "(reference ILIKE ? OR name ILIKE ? OR email ILIKE ? OR phone ILIKE ?)",
    );
    const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
    values.push(pattern, pattern, pattern, pattern);
  }
  const where = filters.length ? " WHERE " + filters.join(" AND ") : "";
  const count = Number(
    (await one(
      "SELECT count(*) AS count FROM platform_app_enquiry" + where,
      ...values,
    ))!.count,
  );
  const pages = Math.max(1, Math.ceil(count / 30));
  const page = Math.min(
    pages,
    Math.max(1, parseInt(params.get("page") || "1") || 1),
  );
  if (exporting && count > 10000)
    throw new ServiceError(
      "export_too_large",
      "ضيّق البحث قبل تصدير أكثر من 10000 طلب.",
    );
  const rows = await all(
    "SELECT * FROM platform_app_enquiry" +
      where +
      (sort === "oldest" ? " ORDER BY created_at ASC,id ASC LIMIT ? OFFSET ?" : " ORDER BY created_at DESC,id DESC LIMIT ? OFFSET ?"),
    ...values,
    exporting ? 10000 : 30,
    exporting ? 0 : (page - 1) * 30,
  );
  return { results: rows, count, page, pages };
}
export function enquiriesCsv(rows: Row[]) {
  const columns = [
    "reference",
    "name",
    "email",
    "phone",
    "kind",
    "source",
    "status",
    "summary",
    "created_at",
  ];
  const cell = (v: unknown) => {
    let text = String(v ?? "");
    if (/^\s*[=+@\-]/.test(text) || /^[\t\r]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  };
  return (
    "\uFEFF" +
    [columns, ...rows.map((r) => columns.map((c) => r[c]))]
      .map((row) => row.map(cell).join(","))
      .join("\r\n")
  );
}
export async function updateStaff(actor: Row, id: number, input: unknown) {
  authorizeStaff(actor, ["administrator"]);
  const d = z
    .object({
      role: z.enum(["administrator", "editor", "handler"]),
      active: z.boolean(),
    })
    .strict()
    .parse(input);
  return transaction(async () => {
    // Serialize administrator changes so two concurrent requests cannot remove the last administrator.
    const admins = await all(
      "SELECT id FROM platform_app_adminuser WHERE is_active=1 AND (is_superuser=1 OR role='administrator') ORDER BY id FOR UPDATE",
    );
    const user = await one(
      "SELECT * FROM platform_app_adminuser WHERE id=? FOR UPDATE",
      id,
    );
    if (!user) throw new ServiceError("not_found", "الحساب غير موجود.", 404);
    if (id === actor.id && (!d.active || d.role !== "administrator"))
      throw new ServiceError(
        "self_lockout",
        "لا يمكنك تعطيل حسابك أو إزالة صلاحية المدير عنه.",
      );
    if (
      administrator(user) &&
      user.is_active &&
      (!d.active || d.role !== "administrator") &&
      admins.length <= 1
    )
      throw new ServiceError(
        "last_admin",
        "يجب إبقاء مدير منصة فعّال واحد على الأقل.",
      );
    await run(
      "UPDATE platform_app_adminuser SET role=?,is_active=?,is_superuser=? WHERE id=?",
      d.role,
      +d.active,
      +(d.role === "administrator"),
      id,
    );
    await run("DELETE FROM node_sessions WHERE user_id=?", id);
    await audit("staff_updated", String(id), actor.id);
    return { saved: true };
  });
}
export async function revisions(user: Row, id: number) {
  authorizeStaff(user, ["administrator", "editor"]);
  return all(
    "SELECT r.id,r.created_at,u.email AS actor FROM platform_app_projectrevision r LEFT JOIN platform_app_adminuser u ON u.id=r.actor_id WHERE project_id=? ORDER BY r.id DESC LIMIT 50",
    id,
  );
}
export async function restoreRevision(
  user: Row,
  id: number,
  revisionId: number,
) {
  authorizeStaff(user, ["administrator", "editor"]);
  return transaction(async () => {
    const revision = await one(
      "SELECT content FROM platform_app_projectrevision WHERE id=? AND project_id=?",
      revisionId,
      id,
    );
    const current = await one(
      "SELECT slug FROM platform_app_project WHERE id=?",
      id,
    );
    if (!revision || !current)
      throw new ServiceError("not_found", "النسخة غير متاحة.", 404);
    const snapshot = JSON.parse(revision.content),
      input: Row = { publication: "draft", slug: current.slug };
    for (const key of Object.keys(projectSchema.shape))
      if (
        snapshot[key] !== undefined &&
        ![
          "publication",
          "slug",
          "media",
          "demos",
          "downloads",
          "features",
          "translations",
        ].includes(key)
      )
        input[key] = snapshot[key];
    input.platform_ids = (snapshot.platforms || []).map((r: Row) => r.id);
    input.technology_ids = (snapshot.technologies || []).map((r: Row) => r.id);
    input.tag_ids = (snapshot.tags || []).map((r: Row) => r.id);
    input.translations = readTranslations(snapshot.translations);
    for (const key of ["fixture", "offline_capable", "fallback_approved"])
      if (input[key] !== undefined) input[key] = !!input[key];
    // Resource IDs cannot be reused after deletion; a restoration creates its own resource records.
    input.features = (snapshot.features || []).map(
      ({ name, description, limitations, implemented, translations }: Row) => ({
        name,
        description,
        limitations,
        implemented: !!implemented,
        translations: readTranslations(translations),
      }),
    );
    input.media = (snapshot.media || []).map(
      ({ kind, image, url, alt, order, translations }: Row) => ({
        kind,
        image,
        url,
        alt,
        order,
        translations: readTranslations(translations),
      }),
    );
    input.downloads = (snapshot.downloads || []).map(
      ({ label, url, approved, translations }: Row) => ({
        label,
        url,
        approved: !!approved,
        translations: readTranslations(translations),
      }),
    );
    // Keep current demo identifiers and operational checks: revision restore must not redirect bookmarked demos.
    const result = await saveProject(user, id, input);
    await audit("project_restored", String(id), user.id);
    return result;
  });
}
export async function operationsSummary(user: Row) {
  authorizeStaff(user, ["administrator"]);
  const site = await settings();
  const counts = await one(
    `SELECT (SELECT count(*) FROM platform_app_project WHERE publication='published') AS projects,(SELECT count(*) FROM platform_app_enquiry WHERE status='new') AS enquiries,(SELECT count(*) FROM platform_app_demoendpoint WHERE last_check_ok=0 OR status<>'active') AS demos,(SELECT count(*) FROM platform_app_message WHERE role='user' AND created_at>now()-interval '30 days') AS messages`,
  );
  const events = await all(
    "SELECT kind,count(*) AS count FROM platform_app_auditevent WHERE created_at>now()-interval '30 days' GROUP BY kind ORDER BY kind",
  );
  return {
    counts,
    events,
    recent: await all(
      "SELECT kind,entity_id,created_at FROM platform_app_auditevent ORDER BY id DESC LIMIT 20",
    ),
    services: {
      email: !!(process.env.SMTP_HOST && process.env.SMTP_FROM),
      whatsapp: !!site.whatsapp_number,
      assistant: geminiConfigured() ? "gemini_assisted" : "structured_search",
      privacy_approved: !!site.privacy_approved,
      demo_hosts: !!process.env.DEMO_ALLOWED_HOSTS,
    },
    maintenance: await one(
      "SELECT created_at,result FROM node_maintenance_runs ORDER BY id DESC LIMIT 1",
    ),
    telegram: await getTelegramAdminStatus(false),
  };
}
export async function saveAssistantSettings(user: Row, input: unknown) {
  authorizeStaff(user, ["administrator"]);
  const d = z
    .object({
      assistant_daily_limit: z.number().int().min(1).max(100000),
      assistant_conversation_limit: z.number().int().min(1).max(200),
      conversation_days: z.number().int().min(1).max(365),
      closed_enquiry_days: z.number().int().min(1).max(3650),
      privacy_approved: z.boolean(),
    })
    .strict()
    .parse(input);
  if (
    d.privacy_approved &&
    !(await one(
      "SELECT id FROM platform_app_contentpage WHERE slug='privacy' AND approved=1",
    ))
  )
    throw new ServiceError(
      "privacy_not_published",
      "اعتمد صفحة الخصوصية للنشر قبل تفعيل الحذف التلقائي.",
    );
  await run(
    "UPDATE platform_app_sitesettings SET assistant_daily_limit=?,assistant_conversation_limit=?,conversation_days=?,closed_enquiry_days=?,privacy_approved=? WHERE id=1",
    d.assistant_daily_limit,
    d.assistant_conversation_limit,
    d.conversation_days,
    d.closed_enquiry_days,
    +d.privacy_approved,
  );
  await audit("assistant_settings_updated", "1", user.id);
  return { saved: true };
}
export async function reindex(user: Row) {
  authorizeStaff(user, ["administrator"]);
  return transaction(async () => {
    const catalog = await projects(true);
    await run("DELETE FROM platform_app_knowledgerevision");
    const eligible = catalog.filter(
      (p) =>
        p.publication === "published" &&
        (process.env.DEMAVIO_SHOW_FIXTURES === "true" || !p.fixture),
    );
    for (const p of eligible)
      await insert("platform_app_knowledgerevision", {
        project_id: p.id,
        content: JSON.stringify(p),
        indexed_at: now(),
      });
    await audit("knowledge_reindexed", "", user.id);
    return { saved: true, count: eligible.length };
  });
}
export const evaluationSchema = z
  .object({
    name: z.string().trim().min(1).max(180),
    message: z.string().trim().min(1).max(4000),
    expected: z.enum([
      "match",
      "customization",
      "new_solution",
      "advice",
      "clarification",
    ]),
    approved: z.boolean(),
    fixture: z.boolean().default(false),
  })
  .strict();
export async function saveEvaluation(user: Row, input: unknown) {
  authorizeStaff(user, ["administrator"]);
  const d = evaluationSchema.parse(input);
  await insert("platform_app_assistantevaluationcase", {
    ...d,
    approved: +d.approved,
    fixture: +d.fixture,
    requirements: JSON.stringify(requirementsSchema.parse({})),
  });
  await audit("evaluation_created", "", user.id);
  return { saved: true };
}
export async function runEvaluations(user: Row) {
  authorizeStaff(user, ["administrator"]);
  const cases = await all(
    "SELECT * FROM platform_app_assistantevaluationcase WHERE approved=1" +
      (process.env.DEMAVIO_SHOW_FIXTURES === "true" ? "" : " AND fixture=0") +
      " ORDER BY id LIMIT 100",
  );
  if (!cases.length)
    throw new ServiceError("no_cases", "أضف حالة تقييم معتمدة أولًا.");
  const results = [];
  for (const item of cases) {
    const output = await workflow(
      requirementsSchema.parse(JSON.parse(item.requirements)),
      item.message,
    );
    results.push({
      id: item.id,
      name: item.name,
      expected: item.expected,
      actual: output.outcome,
      passed: output.outcome === item.expected,
    });
  }
  const passed = results.filter((r) => r.passed).length;
  await insert("platform_app_assistantevaluationrun", {
    results: JSON.stringify(results),
    passed,
    total: results.length,
    created_at: now(),
  });
  await audit("evaluations_run", "", user.id);
  return { passed, total: results.length, results };
}
