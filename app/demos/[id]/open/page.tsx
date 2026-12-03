import { localizedProjects, localizedTaxonomies } from "@/server/preferences";
import { notFound, redirect } from "next/navigation";
import { projects } from "@/server/catalog";
import { DemoFixture } from "@/components/DemoFixture";
import type { Row } from "@/server/db";
export default async function OpenDemo({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params,
    p = (await localizedProjects()).find((p) =>
      p.demos.some((d: Row) => d.id === Number(id)),
    ),
    d = p?.demos.find((d: Row) => d.id === Number(id));
  if (!d || !d.available) notFound();
  if (!d.local_fixture) redirect(d.url);
  return <DemoFixture name={p!.name} />;
}
