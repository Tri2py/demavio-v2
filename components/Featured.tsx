"use client";
import { useLocale, useTranslation } from "@/components/Preferences";

import { useState, useRef } from "react";
import Link from "next/link";
import { Icon } from "./Icon";
import type { Row } from "@/server/db";
export function Featured({ projects }: { projects: Row[] }) {
  const tr = useTranslation();
  const direction = useLocale() === "ar" ? 1 : -1;
  const [index, setIndex] = useState(0),
    touch = useRef<{ x: number; y: number } | null>(null);
  if (!projects.length)
    return (
      <div className="featured-stage empty">
        <p>{tr("ستظهر مشاريعنا هنا عند نشرها.")}</p>
        <Link className="button secondary" href="/contact/?kind=new_solution">{tr("اطلب حلًا جديدًا")}</Link>
      </div>
    );
  const p = projects[index],
    change = (n: number) => setIndex((n + projects.length) % projects.length);
  return (
    <section
      className="featured-stage"
      aria-label={tr("استكشف ما نبنيه")}
      onTouchStart={(e) => {
        touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }}
      onTouchEnd={(e) => {
        if (!touch.current) return;
        const dx = e.changedTouches[0].clientX - touch.current.x,
          dy = e.changedTouches[0].clientY - touch.current.y;
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5)
          change(index + (dx > 0 ? 1 : -1) * direction);
        touch.current = null;
      }}
    >
      <div className="featured-heading">
        <h2>{tr("استكشف ما نبنيه")}</h2>
        <div className="preview-controls">
          <button
            type="button"
            onClick={() => change(index - 1)}
            aria-label={tr("المشروع السابق")}
          >
            <Icon name="arrow" />
          </button>
          <button
            type="button"
            onClick={() => change(index + 1)}
            aria-label={tr("المشروع التالي")}
          >
            <Icon name="arrow" />
          </button>
        </div>
        <Link href="/projects/">
          {tr("كل المشاريع")}
          <Icon name="arrow" />
        </Link>
      </div>
      <div
        className="featured-project"
        id="featured-project"
        aria-live="polite"
      >
        <div className="capability-board">
          <div className="board-orbit" aria-hidden="true" />
          <span className="board-symbol">
            <Icon
              name={p.business_area.slug === "retail" ? "store" : "calendar"}
            />
          </span>
          <div className="board-heading">{tr(p.business_area.name)}</div>
          <div className="board-features">
            {p.features
              .filter((f: Row) => f.implemented)
              .slice(0, 3)
              .map((f: Row) => (
                <span key={f.id}>
                  <Icon name="check" />
                  {tr(f.name)}
                </span>
              ))}
          </div>
          <span className="board-caption">
            {tr("مخطط للمميزات المسجلة، وليس لقطة للتطبيق")}
          </span>
        </div>
        <div className="featured-body">
          <div className="meta">
            <span>{tr(p.business_area.name)}</span>
            <span className="badge">{tr(p.availability_label)}</span>
          </div>
          <h3>
            <Link href={p.url}>{tr(p.name)}</Link>
          </h3>
          <p>{tr(p.problem)}</p>
          {!!p.fixture && (
            <p className="fixture-label">
              {tr("مثال تطوير — ليس عرضًا تجاريًا")}
            </p>
          )}
          <div className="featured-links">
            <Link className="text-link" href={p.url}>
              {tr("اكتشف المشروع")}
              <Icon name="arrow" />
            </Link>
            {p.demos.some((d: Row) => d.available) && (
              <Link
                className="button secondary small"
                href={`/demos/${p.demos.find((d: Row) => d.available).id}/`}
              >
                {tr("عن التجربة")}
              </Link>
            )}
          </div>
        </div>
      </div>
      <div className="featured-switcher" aria-label={tr("اختيار مشروع مميز")}>
        {projects.map((item, i) => (
          <button
            type="button"
            className="featured-choice"
            key={item.id}
            aria-pressed={index === i}
            aria-controls="featured-project"
            onClick={() => setIndex(i)}
            onKeyDown={(e) => {
              const n =
                e.key === "ArrowLeft"
                  ? index + direction
                  : e.key === "ArrowRight"
                    ? index - direction
                    : e.key === "Home"
                      ? 0
                      : e.key === "End"
                        ? projects.length - 1
                        : null;
              if (n !== null) {
                e.preventDefault();
                change(n);
                const buttons =
                  e.currentTarget.parentElement?.querySelectorAll("button");
                buttons?.[(n + projects.length) % projects.length].focus();
              }
            }}
          >
            <span aria-hidden="true" />
            {tr(item.name)}
          </button>
        ))}
      </div>
    </section>
  );
}
