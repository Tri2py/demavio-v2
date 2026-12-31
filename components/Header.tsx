"use client";
import { useLocale, useTranslation } from "@/components/Preferences";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { PreferenceControls } from "./Preferences";
const links = [
  ["/", "الرئيسية"],
  ["/services/", "الخدمات"],
  ["/projects/", "المشاريع"],
  ["/assistant/", "مساعد الموقع"],
  ["/track/", "تتبّع الطلب"],
];
export function Header({ name }: { name: string }) {
  const tr = useTranslation();
  const locale = useLocale();
  const brandName = locale === "ar" && name === "Demavio" ? "ديمافيو" : tr(name);
  const path = usePathname(),
    [open, setOpen] = useState(false),
    button = useRef<HTMLButtonElement>(null),
    header = useRef<HTMLElement>(null);
  useEffect(() => {
    const media = matchMedia("(max-width:68rem)");
    const update = () => setOpen(false);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    setOpen(false);
  }, [path]);
  useEffect(() => {
    function close(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    }
    function outside(e: PointerEvent) {
      if (!header.current?.contains(e.target as Node)) setOpen(false);
    }
    if (open) {
      document.addEventListener("keydown", close);
      document.addEventListener("pointerdown", outside);
    }
    return () => {
      document.removeEventListener("keydown", close);
      document.removeEventListener("pointerdown", outside);
    };
  }, [open]);
  return (
    <header
      className="header demavio-header"
      ref={header}
      onBlur={event => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setOpen(false);
      }}
    >
      <div className="shell header-inner">
        <Link
          className="brand"
          href="/"
          aria-label={`${brandName} — ${tr("الرئيسية")}`}
        >
          <span className="brand-mark">
            <Image unoptimized src="/static/demavio-mark-256.webp" alt="" width={56} height={56} loading="eager" />
          </span>
          <bdi className="brand-wordmark">{brandName}</bdi>
        </Link>
        <PreferenceControls />
        <button
          ref={button}
          className="button secondary small nav-toggle"
          type="button"
          aria-controls="primary-navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Icon name={open ? "close" : "menu"} />
          <span>{open ? tr("إغلاق") : tr("القائمة")}</span>
        </button>
        <nav
          id="primary-navigation"
          aria-label={tr("التنقل الرئيسي")}
          data-open={open ? "true" : "false"}
        >
          <div className="nav-links">
            {links.map(([url, label]) => (
              <Link
                key={url}
                prefetch={false}
                href={url}
                onClick={() => setOpen(false)}
                aria-current={
                  (url === "/" ? path === "/" : path.startsWith(url))
                    ? "page"
                    : undefined
                }
              >
                <span>{tr(label)}</span>
              </Link>
            ))}
          </div>
          <Link
            className="button nav-contact"
            href="/contact/"
            prefetch={false}
            onClick={() => setOpen(false)}
            aria-current={path.startsWith("/contact") ? "page" : undefined}
          >
            {tr("تواصل مع الفريق")}
          </Link>
        </nav>
      </div>
    </header>
  );
}
