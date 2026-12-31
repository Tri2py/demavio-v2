import { getTranslation } from "@/server/preferences";
import { PageHero } from "@/components/PageHero";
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
      <PageHero
        title={tr("متابعة طلبك")}
        lead={tr("أدخل مرجع الطلب ووسيلة التواصل لعرض تفاصيل طلبك المحفوظ وتحديثاته.")}
        art="repair"
      />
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
