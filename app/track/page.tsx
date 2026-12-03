import { getTranslation } from "@/server/preferences";
import { TrackEnquiry } from "@/components/TrackEnquiry";
export async function generateMetadata() {
  const tr = await getTranslation();
  return {
    title: tr("متابعة طلبك"),
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}
export default async function TrackPage({
  searchParams,
}: {
  searchParams: Promise<{ reference?: string }>;
}) {
  const tr = await getTranslation(),
    query = await searchParams;
  return (
    <>
      <section className="page-intro">
        <h1>{tr("متابعة طلبك")}</h1>
        <p>
          {tr(
            "أدخل مرجع الطلب ووسيلة التواصل للاطلاع على آخر حالة مسجلة لدى الفريق.",
          )}
        </p>
      </section>
      <TrackEnquiry
        reference={
          typeof query.reference === "string"
            ? query.reference.slice(0, 30)
            : ""
        }
      />
    </>
  );
}
