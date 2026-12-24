import { localizedProjects, localizedTaxonomies } from "@/server/preferences";
import { getTranslation } from "@/server/preferences";
import { cookies } from "next/headers";
import { projects } from "@/server/catalog";
import { one } from "@/server/db";
import { hash } from "@/server/security";
import { ContactForm } from "@/components/ContactForm";
import { services } from "@/components/ServicesOverview";
export async function generateMetadata() {
  const tr = await getTranslation();
  return { title: tr("تواصل مع الفريق") };
}
export default async function Contact({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const tr = await getTranslation();
  const q = await searchParams,
    jar = await cookies(),
    raw = jar.get("demavio_handoff")?.value,
    row = raw
      ? await one(
          "SELECT content FROM node_handoffs WHERE token_hash=? AND expires>?",
          hash(raw),
          Date.now(),
        )
      : null;
  const service = q.source === "services"
    ? services.find(({ id }) => id === q.service)
    : undefined;
  let handoff: Record<string, any> | null = null;
  if (q.source === "assistant" && row) {
    try {
      handoff = JSON.parse(row.content);
    } catch {
      handoff = null;
    }
  }
  return (
    <>
      <section className="page-intro">
        <h1>{service ? `${tr("طلب خدمة")} — ${tr(service.title)}` : tr("لنراجع احتياجك معًا")}</h1>
        <p>
          {tr(
            "جهّز طلبك، راجعه، ثم أكد حفظه. الاتفاق والتفاصيل مع الفريق مباشرةً.",
          )}
        </p>
      </section>
      <ContactForm
        projects={(await localizedProjects()).map((p) => ({
          id: p.id,
          name: p.name,
          availability: p.availability,
        }))}
        initial={{
          kind: handoff?.kind || q.kind || (service?.id === "maintenance" ? "maintenance" : "general"),
          serviceTitle: service?.title,
          source: handoff
            ? "assistant"
            : q.project
              ? "project"
              : q.source === "services"
                ? "services"
                : "direct",
          project_ids:
            handoff?.project_ids || (q.project ? [Number(q.project)] : []),
          summary: handoff?.summary || "",
          business: handoff?.business || "",
          problem: handoff?.problem || "",
          budget: handoff?.budget || "",
          timing: handoff?.timing || "",
          conversation_id: handoff?.conversation_id,
          conversation_token: handoff?.conversation_token || "",
        }}
      />
    </>
  );
}
