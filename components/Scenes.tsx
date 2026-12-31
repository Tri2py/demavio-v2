"use client";

import { useState } from "react";
import { useTranslation } from "./Preferences";

export type ArtName = "mark" | "message" | "compass" | "windows" | "blocks" | "pin";
export type SceneName = "store" | "app" | "repair";

/** Original glass renders in the Demavio style. All words are live text, never pixels. */
export function SceneArt({
  name, height, priority = false, sizes = "(min-width: 62rem) 34rem, 100vw",
}: {
  name: SceneName | ArtName;
  height: number;
  priority?: boolean;
  sizes?: string;
}) {
  return (
    <img
      src={`/static/art/${name}.webp`}
      srcSet={`/static/art/${name}-720.webp 720w, /static/art/${name}.webp 1080w${name === "mark" ? ", /static/art/mark-1600.webp 1600w" : ""}`}
      sizes={sizes}
      width={1080}
      height={height}
      alt=""
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
    />
  );
}

function Check() {
  return <svg viewBox="0 0 16 16" aria-hidden="true"><path d="m4 8.4 2.7 2.7L12 5.6" /></svg>;
}

function StoreCard() {
  const tr = useTranslation();
  const [size, setSize] = useState("M");
  return (
    <>
      <p className="scene-title">{tr("اختار قياسك")}<i className="scene-swatch" aria-hidden="true" /></p>
      <div className="scene-chips" role="group" aria-label={tr("اختار قياسك")} dir="ltr">
        {["S", "M", "L", "XL"].map(value => (
          <button
            type="button" key={value} aria-pressed={size === value} disabled={value === "L"}
            aria-label={value === "L" ? `L — ${tr("غير متوفّر")}` : undefined}
            onClick={() => setSize(value)}
          >{value}</button>
        ))}
      </div>
    </>
  );
}

function BookingCard() {
  const tr = useTranslation();
  const [time, setTime] = useState("11:30");
  return (
    <>
      <p className="scene-title">
        {tr("اختار موعد")}
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h16M8 3v4m8-4v4M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm3 9.5 2 2 4-4" /></svg>
      </p>
      <div className="scene-chips" role="group" aria-label={tr("اختار موعد")} dir="ltr">
        {["10:00", "11:30", "12:00"].map(value => (
          <button type="button" key={value} aria-pressed={time === value} onClick={() => setTime(value)}>{value}</button>
        ))}
      </div>
    </>
  );
}

const repairSteps = ["استلام الجهاز", "فحص وإصلاح", "جاهز للاستلام"];
function RepairCard() {
  const tr = useTranslation();
  const [step, setStep] = useState(2);
  return (
    <>
      <p className="scene-title">{tr("طلب صيانة رقم ٣١")}</p>
      <div className="scene-steps" role="group" aria-label={tr("غيّر حالة الطلب")}>
        {repairSteps.map((label, index) => (
          <button type="button" key={label} aria-pressed={step === index} data-done={index <= step} onClick={() => setStep(index)}>
            <span><Check /></span>{tr(label)}
          </button>
        ))}
      </div>
    </>
  );
}

const cards = { store: StoreCard, app: BookingCard, repair: RepairCard };

export function Scene({ name, priority }: { name: SceneName; priority?: boolean }) {
  const tr = useTranslation();
  const Card = cards[name];
  return (
    <div className="scene" data-scene={name}>
      <SceneArt name={name} height={610} priority={priority} />
      <div className="scene-card">
        <Card />
        <small>{tr("نموذج توضيحي")}</small>
      </div>
    </div>
  );
}
