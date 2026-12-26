import { getTranslation } from "@/server/preferences";
import { Assistant } from "@/components/Assistant";
import { settings } from "@/server/catalog";
import { configuredAssistantProvider } from "@/server/assistant-provider";
import Link from "next/link";

export async function generateMetadata() {
  const tr = await getTranslation();
  return {
    title: tr("مساعد الموقع"),
    description: tr("اسأل عن خدمات ديمافيو، تصفّح المشاريع والتجارب، أو اعرف كيف ترسل طلبًا وتتابعه."),
  };
}

export default async function AssistantPage() {
  const tr = await getTranslation();
  return (
    <>
      <section className="page-intro assistant-intro">
        <h1>{tr("مساعد الموقع")}</h1>
        <p>{tr("اسأل عن خدمات ديمافيو، تصفّح المشاريع والتجارب، أو اعرف كيف ترسل طلبًا وتتابعه.")}</p>
        <Link className="text-link" href="/contact/">{tr("تواصل مع الفريق")}</Link>
      </section>
      {(await settings()).assistant_enabled ? (
        <Assistant provider={configuredAssistantProvider()} />
      ) : (
        <p className="notice">{tr("البحث الموجه غير متاح حاليًا. يمكنك التواصل مباشرةً مع الفريق.")}</p>
      )}
    </>
  );
}
