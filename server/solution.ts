import { z } from "zod";
import type { Locale } from "./translations";

export const solutionSchema = z.object({
  title: z.string().trim().min(3).max(140),
  approach: z.enum(["software", "process"]),
  description: z.string().trim().min(20).max(700),
  proposed_features: z.array(z.string().trim().min(3).max(180)).min(1).max(6),
  workflow: z.array(z.string().trim().min(3).max(180)).min(2).max(5),
  implementation_steps: z.array(z.string().trim().min(3).max(180)).min(2).max(5),
  expected_benefits: z.array(z.string().trim().min(3).max(180)).min(1).max(4),
  assumptions: z.array(z.string().trim().min(3).max(180)).max(4),
  open_questions: z.array(z.string().trim().min(3).max(180)).max(2),
}).strict();
export type Solution = z.infer<typeof solutionSchema>;
export function solutionBrief(solution: Solution, locale: Locale = "ar") {
  const labels = locale === "ar"
    ? ["الحل المقترح", "الفكرة", "المميزات المقترحة", "كيف يعمل الحل", "خطوات التنفيذ المقترحة", "الفائدة المتوقعة", "افتراضات تحتاج مراجعة", "أسئلة مفتوحة", "مقترح أولي يحتاج مراجعة الفريق؛ لا يتضمن التزامًا بالسعر أو الموعد أو التنفيذ."]
    : ["Proposed solution", "Overview", "Proposed features", "How it works", "Proposed implementation steps", "Expected benefits", "Assumptions to review", "Open questions", "Initial proposal for team review; no commitment to price, timing or delivery."];
  const groups = [solution.proposed_features,solution.workflow,solution.implementation_steps,solution.expected_benefits,solution.assumptions,solution.open_questions];
  return [labels[0]+": "+solution.title,labels[1]+": "+solution.description,
    ...groups.flatMap((items,i)=>items.length ? [labels[i+2]+":",...items.map((item,j)=>`${j+1}. ${item}`)] : []),labels[8]].join("\n");
}
