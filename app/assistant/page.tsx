import { getTranslation } from "@/server/preferences";
import { PageHero } from "@/components/PageHero";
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
      <PageHero
        title={tr("مساعد الموقع")}
        lead={tr("اسأل عن خدمات ديمافيو، تصفّح المشاريع والتجارب، أو اعرف كيف ترسل طلبًا وتتابعه.")}
        art="question"
      >
        <Link className="text-link" href="/contact/">{tr("تواصل مع الفريق")}</Link>
      </PageHero>
      {(await settings()).assistant_enabled ? (
        <Assistant provider={configuredAssistantProvider()} />
      ) : (
        <p className="notice">{tr("البحث الموجه غير متاح حاليًا. يمكنك التواصل مباشرةً مع الفريق.")}</p>
      )}
    </>
  );
}
