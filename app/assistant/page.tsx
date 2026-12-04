import { getTranslation } from "@/server/preferences";
import { Assistant } from "@/components/Assistant";
import { settings } from "@/server/catalog";
import { configuredAssistantProvider } from "@/server/assistant-provider";
import { Icon } from "@/components/Icon";
export async function generateMetadata() {
  const tr = await getTranslation();
  return { title: tr("ابحث عن حل") };
}
export default async function AssistantPage() {
  const tr = await getTranslation();
  const externalAI = configuredAssistantProvider();
  return (
    <>
      <section className="page-intro assistant-intro">
        <span className="lp-section-badge">
          <Icon name="spark" />
          <span>{tr("ابحث عن حل")}</span>
        </span>
        <h1>{tr("لنبدأ من احتياجك")}</h1>
        <p>
          {tr(
            externalAI
              ? "صف مشكلتك ليقترح المساعد حلًا عمليًا وخطوات تنفيذه. راجع الحل، ثم أرسله لفريقنا لدراسة تنفيذه لك."
              : "بحث منظّم في مشاريعنا، مع ملخص تراجعه قبل التواصل. لا يوجد مزوّد ذكاء اصطناعي متصل.",
          )}
        </p>
        <ul className="assistant-intro-pills" aria-label={tr("آلية العمل")}>
          <li>
            <Icon name="chat" />
            <span>{tr("صف المشكلة")}</span>
          </li>
          <li>
            <Icon name="layers" />
            <span>{tr("راجع الحل المقترح")}</span>
          </li>
          <li>
            <Icon name="users" />
            <span>{tr("أرسله لفريق التنفيذ")}</span>
          </li>
        </ul>
      </section>
      {(await settings()).assistant_enabled ? (
        <Assistant externalAI={externalAI} />
      ) : (
        <div className="notice">
          {tr("البحث الموجه غير متاح حاليًا. يمكنك التواصل مباشرةً مع الفريق.")}
        </div>
      )}
    </>
  );
}
