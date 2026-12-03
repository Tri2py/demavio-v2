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
export async function projectRecord(
  p: Row,
  includePrivate = false,
): Promise<Row> {
  const terms = async (kind: string) =>
    await all(
      `SELECT t.id,t.name,t.slug,t.translations FROM platform_app_taxonomy t JOIN platform_app_project_${kind} r ON r.taxonomy_id=t.id WHERE r.project_id=?`,
      p.id,
    );
  const site = await settings();
  return {
    ...p,
    business_area: await one(
      "SELECT * FROM platform_app_taxonomy WHERE id=?",
      p.business_area_id,
    ),
    project_type: await one(
      "SELECT * FROM platform_app_taxonomy WHERE id=?",
      p.project_type_id,
    ),
    platforms: await terms("platforms"),
    technologies: await terms("technologies"),
    tags: await terms("tags"),
    features: await all(
      "SELECT * FROM platform_app_projectfeature WHERE project_id=?",
      p.id,
    ),
    media: await all(
      'SELECT * FROM platform_app_projectmedia WHERE project_id=? ORDER BY "order",id',
      p.id,
    ),
    demos: (
      await all(
        "SELECT * FROM platform_app_demoendpoint WHERE project_id=?",
        p.id,
      )
    ).map((d) => ({ ...d, available: demoUsable(d, site) })),
    downloads: await all(
      "SELECT * FROM platform_app_projectdownload WHERE project_id=?" +
        (includePrivate ? "" : " AND approved=1"),
      p.id,
    ),
    availability_label: availability[p.availability],
    url: `/projects/${p.slug}/`,
  };
}
export async function projects(includePrivate = false) {
  const where = includePrivate
    ? ""
    : `WHERE publication='published' ${process.env.DEMAVIO_SHOW_FIXTURES === "true" ? "" : "AND fixture=0"}`;
  return Promise.all(
    (
      await all(
        `SELECT * FROM platform_app_project ${where} ORDER BY featured_order,id`,
      )
    ).map((p) => projectRecord(p, includePrivate)),
  );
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
