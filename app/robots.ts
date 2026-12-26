import type { MetadataRoute } from "next";
import { siteOrigin } from "@/server/seo";

export default function robots(): MetadataRoute.Robots {
  if (process.env.VERCEL_ENV === "preview") {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin/", "/api/", "/demos/", "/track/", "/contact/", "/assistant/"],
    },
    sitemap: siteOrigin + "/sitemap.xml",
  };
}
