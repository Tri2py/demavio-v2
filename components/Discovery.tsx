import type { Row } from "@/server/db";
import { brandImage, excerpt, siteOrigin } from "@/server/seo";
import { getPreferences } from "@/server/preferences";
import { translator } from "@/server/translations";
import { services } from "./services";

const home = siteOrigin + "/";
const organization = {
  "@type": "Organization",
  "@id": home + "#organization",
  name: "Demavio",
  alternateName: "ديمافيو",
  url: home,
  logo: brandImage,
};

function StructuredData({ nodes }: { nodes: object[] }) {
  // Project copy can be edited by the team. Keep it inside the JSON script.
  const data = JSON.stringify({ "@context": "https://schema.org", "@graph": nodes });
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: data.replace(/</g, "\\u003c") }}
    />
  );
}

export function HomeDiscovery() {
  return (
    <StructuredData nodes={[
      organization,
      {
        "@type": "WebSite",
        "@id": home + "#website",
        name: organization.name,
        alternateName: organization.alternateName,
        url: home,
        inLanguage: ["ar", "en"],
        publisher: { "@id": organization["@id"] },
      },
    ]} />
  );
}

export async function ServicesDiscovery() {
  const { locale } = await getPreferences();
  const tr = translator(locale);
  const url = home + "services/";
  return (
    <StructuredData nodes={[
      organization,
      {
        "@type": "CollectionPage",
        name: tr("خدماتنا الهندسية"),
        url,
        inLanguage: locale,
        mainEntity: {
          "@type": "ItemList",
          itemListElement: services.map((service, i) => ({
            "@type": "ListItem",
            position: i + 1,
            item: {
              "@type": "Service",
              "@id": url + "#" + service.id,
              name: tr(service.title),
              description: tr(service.body),
              provider: { "@id": organization["@id"] },
            },
          })),
        },
      },
    ]} />
  );
}

export async function CatalogueDiscovery({ projects }: { projects: Row[] }) {
  const items = projects.filter(p => !p.fixture);
  if (!items.length) return null;
  const { locale } = await getPreferences();
  const tr = translator(locale);
  return (
    <StructuredData nodes={[{
      "@type": "CollectionPage",
      name: tr("المشاريع"),
      url: home + "projects/",
      inLanguage: locale,
      mainEntity: {
        "@type": "ItemList",
        itemListElement: items.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          name: tr(p.name),
          url: siteOrigin + p.url,
        })),
      },
    }]} />
  );
}

export async function ProjectDiscovery({ project: p }: { project: Row }) {
  const tr = translator((await getPreferences()).locale);
  const name = tr(p.name);
  const url = siteOrigin + p.url;
  const features = p.features.filter((f: Row) => f.implemented).map((f: Row) => tr(f.name));
  return (
    <StructuredData nodes={[
      {
        "@type": "SoftwareApplication",
        name,
        url,
        description: excerpt(tr(p.description || p.problem || p.name)),
        featureList: features.length ? features : undefined,
        creator: organization,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: tr("الرئيسية"), item: home },
          { "@type": "ListItem", position: 2, name: tr("المشاريع"), item: home + "projects/" },
          { "@type": "ListItem", position: 3, name, item: url },
        ],
      },
    ]} />
  );
}
