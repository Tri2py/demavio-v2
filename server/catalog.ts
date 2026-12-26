import { cache } from "react";
import { all, one, type Row } from "./db";
import { translator } from "./translations";
import type { Locale } from "./translations";
import { localizeContent } from "./content";
export const availability: Record<string, string> = {
  ready: "جاهز",
  customizable: "قابل للتخصيص",
  development: "قيد التطوير",
  showcase: "للعرض فقط",
};
// Share reads within a server render only. Administrative edits are visible on the next request.
export const settings = cache(async () => {
  const site = await one("SELECT * FROM platform_app_sitesettings WHERE id=1");
  if (!site) throw new Error("Missing site settings");
  return site;
});
export const taxonomies = cache(async () => {
  return await all(
    "SELECT id,kind,name,slug,translations FROM platform_app_taxonomy ORDER BY name,id",
  );
});
export function demoUsable(demo: Row, site: Row) {
  if (
    !site.demos_enabled ||
    demo.status !== "active" ||
    demo.last_check_ok === 0
  )
    return false;
  if (demo.local_fixture)
    return (
      process.env.DEMAVIO_SHOW_FIXTURES === "true" &&
      demo.kind === "representation"
    );
  try {
    const url = new URL(demo.url);
    return (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      (process.env.DEMO_ALLOWED_HOSTS || "")
        .split(",")
        .includes(url.hostname) &&
      (demo.kind === "video" || !!demo.isolation_approved)
    );
  } catch {
    return false;
  }
}
function publishedProjects() {
  return `WHERE publication='published' ${process.env.DEMAVIO_SHOW_FIXTURES === "true" ? "" : "AND fixture=0"}`;
}

// Fetch ordered child lists in the same snapshot as their parent. Separate indexed
// subqueries avoid multiplying rows when a project has several features and images.
const taxonomyJoins = `
  JOIN platform_app_taxonomy area ON area.id=p.business_area_id
  JOIN platform_app_taxonomy project_kind ON project_kind.id=p.project_type_id`;
const visualFields = `
  row_to_json(area) AS business_area, row_to_json(project_kind) AS project_type,
  COALESCE((SELECT json_agg(m ORDER BY m."order",m.id) FROM platform_app_projectmedia m
    WHERE m.project_id=p.id), '[]') AS media`;

function terms(kind: "platforms" | "technologies" | "tags") {
  return `COALESCE((SELECT json_agg(json_build_object(
      'id',t.id,'name',t.name,'slug',t.slug,'translations',t.translations) ORDER BY r.id)
    FROM platform_app_project_${kind} r JOIN platform_app_taxonomy t ON r.taxonomy_id=t.id
    WHERE r.project_id=p.id), '[]') AS ${kind}`;
}

async function projectRecords(
  includePrivate: boolean,
  selector?: { slug: string } | { id: number },
): Promise<Row[]> {
  let filter = includePrivate ? "" : publishedProjects();
  const values = [];
  if (selector) {
    filter += `${filter ? " AND" : "WHERE"} ${"slug" in selector ? "slug" : "id"}=?`;
    values.push("slug" in selector ? selector.slug : selector.id);
  }
  const [rows, site] = await Promise.all([
    all(
      `SELECT p.*, ${visualFields},
       ${terms("platforms")}, ${terms("technologies")}, ${terms("tags")},
       COALESCE((SELECT json_agg(f ORDER BY f.id) FROM platform_app_projectfeature f
         WHERE f.project_id=p.id), '[]') AS features,
       COALESCE((SELECT json_agg(d ORDER BY d.id) FROM platform_app_demoendpoint d
         WHERE d.project_id=p.id), '[]') AS demos,
       COALESCE((SELECT json_agg(dl ORDER BY dl.id) FROM platform_app_projectdownload dl
         WHERE dl.project_id=p.id ${includePrivate ? "" : "AND dl.approved=1"}), '[]') AS downloads
       FROM (SELECT * FROM platform_app_project ${filter}) p
       ${taxonomyJoins} ORDER BY p.featured_order,p.id`,
      ...values,
    ),
    settings(),
  ]);
  return rows.map(p => ({
    ...p,
    demos: p.demos.map((d: Row) => ({
      ...d,
      last_checked_at: d.last_checked_at && new Date(d.last_checked_at).toISOString(),
      available: demoUsable(d, site),
    })),
    availability_label: availability[p.availability],
    url: `/projects/${p.slug}/`,
  }));
}

export async function projectRecord(p: Row, includePrivate = false) {
  return (await projectRecords(includePrivate, { id: p.id }))[0];
}

export async function publishedProject(slug: string): Promise<Row | undefined> {
  if (!slug || slug.length > 180) return;
  return (await projectRecords(false, { slug }))[0];
}

