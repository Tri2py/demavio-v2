import { cookies } from "next/headers";
import { cache } from "react";
import { translator, type Locale, type Theme } from "./translations";
import { projects, publishedProject, taxonomies } from "./catalog";
import { localizeContent } from "./content";

export const getPreferences = cache(async () => {
  const store = await cookies();
  const locale: Locale =
    store.get("demavio_locale")?.value === "en" ? "en" : "ar";
  const theme: Theme =
    store.get("demavio_theme")?.value === "light" ? "light" : "dark";
  return { locale, theme };
});

export async function getTranslation() {
  return translator((await getPreferences()).locale);
}
export const localizedProjects = cache(async () => {
  const [rows, { locale }] = await Promise.all([projects(), getPreferences()]);
  return localizeContent(rows, locale);
});
export const localizedProject = cache(async (slug: string) => {
  const [row, { locale }] = await Promise.all([publishedProject(slug), getPreferences()]);
  return row && localizeContent(row, locale);
});
export const localizedTaxonomies = cache(async () => {
  const [rows, { locale }] = await Promise.all([taxonomies(), getPreferences()]);
  return localizeContent(rows, locale);
});
