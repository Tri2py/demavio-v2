import type { MetadataRoute } from "next";
import { projects } from "@/server/catalog";
export const dynamic = "force-dynamic";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.PUBLIC_ORIGIN || "http://127.0.0.1:3000";
  return [
    "",
    "projects/",
    "services/",
    "faq/",
    ...(await projects()).map((p) => `projects/${p.slug}/`),
  ].map((path) => ({ url: `${base}/${path}` }));
}
