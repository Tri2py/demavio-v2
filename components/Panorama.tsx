import Link from "next/link";
import { Icon } from "./Icon";
import { Scene, type SceneName } from "./Scenes";

// The light wave runs unbroken through these three images, so their physical
// left-to-right order is part of the artwork and stays the same in RTL.
const examples: { scene: SceneName; ask: [string, string]; answer: string; action: string; href: string }[] = [
  {
    scene: "store", ask: ["في من هاللون", "على قياسي؟"],
    answer: "منبني متجر بيعرض القياسات المتوفّرة وكلفة التوصيل قبل تأكيد الطلب.",
    action: "اطلب متجر", href: "/contact/?source=services&service=web",
  },
  {
    scene: "app", ask: ["فيني جرّب", "فكرتي بالأوّل؟"],
    answer: "منصمّم نموذج تفاعلي قبل البرمجة. بتجرّب مثلًا تختار موعد وتأكّد الحجز.",
    action: "اطلب نموذج", href: "/contact/?source=services&service=design",
  },
  {
    scene: "repair", ask: ["وين وصلت", "صيانة تلفوني؟"],
    answer: "منبني للورشة نظام لمتابعة الصيانة. كل زبون بيشوف حالة جهازه برابط خاص.",
    action: "اطلب نظام متابعة", href: "/contact/?source=services&service=backend",
  },
];

export function Panorama({ tr, locale }: { tr: (key: string) => string; locale: "ar" | "en" }) {
  return (
    <section className="panorama bleed on-dark" aria-labelledby="panorama-title">
      <h2 id="panorama-title">{tr("شو منقدر نعملّك؟")}</h2>
      <div className="panorama-strip">
        {examples.map(({ scene, ask, answer, action, href }) => (
          <article key={scene} data-example={scene} dir={locale === "ar" ? "rtl" : "ltr"}>
            <h3>{tr(ask[0])} <span>{tr(ask[1])}</span></h3>
            <Scene name={scene} />
            <p>{tr(answer)}</p>
            <Link className="text-link" prefetch={false} href={href}>{tr(action)}<Icon name="arrow" flip /></Link>
          </article>
        ))}
      </div>
    </section>
  );
}
