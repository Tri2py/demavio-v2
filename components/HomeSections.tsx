import Link from "next/link";
import { getTranslation } from "@/server/preferences";
import { GlassArt } from "./GlassArt";

export async function HomeSections() {
  const tr = await getTranslation();
  return (
    <section className="closing bleed on-dark" aria-labelledby="closing-title">
      <div className="wrap">
      <div className="closing-copy">
        <h2 id="closing-title">{tr("هلق دورك")} <span>{tr("شو مشروعك؟")}</span></h2>
        <p>{tr("احكيلنا عن خطوة بتكرّرها كل يوم.")}</p>
        <div className="hero-actions">
          <Link className="button" href="/contact/">{tr("احكيلنا عن مشروعك")}</Link>
          <Link className="button secondary" href="/assistant/">{tr("اسأل مساعد الموقع")}</Link>
        </div>
      </div>
      <div className="closing-scene">
        <GlassArt name="bubbles" sizes="(min-width: 62rem) 40rem, 90vw" />
      <div className="closing-talk">
        <p className="bubble bubble-out">{tr("مشروعي عيادة، وكل يوم بضيّع وقت بتعديل المواعيد عالدفتر.")}</p>
        <p className="bubble bubble-in">{tr("كيف بتخبّروا المريض بالموعد الجديد؟")}</p>
      </div>
      </div>
      </div>
    </section>
  );
}
