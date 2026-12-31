import { getPreferences, getTranslation, localizedProject } from "@/server/preferences";
import { pageMetadata, siteOrigin } from "@/server/seo";
import { ProjectDiscovery } from "@/components/Discovery";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Row } from "@/server/db";
import { ProjectPicture } from "@/components/Projects";
import { projectCardData } from "@/server/catalog";
import { Icon } from "@/components/Icon";
import { ShareProject } from "@/components/ShareProject";
import { audit } from "@/server/security";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const p = await localizedProject(slug);
  if (!p) notFound();
  if (p.fixture) return { title: (await getTranslation())(p.name) };
  const cover = p.media.find((m: Row) => m.kind === "image" && m.image);
  return pageMetadata({
    path: p.url,
    title: p.name,
    description: p.description || p.problem || p.name,
    image: cover ? siteOrigin + "/media/" + cover.image : undefined,
  });
}
export default async function Detail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const tr = await getTranslation();
  const { slug } = await params,
    p = await localizedProject(slug);
  if (!p) notFound();
  await audit("project_viewed", String(p.id));
  const livePreviews = p.demos.filter(
    (demo: Row) => demo.kind === "live" && demo.available,
  );
  const proposedFeatures = p.features.filter((feature: Row) => !feature.implemented);
  const separator = (await getPreferences()).locale === "ar" ? "، " : ", ";
  const contact = `/contact/?project=${p.id}`;
  return (
    <>
      <section className="project-hero bleed on-dark">
        <div className="wrap">
          <div className="page-hero-copy">
            <Link className="back-link" href="/projects/"><Icon name="back" flip />{tr("كل المشاريع")}</Link>
            <h1>{tr(p.name)}</h1>
            <p>{tr(p.description)}</p>
            {!!p.fixture && (
              <p className="fixture-label">
                {tr("مثال تطوير — ليس عرضًا تجاريًا")}
              </p>
            )}
            <div className="detail-actions">
              {livePreviews.map((demo: Row) => (
                <Link key={demo.id} className="button" href={`/demos/${demo.id}/`}>
                  {tr("افتح المعاينة الحية")}
                  {livePreviews.length > 1 && ` · ${tr(demo.platform)}`}
                </Link>
              ))}
              {["ready", "customizable"].includes(p.availability) && (
                <Link className={livePreviews.length ? "button secondary" : "button"} href={contact + "&kind=purchase"}>
                  {tr("استفسر عن المشروع")}
                </Link>
              )}
              <Link
                className="button secondary"
                href={
                  contact +
                  "&kind=" +
                  (["ready", "customizable"].includes(p.availability)
                    ? "customization"
                    : "new_solution")
                }
              >
                {tr(["ready", "customizable"].includes(p.availability) ? "تخصيص المشروع" : "اطلب حلًا مشابهًا")}
              </Link>
              <ShareProject title={tr(p.name)} />
            </div>
          </div>
          <ProjectPicture project={projectCardData(p)} priority />
        </div>
      </section>
      <div className="project-detail-content">
        <section className="section info-panel">
          <h2>{tr("المشكلة التي يعالجها")}</h2>
          <p>{tr(p.problem)}</p>
          <h3>{tr("لمن يناسب؟")}</h3>
          <p>{tr(p.audience)}</p>
          {p.story && <p className="plain-copy">{tr(p.story)}</p>}
        </section>
        <section className="section info-panel">
          <h2>{tr("المميزات المنفذة")}</h2>
          <ul className="feature-list">
            {p.features
              .filter((f: Row) => f.implemented)
              .map((f: Row) => (
                <li key={f.id}>
                  <div>
                    <strong>{tr(f.name)}</strong>
                    {f.description && <p>{tr(f.description)}</p>}
                    {f.limitations && <p>{tr(f.limitations)}</p>}
                  </div>
                </li>
              ))}
          </ul>
          {proposedFeatures.length > 0 && (
            <>
              <h3>{tr("تطوير مقترح")}</h3>
              <ul>
                {proposedFeatures.map((f: Row) => (
                  <li key={f.id}>{tr(f.name)} — {tr(f.description)}</li>
                ))}
              </ul>
            </>
          )}
        </section>
        <section className="section info-panel">
          <h2>{tr("القيود والمتطلبات")}</h2>
          <p className="plain-copy">{tr(p.limitations)}</p>
          <p>{tr(p.operating_requirements)}</p>
          <dl className="project-specs">
            <div>
              <dt>{tr("المنصات")}</dt>
              <dd>{p.platforms.map((t: Row) => tr(t.name)).join(separator)}</dd>
            </div>
            <div>
              <dt>{tr("التقنيات")}</dt>
              <dd>{p.technologies.map((t: Row) => tr(t.name)).join(separator)}</dd>
            </div>
            <div>
              <dt>{tr("الأدوار")}</dt>
              <dd>{tr(p.roles)}</dd>
            </div>
          </dl>
        </section>
        {p.media
          .filter((m: Row) => m.kind === "video")
          .map((m: Row) => (
            <figure key={m.id} className="info-panel">
              {m.image || /\.(mp4|webm)(?:\?|$)/i.test(m.url) ? (
                <video
                  controls
                  preload="metadata"
                  className="project-detail-media"
                  src={m.image ? `/media/${m.image}` : m.url}
                  aria-label={tr(m.alt)}
                />
              ) : /^https:\/\//i.test(m.url) ? (
                <a href={m.url} target="_blank" rel="noopener noreferrer">
                  {tr("مشاهدة الفيديو")}
                </a>
              ) : null}
              <figcaption>{tr(m.alt)}</figcaption>
            </figure>
          ))}
        {p.downloads.filter((d: Row) => /^https:\/\//i.test(d.url)).length > 0 && (
          <section className="section">
            <h2>{tr("تنزيلات عامة معتمدة")}</h2>
            {p.downloads
              .filter((d: Row) => /^https:\/\//i.test(d.url))
              .map((d: Row) => (
              <p key={d.id}>
                <a href={d.url} target="_blank" rel="noopener noreferrer">
                  {tr(d.label)}
                </a>
              </p>
            ))}
          </section>
        )}
      </div>
      {!p.fixture && <ProjectDiscovery project={p} />}
    </>
  );
}
