"use client";

import Link from "next/link";
import { useRef, useState, type KeyboardEvent, type TouchEvent } from "react";
import { useLocale, useTranslation } from "./Preferences";
import { Icon } from "./Icon";
import { ProjectLinks, ProjectPicture } from "./Projects";
import type { projectCardData } from "@/server/catalog";

type Project = ReturnType<typeof projectCardData>;

export function ProjectShowcase({ projects }: { projects: Project[] }) {
  const tr = useTranslation();
  const locale = useLocale();
  const [selected, setSelected] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const index = Math.min(selected, projects.length - 1);
  const direction = locale === "ar" ? -1 : 1;
  const count = projects.length;
  const number = (n: number) => n.toLocaleString(locale, { minimumIntegerDigits: 2 });
  const step = (offset: number) => setSelected((index + offset + count) % count);

  function keySelect(event: KeyboardEvent<HTMLElement>) {
    if (event.altKey || event.metaKey || event.ctrlKey || event.shiftKey || count < 2) return;
    const target = event.target as HTMLElement;
    if (target.closest("a, dialog, .open-preview")) return;
    const choices: Record<string, number> = {
      ArrowRight: (index + direction + count) % count,
      ArrowLeft: (index - direction + count) % count,
      Home: 0,
      End: count - 1,
    };
    if (!Object.hasOwn(choices, event.key)) return;
    event.preventDefault();
    const next = choices[event.key];
    setSelected(next);
    target.closest(".project-index")?.querySelectorAll("button")[next]?.focus();
  }

  function finishSwipe(event: TouchEvent) {
    const start = touch.current;
    touch.current = null;
    if (!start || event.touches.length || count < 2) return;
    const end = event.changedTouches[0];
    const dx = start.x - end.clientX;
    if (Math.abs(dx) >= 44 && Math.abs(dx) > Math.abs(start.y - end.clientY) * 1.5) {
      step(Math.sign(dx) * direction);
    }
  }

  return (
    <section id="projects" className="showcase" aria-labelledby="home-projects-title" onKeyDown={keySelect}>
      <div className="section-row">
        <h2 id="home-projects-title">{tr("مشاريع مختارة")}</h2>
        <Link className="text-link" href="/projects/">{tr("كل المشاريع")}<Icon name="arrow" flip /></Link>
      </div>
      <span className="visually-hidden" role="status" aria-atomic="true">
        {number(index + 1)} / {number(count)} — {tr(projects[index].name)}
      </span>
      <div className="project-stage">
        {count > 1 && (
          <div className="project-controls">
            <button type="button" aria-label={tr("المشروع السابق")} onClick={() => step(-1)}><Icon name="back" flip />{tr("السابق")}</button>
            <span className="project-progress" aria-hidden="true">
              <bdi dir="ltr">{number(index + 1)} / {number(count)}</bdi>
              <span>{projects.map((p, i) => <i key={p.id} data-selected={i === index} />)}</span>
            </span>
            <button type="button" aria-label={tr("المشروع التالي")} onClick={() => step(1)}>{tr("التالي")}<Icon name="arrow" flip /></button>
          </div>
        )}
        {projects.map((p, i) => (
          <article key={p.id} hidden={index !== i} className="project-panel">
            <div
              className="swipe-area"
              onTouchStart={event => {
                if ((event.target as HTMLElement).closest("dialog")) return;
                const first = event.touches[0];
                touch.current = event.touches.length === 1 ? { x: first.clientX, y: first.clientY } : null;
              }}
              onTouchCancel={() => { touch.current = null; }}
              onTouchEnd={finishSwipe}
            >
              {index === i && <ProjectPicture project={p} priority={i === 0} />}
            </div>
            <div className="project-summary">
              <h3>{tr(p.name)}</h3>
              <p>{tr(p.description || p.problem)}</p>
              {!!p.fixture && <p className="fixture-label">{tr("مثال تطوير — ليس عرضًا تجاريًا")}</p>}
              <ProjectLinks project={p} />
            </div>
          </article>
        ))}
      </div>
      {count > 1 && (
        <div className="project-index" role="group" aria-labelledby="home-projects-title">
          {projects.map((p, i) => (
            <button type="button" key={p.id} aria-pressed={index === i} onClick={() => setSelected(i)}>
              <bdi aria-hidden="true">{number(i + 1)}</bdi>
              {tr(p.name)}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
