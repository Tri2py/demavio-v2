import { localizedProjects, localizedTaxonomies } from "@/server/preferences";
import { getTranslation } from "@/server/preferences";
import Link from "next/link";
import { notFound } from "next/navigation";
import { projects } from "@/server/catalog";
import type { Row } from "@/server/db";
export async function generateMetadata() {
  const tr = await getTranslation();
  return { title: tr("قبل بدء التجربة") };
}
export default async function Demo({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const tr = await getTranslation();
  const { id } = await params,
    p = (await localizedProjects()).find((p) =>
      p.demos.some((d: Row) => d.id === Number(id)),
    ),
    d = p?.demos.find((d: Row) => d.id === Number(id));
  if (!p || !d) notFound();
  const video = p.media.find((m: Row) => m.kind === "video" && m.url);
  const kindLabels: Record<string, string> = {
    representation: "تمثيل تجريبي محدود",
    video: "فيديو توضيحي",
    live: "تطبيق ويب تفاعلي",
    install: "نسخة تجريبية للتثبيت",
  };
  return (
    <section className="page-intro prose">
      <Link href={p.url}>{tr("العودة إلى تفاصيل المشروع")}</Link>
      <h1>{tr("قبل بدء التجربة")}</h1>
      <h2>{tr(p.name)}</h2>
      <dl>
        <dt>{tr("نوع التجربة")}</dt>
        <dd>{tr(kindLabels[d.kind] || "تجربة خارجية")}</dd>
        <dt>{tr("المنصة")}</dt>
        <dd>{tr(d.platform)}</dd>
        <dt>{tr("الأدوار")}</dt>
        <dd>{tr(d.roles)}</dd>
        <dt>{tr("ما يمكنك تجربته")}</dt>
        <dd>{tr(d.description)}</dd>
      </dl>
      <p className="notice">
        {tr("استخدم بيانات غير حقيقية فقط.")}{" "}
        {d.local_fixture
          ? tr("هذا تمثيل محلي محدود، وليس التطبيق الكامل.")
          : tr("التجربة مستقلة عن المنصة؛ لا نتتبع نشاطك داخلها.")}
      </p>
      <p>{tr(d.cleanup_policy)}</p>
      {d.available ? (
        <form
          action={`/demos/${d.id}/launch/`}
          method="post"
          target="_blank"
          rel="noopener"
        >
          <button type="submit">{tr(d.kind === "video" ? "شاهد الفيديو في تبويب جديد" : "افتح التجربة في تبويب جديد")}</button>
        </form>
      ) : (
        <p className="notice">{tr("التجربة غير متاحة حاليًا.")}</p>
      )}
      {!d.available && video && (
        <p><Link href={p.url}>{tr("شاهد الفيديو في تفاصيل المشروع")}</Link></p>
      )}
      <p>
        <Link className="button secondary" href={`/contact/?project=${p.id}&kind=${["showcase", "development"].includes(p.availability) ? "new_solution" : "general"}`}>
          {tr("استفسر عن المشروع أو اطلب حلًا مشابهًا")}
        </Link>
      </p>
      <p>
        <Link href="/demo-terms/">{tr("شروط التجربة")}</Link>
      </p>
    </section>
  );
}
