import { z } from "zod";
import { one, all, run, insert, transaction, now, type Row } from "./db";
import { ServiceError, audit, administrator } from "./security";
import { projectRecord } from "./catalog";
import { authorizeStaff } from "./auth";
import {
  translationsSchema,
  mediaSchema,
  demoSchema,
  downloadSchema,
  readTranslations,
} from "./content";
const text = (n: number) => z.string().trim().max(n).default("");
export const projectSchema = z
  .object({
    name: z.string().trim().min(2).max(180),
    slug: z
      .string()
      .regex(/^[a-z0-9-]+$/)
      .max(180),
    description: z.string().trim().min(5).max(10000),
    problem: z.string().trim().min(5).max(10000),
    audience: text(4000),
    story: text(10000),
    limitations: text(4000),
    operating_requirements: text(4000),
    roles: text(300),
    publication: z.enum(["draft", "published", "archived"]).default("draft"),
    availability: z
      .enum(["ready", "customizable", "development", "showcase"])
      .default("showcase"),
    offline_capable: z.boolean().default(false),
    fixture: z.boolean().default(false),
    fallback_approved: z.boolean().optional(),
    translations: translationsSchema.optional(),
    tag_ids: z.array(z.number().int().positive()).optional(),
    media: z.array(z.record(z.string(), z.unknown())).max(30).optional(),
    demos: z.array(z.record(z.string(), z.unknown())).max(20).optional(),
    downloads: z.array(z.record(z.string(), z.unknown())).max(30).optional(),
    business_area_id: z.number().int().positive(),
    project_type_id: z.number().int().positive(),
    featured_order: z.number().int().nonnegative().default(0),
    offer_rights: text(4000),
    offer_installation: text(4000),
    offer_hosting: text(4000),
    offer_support: text(4000),
    offer_updates: text(4000),
    price_kind: z.enum(["none", "fixed", "from", "custom"]).default("none"),
    price: z.number().nonnegative().nullable().default(null),
    currency: z.string().max(3).default("USD"),
    price_notes: text(1000),
    platform_ids: z.array(z.number().int().positive()).default([]),
    technology_ids: z.array(z.number().int().positive()).default([]),
    features: z
      .array(
        z.object({
          id: z.number().int().positive().optional(),
          name: z.string().min(1).max(180),
          implemented: z.boolean(),
          description: text(4000),
          limitations: text(4000),
          translations: translationsSchema.optional(),
        }),
      )
      .max(100)
      .default([]),
  })
  .strict();
