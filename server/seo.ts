import type { Metadata } from "next";
import { getPreferences } from "./preferences";
import { translator } from "./translations";

// PUBLIC_ORIGIN also points to local and staging servers. Never advertise those URLs.
export const siteOrigin = "https://demavio-v2.vercel.app";
export const brandImage = siteOrigin + "/static/demavio-brand-mark.png";

const shareImage = siteOrigin + "/static/scenes/share.jpg";

export function excerpt(value: string) {
  const text = value.replace(/\s+/g, " ").trim();
  if (text.length <= 160) return text;
  return text.slice(0, 159).replace(/[\uD800-\uDBFF]$/, "").replace(/\s+\S*$/, "") + "…";
}

export async function pageMetadata({
  path,
  title,
  description,
  index = true,
  image,
}: {
  path: string;
  title: string;
  description: string;
  index?: boolean;
  image?: string;
}): Promise<Metadata> {
  const { locale } = await getPreferences();
  const tr = translator(locale);
  const name = tr(title);
  const summary = excerpt(tr(description));
  const url = siteOrigin + path;
  const social = {
    title: name + " | Demavio",
    description: summary,
    images: [image || shareImage],
  };
  return {
    // The root layout's title template applies only to its child segments.
    title: path === "/" ? social.title : name,
    description: summary,
    // Both languages share the same URL. The language preference lives in a cookie.
    alternates: { canonical: url },
    robots: { index: index && process.env.VERCEL_ENV !== "preview", follow: true },
    openGraph: { ...social, type: "website", siteName: "Demavio", url, locale },
    twitter: { ...social, card: "summary_large_image" },
  };
}

export async function homeMetadata() {
  const { locale } = await getPreferences();
  return pageMetadata({
    path: "/",
    title: locale === "en"
      ? "Web, mobile and custom software development"
      : "تطوير المواقع وتطبيقات الموبايل والأنظمة المخصصة",
    description: locale === "en"
      ? "Explore Demavio’s software projects, try available demos and request web, mobile, interface design or custom development services."
      : "استكشف مشاريع ديمافيو وجرّب المعاينات المتاحة، واطلب تطوير موقع أو تطبيق موبايل أو تصميم واجهة أو تخصيص نظام يناسب عملك.",
  });
}
