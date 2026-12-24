import Link from "next/link";
import { getTranslation } from "@/server/preferences";
import { Icon } from "./Icon";

export async function HomeSections() {
  const tr = await getTranslation();
  return (
    <section className="studio-guide studio-row" aria-labelledby="guided-title">
      <div>
        <h2 id="guided-title">{tr("عندك سؤال عن خدماتنا؟")}</h2>
        <p>{tr("اسأل عن خدمات ديمافيو أو عن طريقة استخدام الموقع.")}</p>
      </div>
      <Link className="button" href="/assistant/">
        <Icon name="chat" /> {tr("اسأل مساعد الموقع")}
      </Link>
    </section>
  );
}
