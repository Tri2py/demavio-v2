import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { settings } from "@/server/catalog";
import { getPreferences, getTranslation } from "@/server/preferences";
import { siteOrigin } from "@/server/seo";
import { PreferencesProvider } from "@/components/Preferences";
import "../assets/tokens.css";
import "../assets/app.css";
import "../assets/motion.css";
import "../assets/brand.css";
import "../assets/mobile.css";
import "../assets/sections.css";
import localFont from "next/font/local";
import "../assets/typography.css";
import "../assets/navigation.css";
import "../assets/footer.css";
import "../assets/palette.css";
import "./migration.css";
import "../assets/refinement.css";
import "../assets/interface.css";
import "../assets/redesign.css";
import "../assets/studio-ui.css";
import "../assets/task-pages.css";

// Preload only the two variable faces used above the fold.
const latin = localFont({
  src: "../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2",
  variable: "--dm-latin", weight: "100 1000", display: "swap", adjustFontFallback: false,
});
const arabic = localFont({
  src: "../node_modules/@fontsource-variable/noto-sans-arabic/files/noto-sans-arabic-arabic-wght-normal.woff2",
  variable: "--dm-arabic", weight: "100 900", display: "swap", adjustFontFallback: false,
});

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const viewport: Viewport = {
  colorScheme: "dark light",
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#07111a" },
    { media: "(prefers-color-scheme: light)", color: "#f3f8fc" },
  ],
};
export const metadata: Metadata = {
  metadataBase: new URL(siteOrigin),
  title: { default: "Demavio", template: "%s | Demavio" },
  // Only our public landing, catalogue and approved content pages opt in.
  robots: { index: false, follow: false },
  icons: {
    icon: [
      { url: "/static/favicon.svg", type: "image/svg+xml" },
      { url: "/static/demavio-mark-256.webp", type: "image/webp" },
    ],
  },
};
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [site, { locale, theme }, tr] = await Promise.all([settings(), getPreferences(), getTranslation()]);
  return (
    <html
      className={`${latin.variable} ${arabic.variable}`}
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-theme={theme}
      data-scroll-behavior="smooth"
      style={{"--brand-color":site.primary_color,"--ui-accent":site.primary_color,"--ui-accent-fg":accentForeground(site.primary_color)} as CSSProperties}
    >
      <body>
        <PreferencesProvider locale={locale} theme={theme}>
          <a className="skip" href="#main">
            {tr("انتقل إلى المحتوى")}
          </a>
          <Header name={site.name} />
          <main id="main" className="shell" tabIndex={-1}>
            {children}
          </main>
          <Footer name={site.name} />
        </PreferencesProvider>
      </body>
    </html>
  );
}
function accentForeground(color:string){const rgb=[1,3,5].map(n=>parseInt(color.slice(n,n+2),16)/255).map(c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4);const luminance=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];return luminance>.179?"#10151e":"#ffffff";}
