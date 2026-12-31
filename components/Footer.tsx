"use client";

import { useLocale, useTranslation } from "@/components/Preferences";
import Link from "next/link";
import { Icon } from "./Icon";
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
            <Link prefetch={false} className="site-footer-logo" href="/">
              <Image
                unoptimized
                src="/static/demavio-mark-256.webp"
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
              <Link prefetch={false} href="/projects/">{tr("المشاريع")}</Link>
              <Link prefetch={false} href="/assistant/">{tr("مساعد الموقع")}</Link>
              <Link prefetch={false} href="/services/">{tr("الخدمات")}</Link>
              <Link prefetch={false} href="/#about">{tr("فريقنا")}</Link>
            </nav>
            <nav aria-label={tr("روابط مفيدة")}>
              <h2>{tr("روابط مفيدة")}</h2>
              <Link prefetch={false} href="/track/">{tr("متابعة طلبك")}</Link>
              <Link prefetch={false} href="/faq/">{tr("الأسئلة الشائعة")}</Link>
              <Link prefetch={false} href="/demo-terms/">{tr("شروط التجربة")}</Link>
              <Link prefetch={false} href="/privacy/">{tr("الخصوصية")}</Link>
            </nav>
          </div>
          <div id="contact" className="site-footer-connect">
            <h2>{tr("عندك فكرة؟ لنحكِ عنها.")}</h2>
            <p>{tr("صف احتياجك، ونراجع معك الخطوة المناسبة.")}</p>
            <Link prefetch={false} href="/contact/">
              {tr("تواصل مع الفريق")}
            </Link>
            <nav className="studio-social" aria-label={tr("تابعنا")}>
              <a href="https://instagram.com/demavio"><Icon name="instagram" />Instagram</a>
              <a href="https://facebook.com/demavio"><Icon name="facebook" />Facebook</a>
              <a href="https://linkedin.com/company/demavio"><Icon name="linkedin" />LinkedIn</a>
            </nav>
          </div>
        </div>
        <div className="site-footer-legal">
          <span>
            © {new Date().getFullYear()} <bdi>{brandName}</bdi>
          </span>
          <Link prefetch={false} href="/admin/">{tr("إدارة المنصة")}</Link>
          <a className="footer-top" href="#main">
            <Icon name="up" />{tr("إلى أعلى الصفحة")}
          </a>
        </div>
      </div>
    </footer>
  );
}
