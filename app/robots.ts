import type { MetadataRoute } from "next";
export const dynamic = "force-dynamic";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/api/", "/contact/", "/assistant/"],
    },
    sitemap:
      (process.env.PUBLIC_ORIGIN || "http://127.0.0.1:3000") + "/sitemap.xml",
  };
}
