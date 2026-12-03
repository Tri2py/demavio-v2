import { getTranslation } from "@/server/preferences";
export default async function Loading() {
  const tr=await getTranslation();
  return <section className="page-loading" aria-busy="true" aria-label={tr("جارٍ تحميل الصفحة…")}>
    <div className="loading-message" role="status"><span className="wait-spinner" aria-hidden="true"/>{tr("جارٍ تحميل الصفحة…")}</div>
    <div className="loading-skeleton" aria-hidden="true"><span/><span/><div/></div>
  </section>;
}