export async function projectChoices(locale: Locale) {
  const rows = await all(
    `SELECT id,name,translations,availability FROM platform_app_project ${publishedProjects()} ORDER BY featured_order,id`,
  );
  return localizeContent(rows, locale).map(({ id, name, availability }) => ({ id, name, availability }));
}

export async function projects(includePrivate = false) {
  return projectRecords(includePrivate);
}

export async function featuredCards(locale: Locale, limit = 3) {
  const rows = await all(
    `SELECT p.id,p.slug,p.name,p.translations,p.problem,p.description,p.availability,p.business_area_id,
       p.project_type_id,p.offline_capable,p.fixture, ${visualFields},
       COALESCE((SELECT json_agg(f ORDER BY f.id)
         FROM (SELECT id,project_id,name,translations,implemented FROM platform_app_projectfeature
           WHERE project_id=p.id) f), '[]') AS features
     FROM (SELECT * FROM platform_app_project ${publishedProjects()} ORDER BY featured_order,id LIMIT ?) p
     ${taxonomyJoins} ORDER BY p.featured_order,p.id`,
    limit,
  );
  return localizeContent<Row[]>(rows.map(p => ({
    ...p,
    url: `/projects/${p.slug}/`,
  })), locale);
}

function excerpt(text: string) {
  if (text.length <= 240) return text;
  return text.slice(0, 239).replace(/[\uD800-\uDBFF]$/, "").trimEnd() + "…";
}

// Explicitly shape the localized client props. Keep translations, full project
// text, demo URLs, and unrelated media out of the card payload.
export function projectCardData(p: Row) {
  const image = p.media.find((m: Row) => m.kind === "image" && (m.image || m.url));
  return {
    id: p.id,
    slug: p.slug,
    url: p.url,
    name: p.name,
    description: excerpt(p.description),
    problem: excerpt(p.problem),
    availability: p.availability,
    fixture: p.fixture,
    offline_capable: p.offline_capable,
    business_area: { name: p.business_area.name, slug: p.business_area.slug },
    project_type: { name: p.project_type.name, slug: p.project_type.slug },
    media: image ? [{ kind: image.kind, image: image.image, url: image.url, alt: image.alt }] : [],
    features: p.features.filter((f: Row) => f.implemented)
      .map(({ id, name, implemented }: Row) => ({ id, name, implemented })),
  };
}

export async function search(params: URLSearchParams, locale: Locale = "ar") {
  let records = await projects();
  const catalogEmpty = !records.length;
  const q = (params.get("q") || "").trim().slice(0, 200).toLocaleLowerCase();
  if (q) {
    const english = translator("en");
    const words = q.split(/\s+/).slice(0, 10);
    records = records.filter((p) => {
      const text = [
        p.name, p.description, p.problem,
        ...p.tags.map((t: Row) => t.name),
        english(p.name), english(p.description), english(p.problem),
        ...p.features.map((f: Row) => english(f.name)),
        JSON.stringify(p.translations),
        ...p.features.map((f: Row) => JSON.stringify(f.translations)),
      ].join(" ").toLocaleLowerCase();
      return words.every((word) => text.includes(word));
    });
  }
  for (const [key, field] of [
    ["business", "business_area"],
    ["type", "project_type"],
  ])
    if (params.get(key))
      records = records.filter((p) => p[field].slug === params.get(key));
  for (const [key, field] of [
    ["platform", "platforms"],
    ["technology", "technologies"],
  ])
    if (params.get(key))
      records = records.filter((p) =>
        p[field].some((t: Row) => t.slug === params.get(key)),
      );
  if (params.get("availability"))
    records = records.filter(
      (p) => p.availability === params.get("availability"),
    );
  if (params.get("demo") === "yes")
    records = records.filter((p) => p.demos.some((d: Row) => d.available));
  if (params.get("sort") === "name")
    records.sort((a, b) => a.name.localeCompare(b.name, "ar"));
  if (params.get("sort") === "newest")
    records.sort((a, b) => b.created_at.localeCompare(a.created_at));
  const pages = Math.max(1, Math.ceil(records.length / 9)),
    page = Math.min(
      pages,
      Math.max(1, Number.parseInt(params.get("page") || "1") || 1),
    );
  return {
    results: localizeContent(records.slice((page - 1) * 9, page * 9), locale),
    catalogEmpty,
    count: records.length,
    page,
    pages,
  };
}
export function publicProject(p: Row) {
  const {
    publication,
    archived_at,
    first_published_at,
    featured_order,
    business_area_id,
    project_type_id,
    fallback_approved,
    ...result
  } = p;
  return {
    ...result,
    demos: p.demos.map(({ id, kind, status, available }: Row) => ({
      id,
      kind,
      status,
      available,
      entry_url: `/demos/${id}/`,
    })),
  };
}
