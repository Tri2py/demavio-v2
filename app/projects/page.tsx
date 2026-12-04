import { getPreferences, localizedTaxonomies } from "@/server/preferences";
import { getTranslation } from "@/server/preferences";
import Link from "next/link";
import { search, projects, taxonomies, availability } from "@/server/catalog";
import { ProjectCard } from "@/components/Projects";
import { Icon } from "@/components/Icon";
export async function generateMetadata() {
  const tr = await getTranslation();
  return { title: tr("المشاريع") };
}
export default async function Catalog({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const tr = await getTranslation();
  const query = await searchParams,
    params = new URLSearchParams(
      Object.entries(query).filter(([, v]) => typeof v === "string") as [
        string,
        string,
      ][],
    ),
    page = await search(params, (await getPreferences()).locale),
    terms = await localizedTaxonomies();
  const catalogEmpty = page.count === 0 && (await projects()).length === 0;
  const filterLabels: Record<string,string> = {q:"البحث", business:"مجال النشاط", type:"نوع المشروع", platform:"المنصة", availability:"الإتاحة", technology:"التقنية", demo:"التجربة"};
  const activeFilters = Object.keys(filterLabels).filter(key => params.get(key));
  const withoutFilter = (key: string) => {
    const next = new URLSearchParams(params); next.delete(key); next.delete("page");
    return "/projects/" + (next.size ? "?" + next.toString() : "");
  };
  const pageUrl = (n: number) => {
    const p = new URLSearchParams(params);
    p.set("page", String(n));
    return "/projects/?" + p;
  };
  return (
    <>
      <section className="page-intro catalog-intro">
        <div>
          <span className="page-symbol">
            <Icon name="grid" />
          </span>
          <h1>{tr("اختر على أساس احتياجك")}</h1>
          <p>
            {tr(
              "استكشف المميزات الموجودة وافهم ما يحتاج تخصيصًا قبل اختيار المشروع.",
            )}
          </p>
        </div>
        <Link className="text-link" href="/assistant/">
          {tr("ساعدني في الاختيار")}
          <Icon name="chat" />
        </Link>
      </section>
      <form className="catalog-search-bar" action="/projects/" method="get" role="search">
        {["business", "type", "platform", "availability", "technology", "demo", "sort"].map(
          (k) => params.get(k) ? <input key={k} type="hidden" name={k} value={params.get(k)!} /> : null,
        )}
        <label className="visually-hidden" htmlFor="q">{tr("اسم المشروع أو المشكلة")}</label>
        <div className="search-box">
          <Icon name="search" />
          <input
            id="q"
            name="q"
            type="search"
            defaultValue={params.get("q") || ""}
            placeholder={tr("مثل: مبيعات، مخزون، مواعيد…")}
          />
          <button type="submit" className="button">{tr("ابحث")}</button>
        </div>
      </form>
      <details
        className="catalog-search-panel catalog-filter-panel"
        open={activeFilters.some((k) => k !== "q")}
      >
        <summary>
          <Icon name="filter" />
          <span>{tr("تصفية النتائج")}</span>
          {activeFilters.filter((k) => k !== "q").length > 0 && (
            <span className="badge">{activeFilters.filter((k) => k !== "q").length}</span>
          )}
        </summary>
      <form className="catalog-filters" action="/projects/" method="get">
        {params.get("q") && <input type="hidden" name="q" value={params.get("q")!} />}
        <div className="filter-grid">
          {[
            ["business", "business", tr("مجال النشاط")],
            ["type", "type", tr("نوع المشروع")],
            ["platform", "platform", tr("المنصة")],
          ].map(([key, kind, label]) => (
            <div className="field" key={key}>
              <label htmlFor={key}>{tr(label)}</label>
              <select id={key} name={key} defaultValue={params.get(key) || ""}>
                <option value="">{tr("الكل")}</option>
                {terms
                  .filter((t) => t.kind === kind)
                  .map((t) => (
                    <option key={t.id} value={t.slug}>
                      {tr(t.name)}
                    </option>
                  ))}
              </select>
            </div>
          ))}
          <div className="field">
            <label htmlFor="availability">{tr("الإتاحة")}</label>
            <select
              id="availability"
              name="availability"
              defaultValue={params.get("availability") || ""}
            >
              <option value="">{tr("الكل")}</option>
              {Object.entries(availability).map(([value, label]) => (
                <option key={value} value={value}>
                  {tr(label)}
                </option>
              ))}
            </select>
          </div>
        </div>
        <details
          className="advanced-filters"
          open={params.has("technology") || params.has("demo")}
        >
          <summary>
            <Icon name="filter" />
            {tr("خيارات إضافية")}
          </summary>
          <div className="advanced-grid">
            <div className="field">
              <label htmlFor="technology">{tr("التقنية")}</label>
              <select
                id="technology"
                name="technology"
                defaultValue={params.get("technology") || ""}
              >
                <option value="">{tr("الكل")}</option>
                {terms
                  .filter((t) => t.kind === "technology")
                  .map((t) => (
                    <option key={t.id} value={t.slug}>
                      {tr(t.name)}
                    </option>
                  ))}
              </select>
            </div>
            <div className="field">
              <label htmlFor="demo">{tr("التجربة")}</label>
              <select
                id="demo"
                name="demo"
                defaultValue={params.get("demo") || ""}
              >
                <option value="">{tr("الكل")}</option>
                <option value="yes">{tr("تجربة متاحة")}</option>
              </select>
            </div>
          </div>
        </details>
        <div className="filter-toolbar">
          <div className="field sort-field">
            <label htmlFor="sort">{tr("ترتيب النتائج")}</label>
            <select
              id="sort"
              name="sort"
              defaultValue={params.get("sort") || "featured"}
            >
              <option value="featured">{tr("اختيار الإدارة")}</option>
              <option value="newest">{tr("الأحدث")}</option>
              <option value="name">{tr("الاسم")}</option>
            </select>
          </div>
          <button type="submit" className="button secondary small">
            {tr("تطبيق الفلاتر")}
          </button>
          <Link href={params.get("q") ? `/projects/?q=${encodeURIComponent(params.get("q")!)}` : "/projects/"}>
            {tr("مسح الفلاتر")}
          </Link>
        </div>
      </form>
      </details>
      {activeFilters.length > 0 && <nav className="active-filters" aria-label={tr("الفلاتر المطبقة")}>
        {activeFilters.map(key => <Link key={key} href={withoutFilter(key)} aria-label={`${tr("إزالة الفلتر")}: ${tr(filterLabels[key])}`}>
          <span>{tr(filterLabels[key])}: {tr(terms.find(t => t.slug === params.get(key))?.name || (key === "availability" ? availability[params.get(key)!] : key === "demo" ? "تجربة متاحة" : params.get(key)!))}</span><span aria-hidden="true">×</span>
        </Link>)}
      </nav>}
      <section className="section catalog-results" aria-labelledby="catalog-results-title">
        <div className="results-heading">
          <h2 id="catalog-results-title">
            {tr(page.count)} {tr("مشروع")}
          </h2>
        </div>
        <div className="project-grid">
          {page.results.map((p) => (
            <ProjectCard key={p.id} project={p} />
          ))}
          {!page.count && (
            <div className="empty catalog-empty">
              <span className="empty-symbol"><Icon name="grid" /></span>
              <h2>{tr(catalogEmpty ? "لا توجد مشاريع منشورة حاليًا" : "لم نعثر على مشروع بهذا الوصف")}</h2>
              <p>{tr(catalogEmpty ? "يمكنك وصف احتياجك لنراجع معك فكرة حل مخصص." : "جرّب كلمة أقصر مثل «مبيعات» أو «مواعيد»، أو اسأل مساعد الموقع عن طريقة البحث.")}</p>
              <div className="empty-actions"><Link className="button" href="/assistant/">
                {tr("اسأل مساعد الموقع")}
              </Link>
              <Link className="button secondary" href="/contact/?kind=new_solution">{tr("اطلب حلًا جديدًا")}</Link></div>
            </div>
          )}
        </div>
        {page.pages > 1 && (
          <nav className="pagination" aria-label={tr("صفحات المشاريع")}>
            {page.page > 1 && (
              <Link href={pageUrl(page.page - 1)}>{tr("السابق")}</Link>
            )}
            <span>
              {tr(page.page)} / {tr(page.pages)}
            </span>
            {page.page < page.pages && (
              <Link href={pageUrl(page.page + 1)}>{tr("التالي")}</Link>
            )}
          </nav>
        )}
      </section>
    </>
  );
}
