import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { Cairo } from "next/font/google";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { settings } from "@/server/catalog";
import { getPreferences, getTranslation } from "@/server/preferences";
import { PreferencesProvider } from "@/components/Preferences";
import "../assets/tokens.css";
import "../assets/app.css";
import "../assets/motion.css";
import "../assets/home.css";
import "../assets/brand.css";
import "../assets/studio.css";
import "../assets/mobile.css";
import "../assets/sections.css";
import "../assets/typography.css";
import "../assets/navigation.css";
import "../assets/footer.css";
import "../assets/palette.css";
import "./migration.css";
import "../assets/refinement.css";
import "../assets/interface.css";
import "../assets/redesign.css";
const cairo = Cairo({
  subsets: ["arabic", "latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
  variable: "--font-cairo",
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
export async function generateMetadata(): Promise<Metadata> {
  const tr = await getTranslation();
  return {
    title: {
      default: "Demavio",
      template: "%s | Demavio",
    },
    description: tr(
      "استكشف المشاريع والتجارب، وصف احتياجك وراجع طلب التواصل مع الفريق.",
    ),
    icons: {
      icon: [
        { url: "/static/favicon.svg", type: "image/svg+xml" },
        { url: "/static/demavio-brand-mark.png", type: "image/png" },
      ],
    },
  };
}
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [site, { locale, theme }, tr] = await Promise.all([settings(), getPreferences(), getTranslation()]);
  return (
    <html
      lang={locale}
      dir={locale === "ar" ? "rtl" : "ltr"}
      data-theme={theme}
      data-scroll-behavior="smooth"
      className={cairo.variable}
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
