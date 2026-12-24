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
export async function settings() {
  const site = await one("SELECT * FROM platform_app_sitesettings WHERE id=1");
  if (!site) throw new Error("Missing site settings");
  return site;
}
export async function taxonomies() {
  return await all(
    "SELECT id,kind,name,slug,translations FROM platform_app_taxonomy ORDER BY name,id",
  );
}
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
// Load each relation once per catalogue, keeping the project, media and approval order.
async function projectRecords(rows: Row[], includePrivate: boolean): Promise<Row[]> {
  if (!rows.length) return [];
  const ids = rows.map(row => row.id);
  const related = async (sql: string, omitProjectId = false) => {
    const grouped = new Map<number, Row[]>();
    for (const row of await all(sql, ids)) {
      const { project_id, ...term } = row;
      const group = grouped.get(project_id) ?? [];
      group.push(omitProjectId ? term : row);
      grouped.set(project_id, group);
    }
    return (id: number) => grouped.get(id) ?? [];
  };
  const terms = (kind: "platforms" | "technologies" | "tags") =>
    related(
      `SELECT r.project_id,t.id,t.name,t.slug,t.translations
       FROM platform_app_taxonomy t JOIN platform_app_project_${kind} r ON r.taxonomy_id=t.id
       WHERE r.project_id=ANY(?::bigint[]) ORDER BY r.id`,
      true,
    );
  const [site, taxonomy, platforms, technologies, tags] = await Promise.all([
    settings(), taxonomies(), terms("platforms"), terms("technologies"), terms("tags"),
  ]);
  const [features, media, demos, downloads] = await Promise.all([
    related("SELECT * FROM platform_app_projectfeature WHERE project_id=ANY(?::bigint[]) ORDER BY id"),
    related('SELECT * FROM platform_app_projectmedia WHERE project_id=ANY(?::bigint[]) ORDER BY "order",id'),
    related("SELECT * FROM platform_app_demoendpoint WHERE project_id=ANY(?::bigint[]) ORDER BY id"),
    related("SELECT * FROM platform_app_projectdownload WHERE project_id=ANY(?::bigint[])" +
      (includePrivate ? "" : " AND approved=1") + " ORDER BY id"),
  ]);
  const byId = new Map(taxonomy.map(t => [t.id, t]));
  return rows.map(p => ({
    ...p,
    business_area: byId.get(p.business_area_id),
    project_type: byId.get(p.project_type_id),
    platforms: platforms(p.id),
    technologies: technologies(p.id),
    tags: tags(p.id),
    features: features(p.id),
    media: media(p.id),
    demos: demos(p.id).map(d => ({ ...d, available: demoUsable(d, site) })),
    downloads: downloads(p.id),
    availability_label: availability[p.availability],
    url: `/projects/${p.slug}/`,
  }));
}

export async function projectRecord(p: Row, includePrivate = false) {
  return (await projectRecords([p], includePrivate))[0];
}

function publishedProjects() {
  return `WHERE publication='published' ${process.env.DEMAVIO_SHOW_FIXTURES === "true" ? "" : "AND fixture=0"}`;
}

export async function projectChoices(locale: Locale) {
  const rows = await all(
    `SELECT id,name,translations,availability FROM platform_app_project ${publishedProjects()} ORDER BY featured_order,id`,
  );
  return localizeContent(rows, locale).map(({ id, name, availability }) => ({ id, name, availability }));
}

export async function projects(includePrivate = false) {
  const rows = await all(
    `SELECT * FROM platform_app_project ${includePrivate ? "" : publishedProjects()} ORDER BY featured_order,id`,
  );
  return projectRecords(rows, includePrivate);
}

export async function featuredCards(locale: Locale) {
  const rows = await all(
    `SELECT id,slug,name,translations,problem,availability,business_area_id,project_type_id,offline_capable,fixture
     FROM platform_app_project ${publishedProjects()} ORDER BY featured_order,id LIMIT 3`,
  );
  if (!rows.length) return [];
  const ids = rows.map(p => p.id);
  const [taxonomy, features, media] = await Promise.all([
    taxonomies(),
    all("SELECT id,project_id,name,translations,implemented FROM platform_app_projectfeature WHERE project_id=ANY(?::bigint[]) ORDER BY id", ids),
    all('SELECT * FROM platform_app_projectmedia WHERE project_id=ANY(?::bigint[]) ORDER BY "order",id', ids),
  ]);
  return localizeContent<Row[]>(rows.map(p => ({
    ...p,
    url: `/projects/${p.slug}/`,
    business_area: taxonomy.find(t => t.id === p.business_area_id),
    project_type: taxonomy.find(t => t.id === p.project_type_id),
    features: features.filter(f => f.project_id === p.id),
    media: media.filter(m => m.project_id === p.id),
  })), locale);
}

export async function search(params: URLSearchParams, locale: Locale = "ar") {
  const english = translator("en");
  const q = (params.get("q") || "").trim().slice(0, 200).toLocaleLowerCase();
  let records = (await projects()).filter((p) =>
    q
      .split(/\s+/)
      .slice(0, 10)
      .every((word) =>
        `${p.name} ${p.description} ${p.problem} ${p.tags.map((t: Row) => t.name).join(" ")} ${english(p.name)} ${english(p.description)} ${english(p.problem)} ${p.features.map((f: Row) => english(f.name)).join(" ")} ${JSON.stringify(p.translations)} ${p.features.map((f: Row) => JSON.stringify(f.translations)).join(" ")}`
          .toLocaleLowerCase()
          .includes(word),
      ),
  );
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
