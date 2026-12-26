"use client";

import { useTheme, useTranslation } from "@/components/Preferences";
import Link from "next/link";
import { preload } from "react-dom";
import type { Row } from "@/server/db";
import { useEffect, useRef, useState } from "react";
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

export function ProjectVisual({ project: p, priority = false }: { project: Row; priority?: boolean }) {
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
  if (priority && source && !failed.includes(source)) preload(source, { as: "image", fetchPriority: "high" });
  return (
    <div
      className={`story-visual story-${p.business_area.slug}${p.offline_capable ? " story-offline" : ""}`}
    >
      {cover && !failed.includes(source) ? (
        <img
          className="story-cover"
          src={source}
          alt={tr(cover.alt || p.name)}
          onError={() => setFailed(previous => [...previous, source])}
          width="960"
          height="536"
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          decoding="async"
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
            </div>
            <div className="story-window-content">
              <strong>{tr(p.project_type.name)}</strong>
              <ul className="card-feature-list">
                {p.features
                  .filter((f: Row) => f.implemented)
                  .map((f: Row) => (
                    <li key={f.id}>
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
export function ProjectPicture({ project: p, priority = false }: { project: Row; priority?: boolean }) {
  const tr = useTranslation();
  const dialog = useRef<HTMLDialogElement>(null);
  const [preview, setPreview] = useState("");
  const [zoom, setZoom] = useState(false);
  const title = tr(p.name);
  const viewport = useRef<HTMLDivElement>(null);

  function centerImage() {
    const frame = viewport.current;
    if (!frame) return;
    frame.scrollLeft = (frame.scrollWidth - frame.clientWidth) / 2;
    frame.scrollTop = (frame.scrollHeight - frame.clientHeight) / 2;
  }
  useEffect(centerImage, [zoom]);

  function openPreview(button: HTMLButtonElement) {
    const image = button.parentElement?.querySelector("img");
    if (!image || !dialog.current) return;
    setZoom(window.innerWidth < 760);
    setPreview(image.currentSrc || image.src);
    dialog.current.showModal();
  }

  return (
    <div className="portfolio-picture">
      <ProjectVisual project={p} priority={priority} />
      {p.media.length > 0 && (
        <button
          className="open-preview" type="button" aria-haspopup="dialog"
          aria-label={tr("تكبير المعاينة") + " — " + title} title={tr("تكبير المعاينة")}
          onClick={event => openPreview(event.currentTarget)}
        >
          <span className="visually-hidden">{tr("تكبير المعاينة")}</span>
        </button>
      )}
      <dialog
        ref={dialog} className="image-viewer" aria-label={title}
        onClose={() => setPreview("")}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
      >
        <div className="viewer-bar">
          <strong>{title}</strong>
          <button type="button" onClick={() => dialog.current?.close()}>{tr("إغلاق")}</button>
        </div>
        {preview && (
          <div ref={viewport} className="viewer-image" role="region" tabIndex={0} aria-label={title} data-zoom={zoom}>
            <img onLoad={centerImage} src={preview} alt={tr(p.media[0].alt || p.name)} />
          </div>
        )}
        <div className="viewer-bar">
          <button type="button" onClick={() => setZoom(!zoom)}>
            {tr(zoom ? "عرض الصورة كاملة" : "تكبير")}
          </button>
          {zoom && <span>{tr("اسحب الصورة لاستكشافها")}</span>}
        </div>
      </dialog>
    </div>
  );
}

function projectRequest(p: Row) {
  const kind = ["ready", "customizable"].includes(p.availability) ? "customization" : "new_solution";
  return `/contact/?project=${p.id}&kind=${kind}`;
}

export function ProjectLinks({ project: p, compact = false }: { project: Row; compact?: boolean }) {
  const tr = useTranslation();
  const explore = tr(compact ? "التفاصيل" : "اكتشف المشروع");
  const enquire = tr(compact ? "تواصل معنا" : "ناقش احتياجك");
  return (
    <div className="portfolio-links">
      <Link className="button" prefetch={false} href={p.url} aria-label={explore + " — " + tr(p.name)}>
        {explore}
      </Link>
      <Link className="studio-link" prefetch={false} href={projectRequest(p)} aria-label={enquire + " — " + tr(p.name)}>
        {enquire}
      </Link>
    </div>
  );
}

export function ProjectCard({ project: p, priority = false }: { project: Row; priority?: boolean }) {
  const tr = useTranslation();
  return (
    <article className="project-card catalog-entry">
      <ProjectPicture project={p} priority={priority} />
      <div className="catalog-copy">
        <h3><Link href={p.url} prefetch={false}>{tr(p.name)}</Link></h3>
        <p>{tr(p.description || p.problem)}</p>
        {!!p.fixture && <p className="fixture-label">{tr("مثال تطوير — ليس عرضًا تجاريًا")}</p>}
      </div>
      <ProjectLinks project={p} compact />
    </article>
  );
}
