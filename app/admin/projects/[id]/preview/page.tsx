import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { currentStaff, authorizeStaff } from "@/server/auth";
import { one } from "@/server/db";
import { projectRecord } from "@/server/catalog";
import { getTranslation, getPreferences } from "@/server/preferences";
import { localizeContent } from "@/server/content";
import { ProjectVisual } from "@/components/Projects";
import type { Row } from "@/server/db";
export const metadata = { robots: { index: false, follow: false } };
export default async function Preview({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await currentStaff(
    (await cookies()).get("demavio_session")?.value,
  );
  if (!user) redirect("/admin/login/");
  authorizeStaff(user, ["administrator", "editor"]);
  const { id } = await params;
  if (!/^[1-9][0-9]*$/.test(id) || !Number.isSafeInteger(Number(id)))
    notFound();
  const row = await one(
    "SELECT * FROM platform_app_project WHERE id=?",
    Number(id),
  );
  if (!row) notFound();
  const p = localizeContent(
      await projectRecord(row, true),
      (await getPreferences()).locale,
    ),
    tr = await getTranslation();
  return (
    <>
      <section className="page-intro">
        <Link href="/admin/">{tr("العودة")}</Link>
        <p className="notice">
          {tr("معاينة خاصة للفريق. لا تنشر المشروع ولا تفعّل التجارب.")}
        </p>
        <h1>{tr(p.name)}</h1>
        <p>{tr(p.description)}</p>
      </section>
      <div className="detail-layout">
        <div>
          <ProjectVisual project={p} />
          <section className="info-panel">
            <h2>{tr("المشكلة")}</h2>
            <p>{tr(p.problem)}</p>
            <h3>{tr("الجمهور")}</h3>
            <p>{tr(p.audience)}</p>
            <p className="plain-copy">{tr(p.story)}</p>
          </section>
          <section className="info-panel">
            <h2>{tr("المميزات")}</h2>
            {p.features.map((f: Row) => (
              <div key={f.id}>
                <h3>
                  {tr(f.name)} —{" "}
                  {tr(f.implemented ? "ميزة منفذة" : "تطوير مقترح")}
                </h3>
                <p>{tr(f.description)}</p>
                <p>{tr(f.limitations)}</p>
              </div>
            ))}
          </section>
          <section className="info-panel">
            <h2>{tr("الصور والفيديو")}</h2>
            {p.media.map((m: Row) =>
              m.kind === "image" ? (
                <img
                  className="project-detail-media"
                  key={m.id}
                  src={m.image ? `/media/${m.image}` : m.url}
                  alt={tr(m.alt)}
                />
              ) : (
                <p key={m.id}>
                  <a
                    target="_blank"
                    rel="noopener noreferrer"
                    href={m.image ? `/media/${m.image}` : m.url}
                  >
                    {tr(m.alt)}
                  </a>
                </p>
              ),
            )}
          </section>
        </div>
        <aside className="info-panel">
          <h2>{tr("تفاصيل العرض")}</h2>
          {[
            "offer_rights",
            "offer_installation",
            "offer_hosting",
            "offer_support",
            "offer_updates",
            "operating_requirements",
            "roles",
            "limitations",
          ].map((key) => (
            <p key={key}>{tr(p[key])}</p>
          ))}
          <p>{p.publication}</p>
          <p>
            {p.demos.length} {tr("إدارة التجارب")}
          </p>
        </aside>
      </div>
    </>
  );
}
