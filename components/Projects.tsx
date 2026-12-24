"use client";

import { useTheme, useTranslation } from "@/components/Preferences";
import Link from "next/link";
import { Icon } from "./Icon";
import type { Row } from "@/server/db";
import { useEffect, useState } from "react";
function themeImageSrc(src: string, theme: "light" | "dark") {
  // Only the six bundled demos have pre-sized card images. Uploaded media keeps its original URL.
  const path = /^\/media\/uploads\/preview-(clinic-booking|kitchen-orders|membership-hub|pos-fast|repair-desk|warehouse-sync)\.jpg$/.test(src)
    ? src.replace("/media/uploads/", "/static/project-cards/")
    : src;
  return theme === "light" && /^\/media\/uploads\/preview-[^/]+\.jpg$/.test(src)
    ? path.replace(/\.jpg$/, "-light.jpg")
    : path;
}

function useProjectImageSource(src: string) {
  const preferred = themeImageSrc(src, useTheme());
  const [displayed, setDisplayed] = useState({ original: src, url: preferred });
  const visible = displayed.original === src ? displayed.url : preferred;

  useEffect(() => {
    if (preferred === visible) return;

    const nextImage = new Image();
    nextImage.src = preferred;
    let current = true;

    // Keep the current image visible until its replacement is ready to paint.
    nextImage.decode().then(
      () => {
        if (current) setDisplayed({ original: src, url: preferred });
      },
      () => {},
    );

    return () => {
      current = false;
    };
  }, [preferred, src, visible]);

  return visible;
}

export function ProjectVisual({ project: p }: { project: Row }) {
  const tr = useTranslation();
  const [failed, setFailed] = useState<string[]>([]);
  const cover = p.media.find(
    (m: Row) => m.kind === "image" && (m.image || m.url),
  );
  const baseSource = cover
    ? cover.image
      ? "/media/" + cover.image
      : cover.url
    : "";
  const thumbnail = useProjectImageSource(baseSource);
  const source = failed.includes(thumbnail)
    ? thumbnail.replace("/static/project-cards/", "/media/uploads/")
    : thumbnail;
  return (
    <div
      className={`story-visual story-${p.business_area.slug}${p.offline_capable ? " story-offline" : ""}`}
    >
      {cover && !failed.includes(source) ? (
        <img
          className="story-cover"
          src={source}
          alt={tr(cover.alt)}
          onError={() => setFailed(previous => [...previous, source])}
          width="680"
          height="480"
          loading="lazy"
        />
      ) : (
        <>
          <div className="story-blueprint" aria-hidden="true">
            <i />
            <i />
            <i />
          </div>
          <div className="story-window">
            <div className="story-window-bar">
              <span>{tr(p.business_area.name)}</span>
              <span aria-hidden="true">•••</span>
            </div>
            <div className="story-window-content">
              <span className="story-emblem">
                <Icon
                  name={
                    p.offline_capable
                      ? "layers"
                      : p.business_area.slug === "retail"
                        ? "store"
                        : "calendar"
                  }
                />
              </span>
              <strong>{tr(p.project_type.name)}</strong>
              <ul className="card-feature-list">
                {p.features
                  .filter((f: Row) => f.implemented)
                  .map((f: Row) => (
                    <li key={f.id}>
                      <Icon name="check" />
                      {tr(f.name)}
                    </li>
                  ))}
              </ul>
            </div>
          </div>
          <span className="story-caption">
            {tr("تصوّر للمميزات المسجلة، وليس لقطة للتطبيق")}
          </span>
        </>
      )}
    </div>
  );
}
export function ProjectStory({ project: p }: { project: Row }) {
  const tr = useTranslation();
  const demo = p.demos.find((d: Row) => d.available);
  return (
    <article className="project-story">
      <div className="story-copy">
        <div className="story-meta">
          <span>{tr(p.business_area.name)}</span>
        </div>
        <h3>
          <Link href={p.url}>{tr(p.name)}</Link>
        </h3>
        <p>{tr(p.problem).slice(0, 180)}</p>
        <div className="story-platforms">
          <Icon name="device" />
          {p.platforms.map((t: Row) => (
            <span key={t.id}>{tr(t.name)}</span>
          ))}
        </div>
        {!!p.fixture && (
          <p className="fixture-label">
            {tr("مثال تطوير — ليس عرضًا تجاريًا")}
          </p>
        )}
        <div className="story-actions">
          <Link className="button" href={p.url}>
            {tr("اكتشف المشروع")}
            <Icon name="arrow" />
          </Link>
          {demo && (
            <Link className="text-link" href={`/demos/${demo.id}/`}>
              {tr("عن التجربة")}
              <Icon name="external" />
            </Link>
          )}
        </div>
      </div>
      <ProjectVisual project={p} />
    </article>
  );
}
export function ProjectCard({ project: p }: { project: Row }) {
  const tr = useTranslation();
  return (
    <article className="project-card">
      <ProjectVisual project={p} />
      <div className="card-body">
        <div className="meta">
          <span>{tr(p.business_area.name)}</span>
        </div>
        <h3>
          <Link href={p.url}>{tr(p.name)}</Link>
        </h3>
        <p className="card-excerpt">{tr(p.problem).slice(0, 140)}</p>
        {!!p.fixture && (
          <p className="fixture-label">
            {tr("مثال تطوير — ليس عرضًا تجاريًا")}
          </p>
        )}
        <div className="actions">
          <Link className="button" href={p.url}>
            {tr("اكتشف المشروع")}
            <Icon name="arrow" />
          </Link>
          <Link
            className="text-link"
            href={`/contact/?project=${p.id}&kind=${["ready", "customizable"].includes(p.availability) ? "customization" : "new_solution"}`}
          >
            {tr("ناقش احتياجك")}
          </Link>
        </div>
      </div>
    </article>
  );
}
