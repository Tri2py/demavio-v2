import english from "../config/en.json";

export type Locale = "ar" | "en";
export type Theme = "light" | "dark";
const dictionary: Record<string, string> = english;

/** Only display copy is translated. IDs, URLs and submitted values stay stable. */
export function translator(locale: Locale) {
  return <T>(value: T): T => {
    if (locale === "ar" || typeof value !== "string" || !value) return value;
    const normalized = value.replace(/\s+/g, " ").trim();
    if (dictionary[normalized]) return dictionary[normalized] as T;
    const prefixes: Record<string, string> = {
      "مميزات مطابقة: ": "Matching features: ",
      "تطوير مطلوب: ": "Development required: ",
      "مقترح: تنظيم ": "Proposed: organize ",
      "مقترح أولي لنشاط ": "Initial proposal for ",
    };
    for (const [prefix, translated] of Object.entries(prefixes)) {
      if (value.startsWith(prefix)) {
        const suffix = value.slice(prefix.length);
        return (translated + (dictionary[suffix] || suffix)) as T;
      }
    }
    return value;
  };
}