export async function saveProject(
  user: Row,
  id: number | null,
  input: unknown,
) {
  authorizeStaff(user, ["administrator", "editor"]);
  const data = projectSchema.parse(input);
  return await transaction(async () => {
    const old = id
      ? await one("SELECT * FROM platform_app_project WHERE id=?", id)
      : undefined;
    if (id && !old)
      throw new ServiceError("not_found", "المشروع غير موجود.", 404);
    if (old?.first_published_at && old.slug !== data.slug)
      throw new ServiceError(
        "stable_slug",
        "لا يمكن تغيير رابط مشروع سبق نشره.",
      );
    for (const [key, kind] of [
      ["business_area_id", "business"],
      ["project_type_id", "type"],
    ] as const)
      if (
        !(await one(
          "SELECT id FROM platform_app_taxonomy WHERE id=? AND kind=?",
          data[key],
          kind,
        ))
      )
        throw new ServiceError("invalid_taxonomy", "التصنيف غير صالح.");
    const {
      platform_ids,
      technology_ids,
      features,
      tag_ids,
      media: mediaInput,
      demos: demoInput,
      downloads: downloadInput,
      translations,
      fallback_approved,
      ...fields
    } = data;
    const media = mediaInput?.map(({ id, project_id, ...value }: Row) => ({
      ...mediaSchema.parse(value),
      ...(id ? { id: z.number().int().positive().parse(id) } : {}),
    }));
    const demos = demoInput?.map(
      ({
        id,
        available,
        last_checked_at,
        last_check_ok,
        project_id,
        ...value
      }: Row) => ({
        ...demoSchema.parse(value),
        ...(id ? { id: z.number().int().positive().parse(id) } : {}),
      }),
    );
    const downloads = downloadInput?.map(
      ({ id, project_id, ...value }: Row) => ({
        ...downloadSchema.parse(value),
        ...(id ? { id: z.number().int().positive().parse(id) } : {}),
      }),
    );
    for (const [ids, kind] of [
      [platform_ids, "platform"],
      [technology_ids, "technology"],
      [tag_ids || [], "tag"],
    ] as const)
      for (const term of ids)
        if (
          !(await one(
            "SELECT id FROM platform_app_taxonomy WHERE id=? AND kind=?",
            term,
            kind,
          ))
        )
          throw new ServiceError("invalid_taxonomy", "التصنيف غير صالح.");
    if (
      data.publication === "published" &&
      (!features.length ||
        !data.audience ||
        !data.limitations ||
        !platform_ids.length)
    )
      throw new ServiceError(
        "incomplete_project",
        "قبل النشر: أضف الجمهور والقيود والمنصات والمميزات.",
      );
    const existingMedia = id
      ? await all(
          "SELECT * FROM platform_app_projectmedia WHERE project_id=?",
          id,
        )
      : [];
    if (
      data.publication === "published" &&
      !(media || existingMedia).some((m: Row) => m.kind === "image") &&
      !(fallback_approved ?? !!old?.fallback_approved)
    )
      throw new ServiceError(
        "incomplete_project",
        "أضف صورة أو اعتمد الرسم البديل قبل النشر.",
      );
    const row: Row = {
      ...fields,
      offline_capable: +fields.offline_capable,
      fixture: +fields.fixture,
      fallback_approved: +(fallback_approved ?? !!old?.fallback_approved),
      translations: JSON.stringify(
        translations ?? readTranslations(old?.translations),
      ),
      updated_at: now(),
      first_published_at:
        old?.first_published_at ||
        (data.publication === "published" ? now() : null),
      archived_at:
        data.publication === "archived"
          ? old?.archived_at || now()
          : old?.archived_at || null,
    };
    if (id) {
      const keys = Object.keys(row);
      await run(
        `UPDATE platform_app_project SET ${keys.map((k) => `${k}=?`).join(",")} WHERE id=?`,
        ...keys.map((k) => row[k]),
        id,
      );
    } else {
      id = await insert("platform_app_project", {
        ...row,
        created_at: now(),
      });
    }
    for (const [ids, table] of [
      [platform_ids, "platforms"],
      [technology_ids, "technologies"],
      ...(tag_ids ? ([[tag_ids, "tags"]] as [number[], string][]) : []),
    ] as const) {
      await run(
        `DELETE FROM platform_app_project_${table} WHERE project_id=?`,
        id,
      );
      for (const term of new Set(ids))
        await insert(`platform_app_project_${table}`, {
          project_id: id,
          taxonomy_id: term,
        });
    }
    await syncProjectChildren(
      "platform_app_projectfeature",
      id!,
      features.map((f) => ({
        ...f,
        implemented: +f.implemented,
        translations: JSON.stringify(f.translations || {}),
      })),
    );
    if (media)
      await syncProjectChildren(
        "platform_app_projectmedia",
        id!,
        media.map((m) => ({
          ...m,
          translations: JSON.stringify(m.translations),
        })),
      );
    if (demos)
      await syncProjectChildren(
        "platform_app_demoendpoint",
        id!,
        demos.map((d) => ({
          ...d,
          local_fixture: +d.local_fixture,
          isolation_approved: +d.isolation_approved,
          translations: JSON.stringify(d.translations),
        })),
      );
    if (downloads)
      await syncProjectChildren(
        "platform_app_projectdownload",
        id!,
        downloads.map((d) => ({
          ...d,
          approved: +d.approved,
          translations: JSON.stringify(d.translations),
        })),
      );
    const result = await projectRecord(
      (await one("SELECT * FROM platform_app_project WHERE id=?", id))!,
      true,
    );
    await insert("platform_app_projectrevision", {
      project_id: id,
      actor_id: user.id,
      created_at: now(),
      content: JSON.stringify(result),
    });
    await audit("project_updated", String(id), user.id);
    return result;
  });
}
async function syncProjectChildren(
  table: string,
  projectId: number,
  values: Row[],
) {
  const current = await all(
    `SELECT * FROM ${table} WHERE project_id=? FOR UPDATE`,
    projectId,
  );
  const seen = new Set<number>();
  for (const value of values) {
    const { id, ...row } = value;
    if (id) {
      if (seen.has(id) || !current.some((r) => r.id === id))
        throw new ServiceError(
          "invalid_relation",
          "العنصر لا يتبع هذا المشروع.",
        );
      seen.add(id);
      const previous = current.find((r) => r.id === id)!;
      if (table === "platform_app_demoendpoint" && previous.url !== row.url) {
        row.last_checked_at = null;
        row.last_check_ok = null;
      }
      const keys = Object.keys(row);
      await run(
        `UPDATE ${table} SET ${keys.map((k) => `"${k}"=?`).join(",")} WHERE id=? AND project_id=?`,
        ...keys.map((k) => row[k]),
        id,
        projectId,
      );
    } else {
      if (table === "platform_app_demoendpoint") {
        row.last_checked_at = null;
        row.last_check_ok = null;
      }
      await insert(table, { ...row, project_id: projectId });
    }
  }
  for (const row of current)
    if (!seen.has(row.id))
      await run(
        `DELETE FROM ${table} WHERE id=? AND project_id=?`,
        row.id,
        projectId,
      );
}
export const contentSchema = z
  .object({
    slug: z.enum(["services", "about", "faq", "privacy", "demo-terms"]),
    title: z.string().trim().min(1).max(180),
    body: z.string().trim().min(1).max(50000),
    approved: z.boolean(),
    translations: translationsSchema.optional(),
  })
  .strict();
