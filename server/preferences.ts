import { cookies } from "next/headers";
import { cache } from "react";
import { translator, type Locale, type Theme } from "./translations";
import { projects, taxonomies } from "./catalog";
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
  return localizeContent(await projects(), (await getPreferences()).locale);
});
export async function localizedTaxonomies() {
  return localizeContent(await taxonomies(), (await getPreferences()).locale);
}
