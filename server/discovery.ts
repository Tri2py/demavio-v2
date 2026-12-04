/** Bounded local extraction. Catalog terms are data, never executable instructions. */
export const normalizeText = (text: string) => text.toLowerCase()
  .replace(/[\u064b-\u065f\u0670ـ]/g, "")
  .replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه");

export function mentions(text: string, term: string) {
  const source = normalizeText(text), value = normalizeText(term).trim();
  if (!value) return false;
  // Avoid matching “stock” inside “livestock”, or Arabic partial words.
  const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])(?:[وف])?(?:ال)?${escaped}(?=$|[^\\p{L}\\p{N}])`, "u").test(source);
}

export function offlineRequirement(text: string): boolean | null {
  const normalized = normalizeText(text);
  const negative = /ما بدي (?:اوفلاين|بدون نت)|لا احتاج (?:العمل )?(?:دون اتصال|بدون انترنت)|الاتصال متاح|مو ضروري (?:بدون نت|اوفلاين)|لا يلزم (?:العمل )?دون اتصال|\b(?:offline (?:is )?not (?:needed|required)|no offline|online only)\b/g;
  const positive = /بدون نت|دون اتصال|بدون انترنت|بلا انترنت|بلا نت|اوفلاين|\boffline\b/g;
  // Prefer the last explicit statement, including corrections in one message.
  const signals = [...normalized.matchAll(negative)].map(m => ({ index: m.index!, end: m.index! + m[0].length, value: false }));
  const yes = [...normalized.matchAll(positive)].filter(m => !signals.some(s => m.index! >= s.index && m.index! < s.end))
    .map(m => ({ index: m.index!, end: m.index! + m[0].length, value: true }));
  return [...signals, ...yes].sort((a,b) => b.index - a.index)[0]?.value ?? null;
}

export function requestKind(selected: { availability: string; kind?: string }[], outcome?: string) {
  if (selected.some(p => ["showcase", "development"].includes(p.availability))) return "new_solution";
  if (selected.length) return selected.every(p => p.kind === "match") ? "purchase" : "customization";
  return outcome === "new_solution" ? "new_solution" : "general";
}
