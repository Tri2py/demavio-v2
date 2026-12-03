import { localizedProjects, localizedTaxonomies } from "@/server/preferences";
import { getTranslation } from "@/server/preferences";
import { notFound } from "next/navigation";
import Link from "next/link";
import { projects, settings } from "@/server/catalog";
import { ProjectVisual, MediaImage } from "@/components/Projects";
import { Icon } from "@/components/Icon";
import type { Row } from "@/server/db";
import { WhatsApp } from "@/components/WhatsApp";
import { ShareProject } from "@/components/ShareProject";
import { audit } from "@/server/security";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const tr = await getTranslation();
  const { slug } = await params,
    p = (await localizedProjects()).find((p) => p.slug === slug);
  return {
    title: tr(p?.name || "المشروع غير متاح"),
    description: p?.description ? tr(p.description).slice(0, 160) : undefined,
  };
}
export default async function Detail({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const tr = await getTranslation();
  const { slug } = await params,
    p = (await localizedProjects()).find((p) => p.slug === slug);
  if (!p) notFound();
  await audit("project_viewed", String(p.id));
  const contact = `/contact/?project=${p.id}`;
  return (
    <>
      <section className="page-intro">
        <Link href="/projects/">{tr("المشاريع")}</Link>
        <div className="detail-heading">
          <div>
            <span className="badge">{tr(p.availability_label)}</span>
            <h1>{tr(p.name)}</h1>
            <p>{tr(p.description)}</p>
            {!!p.fixture && (
              <p className="fixture-label">
                {tr("مثال تطوير — ليس عرضًا تجاريًا")}
              </p>
            )}
            <div className="detail-actions">
              {["ready", "customizable"].includes(p.availability) && (
                <Link className="button" href={contact + "&kind=purchase"}>
                  {tr("استفسر عن المشروع")}
                  <Icon name="arrow" />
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
                {tr("ناقش التخصيص أو حلًا مشابهًا")}
              </Link>
            </div>
            <ShareProject title={tr(p.name)} />
          </div>
          <ProjectVisual project={p} />
        </div>
      </section>
      <div className="detail-layout">
        <div>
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
                    <Icon name="check" />
                    <div>
                      <strong>{tr(f.name)}</strong>
                      <p>{tr(f.description)}</p>
                      {f.limitations && <p>{tr(f.limitations)}</p>}
                    </div>
                  </li>
                ))}
            </ul>
            <h2>{tr("تطوير مقترح")}</h2>
            <ul>
              {p.features
                .filter((f: Row) => !f.implemented)
                .map((f: Row) => (
                  <li key={f.id}>
                    {tr(f.name)} — {tr(f.description)}
                  </li>
                ))}
            </ul>
            <h3>{tr("القيود والمتطلبات")}</h3>
            <p className="plain-copy">{tr(p.limitations)}</p>
            <p>{tr(p.operating_requirements)}</p>
            <h3>{tr("المنصات")}</h3>
            <p>{p.platforms.map((t: Row) => tr(t.name)).join("، ")}</p>
            <h3>{tr("التقنيات")}</h3>
            <p>{p.technologies.map((t: Row) => tr(t.name)).join("، ")}</p>
            <h3>{tr("الأدوار")}</h3>
            <p>{tr(p.roles)}</p>
          </section>
          <section className="section info-panel">
            <h2>{tr("التجارب المتاحة")}</h2>
            {p.demos.length ? (
              p.demos.map((d: Row) => (
                <div key={d.id}>
                  <h3>{tr(d.platform)}</h3>
                  <p>{tr(d.description)}</p>
                  {d.available ? (
                    <Link className="button secondary" href={`/demos/${d.id}/`}>
                      {tr("عن التجربة")}
                      <Icon name="external" />
                    </Link>
                  ) : (
                    <p>{tr("غير متاحة حاليًا")}</p>
                  )}
                </div>
              ))
            ) : (
              <p>{tr("لا توجد تجربة منشورة لهذا المشروع.")}</p>
            )}
          </section>
          {p.media
            .filter((m: Row) => m.kind === "image")
            .map((m: Row) => (
              <MediaImage
                key={m.id}
                src={m.image ? "/media/" + m.image : m.url}
                alt={tr(m.alt)}
              />
            ))}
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
        <aside className="detail-sidebar">
          <div className="info-panel">
            <h2>{tr("تفاصيل العرض")}</h2>
            {[
              [tr("حقوق الاستخدام"), p.offer_rights],
              [tr("التركيب"), p.offer_installation],
              [tr("الاستضافة"), p.offer_hosting],
              [tr("الدعم"), p.offer_support],
              [tr("التحديثات"), p.offer_updates],
            ].map(([label, value]) => (
              <div key={label}>
                <h3>{tr(label)}</h3>
                <p>{tr(value || "يُراجع مع الفريق")}</p>
              </div>
            ))}
            <h3>{tr("السعر")}</h3>
            <p>
              {p.price !== null && ["fixed", "from"].includes(p.price_kind)
                ? `${p.price_kind === "from" ? tr("يبدأ من") : ""}${p.price} ${p.currency}`
                : tr("يُحدد بعد مراجعة نطاق العمل")}
            </p>
            <p>{tr(p.price_notes)}</p>
            <WhatsApp
              projectId={p.id}
              projectName={tr(p.name)}
              available={!!(await settings()).whatsapp_number}
            />
          </div>
        </aside>
      </div>
    </>
  );
}
