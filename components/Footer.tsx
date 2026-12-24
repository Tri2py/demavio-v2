"use client";

import { useLocale, useTranslation } from "@/components/Preferences";
import Link from "next/link";
import Image from "next/image";
export function Footer({ name }: { name: string }) {
  const tr = useTranslation();
  const locale = useLocale();
  const brandName = locale === "ar" && name === "Demavio" ? "ديمافيو" : tr(name);
  return (
    <footer className="site-footer">
      <div className="shell">
        <div className="site-footer-main">
          <div className="site-footer-brand">
            <Link className="site-footer-logo" href="/">
              <Image
                src="/static/demavio-brand-mark.png"
                alt=""
                width={56}
                height={56}
              />
              <bdi>{brandName}</bdi>
            </Link>
            <p>{tr("نقرّب المسافة بين احتياجك والحل المناسب.")}</p>
          </div>
          <div className="site-footer-navigation">
            <nav aria-label={tr("استكشف")}>
              <h2>{tr("استكشف")}</h2>
              <Link href="/projects/">{tr("المشاريع")}</Link>
              <Link href="/assistant/">{tr("مساعد الموقع")}</Link>
              <Link href="/services/">{tr("الخدمات")}</Link>
              <Link href="/#about">{tr("فريقنا")}</Link>
            </nav>
            <nav aria-label={tr("روابط مفيدة")}>
              <h2>{tr("روابط مفيدة")}</h2>
              <Link href="/track/">{tr("متابعة طلبك")}</Link>
              <Link href="/faq/">{tr("الأسئلة الشائعة")}</Link>
              <Link href="/demo-terms/">{tr("شروط التجربة")}</Link>
              <Link href="/privacy/">{tr("الخصوصية")}</Link>
            </nav>
          </div>
          <div id="contact" className="site-footer-connect">
            <h2>{tr("عندك فكرة؟ لنحكِ عنها.")}</h2>
            <p>{tr("صف احتياجك، ونراجع معك الخطوة المناسبة.")}</p>
            <Link href="/contact/">
              {tr("تواصل مع الفريق")}
            </Link>
            <nav className="studio-social" aria-label={tr("تابعنا")}>
              <a href="https://instagram.com/demavio">Instagram</a>
              <a href="https://facebook.com/demavio">Facebook</a>
              <a href="https://linkedin.com/company/demavio">LinkedIn</a>
            </nav>
          </div>
        </div>
        <div className="site-footer-legal">
          <span>
            © {new Date().getFullYear()} <bdi>{brandName}</bdi>
          </span>
          <Link href="/admin/">{tr("إدارة المنصة")}</Link>
          <a className="footer-top" href="#main">
            {tr("إلى أعلى الصفحة")}
          </a>
        </div>
      </div>
    </footer>
  );
}
