"use client";
import { useLocale, useTranslation } from "@/components/Preferences";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icon";
import { PreferenceControls } from "./Preferences";
const links = [
  ["/", "الرئيسية", "spark"],
  ["/projects/", "المشاريع", "grid"],
  ["/assistant/", "مساعد الموقع", "chat"],
  ["/services/", "الخدمات", "code"],
];
export function Header({ name }: { name: string }) {
  const tr = useTranslation();
  const locale = useLocale();
  const brandName = locale === "ar" && name === "Demavio" ? "ديمافيو" : tr(name);
  const path = usePathname(),
    [open, setOpen] = useState(false),
    [mobile, setMobile] = useState(false),
    button = useRef<HTMLButtonElement>(null),
    header = useRef<HTMLElement>(null);
  useEffect(() => {
    const media = matchMedia("(max-width:900px)");
    const update = () => {
      setMobile(media.matches);
      setOpen(false);
    };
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
    <header className="header demavio-header" ref={header}>
      <div className="shell header-inner">
        <Link
          className="brand"
          href="/"
          aria-label={`${brandName} — ${tr("الرئيسية")}`}
        >
          <span className="brand-mark">
            <Image src="/static/demavio-brand-mark.png" alt="" width={56} height={56} />
          </span>
          <bdi className="brand-wordmark">{brandName}</bdi>
        </Link>
        <PreferenceControls />
        <button
          ref={button}
          className="button secondary small nav-toggle"
          hidden={!mobile}
          type="button"
          aria-controls="primary-navigation"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <Icon name="menu" />
          <span>{open ? tr("إغلاق القائمة") : tr("القائمة")}</span>
        </button>
        <nav
          id="primary-navigation"
          aria-label={tr("التنقل الرئيسي")}
          data-open={open ? "true" : "false"}
          hidden={mobile && !open}
          onBlur={(e) => {
            if (
              !e.currentTarget.contains(e.relatedTarget as Node) &&
              e.relatedTarget !== button.current
            )
              setOpen(false);
          }}
        >
          <div className="nav-links">
            {links.map(([url, label, icon]) => (
              <Link
                key={url}
                href={url}
                onClick={() => setOpen(false)}
                aria-current={
                  (url === "/" ? path === "/" : path.startsWith(url))
                    ? "page"
                    : undefined
                }
              >
                <Icon name={icon} />
                <span>{tr(label)}</span>
              </Link>
            ))}
          </div>
          <Link
            className="button nav-contact"
            href="/contact/"
            onClick={() => setOpen(false)}
            aria-current={path.startsWith("/contact") ? "page" : undefined}
          >
            {tr("تواصل مع الفريق")}
            <Icon name="arrow" />
          </Link>
        </nav>
      </div>
    </header>
  );
}
