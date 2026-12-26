import type { MetadataRoute } from "next";
import { all } from "@/server/db";
import { siteOrigin } from "@/server/seo";

export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // One lightweight query, without loading demos, media or other project relations.
  const pages = await all(
    `SELECT '/projects/' || slug || '/' AS path, updated_at
       FROM platform_app_project WHERE publication='published' AND fixture=0
     UNION ALL
     SELECT '/' || slug || '/', updated_at FROM platform_app_contentpage
       WHERE approved=1 AND slug IN ('faq','privacy','demo-terms')
     ORDER BY path`,
  );
  return [
    { url: siteOrigin + "/" },
    { url: siteOrigin + "/services/" },
    { url: siteOrigin + "/projects/" },
    ...pages.map(page => ({ url: siteOrigin + page.path, lastModified: page.updated_at })),
  ];
}