export async function saveContent(user: Row, input: unknown) {
  const d = contentSchema.parse(input);
  await run(
    "INSERT INTO platform_app_contentpage(slug,title,body,approved,updated_at,translations) VALUES(?,?,?,?,?,?) ON CONFLICT(slug) DO UPDATE SET title=excluded.title,body=excluded.body,approved=excluded.approved,updated_at=excluded.updated_at,translations=excluded.translations",
    d.slug,
    d.title,
    d.body,
    +d.approved,
    now(),
    JSON.stringify(
      d.translations ??
        readTranslations(
          (
            await one(
              "SELECT translations FROM platform_app_contentpage WHERE slug=?",
              d.slug,
            )
          )?.translations,
        ),
    ),
  );
  await audit("content_updated", d.slug, user.id);
  return { saved: true };
}
export async function saveSettings(user: Row, input: unknown) {
  if (!administrator(user))
    throw new ServiceError("forbidden", "صلاحية المدير مطلوبة.", 403);
  const d = z
    .object({
      name: z.string().trim().min(1).max(120),
      primary_color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      assistant_enabled: z.boolean(),
      demos_enabled: z.boolean(),
      whatsapp_number: z.string().regex(/^(?:[1-9][0-9]{7,14})?$/),
    })
    .strict()
    .parse(input);
  await run(
    "UPDATE platform_app_sitesettings SET name=?,primary_color=?,assistant_enabled=?,demos_enabled=?,whatsapp_number=? WHERE id=1",
    d.name,
    d.primary_color,
    +d.assistant_enabled,
    +d.demos_enabled,
    d.whatsapp_number,
  );
  await audit("settings_updated", "1", user.id);
  return { saved: true };
}
