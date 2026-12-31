import Link from "next/link";
import { getTranslation } from "@/server/preferences";
import { SceneArt } from "./Scenes";

export async function HomeSections() {
  const tr = await getTranslation();
  return (
    <section className="closing bleed on-dark" aria-labelledby="closing-title">
      <div className="closing-art"><SceneArt name="message" height={610} sizes="(min-width: 54rem) 54rem, 100vw" /></div>
      <div className="closing-talk">
        <p className="bubble bubble-out">{tr("مشروعي عيادة، وكل يوم بضيّع وقت بتعديل المواعيد عالدفتر.")}</p>
        <p className="bubble bubble-in">{tr("كيف بتخبّروا المريض بالموعد الجديد؟")}</p>
      </div>
      <div className="closing-copy">
        <h2 id="closing-title">{tr("هلق دورك")} <span>{tr("شو مشروعك؟")}</span></h2>
        <p>{tr("احكيلنا عن خطوة بتكرّرها كل يوم.")}</p>
        <div className="hero-actions">
          <Link className="button" href="/contact/">{tr("احكيلنا عن مشروعك")}</Link>
          <Link className="button secondary" href="/assistant/">{tr("اسأل مساعد الموقع")}</Link>
        </div>
      </div>
    </section>
  );
}
