import { z } from "zod";
import type { Locale } from "./translations";
import type { Requirements } from "./contracts";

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
export function draftLocalPlan(requirements: Requirements, locale: Locale): Solution | null {
  const problem = requirements.problem?.trim();
  if (requirements.goal !== "solve" || !problem || problem.split(/\s+/).length < 5) return null;
  const english = locale === "en";
  const features = requirements.feature_terms.slice(0, 4).filter(term => term.trim().length >= 3);
  const offline = requirements.offline === true
    ? [english ? "Test the essential workflow without an internet connection." : "اختبر سير العمل الأساسي دون اتصال بالإنترنت."]
    : [];
  return {
    title: english ? "First-pass implementation plan" : "خطة تنفيذ أولية",
    approach: "process",
    description: (english ? "Start with the workflow described in your request: " : "ابدأ بمراجعة سير العمل الذي وصفته في طلبك: ") + problem.slice(0, 570),
    proposed_features: features.length ? features : [english ? "A shared record of the work and its current status" : "سجل مشترك لمتابعة العمل وحالته الحالية"],
    workflow: english
      ? ["Record one real example from start to finish.", "Mark where work changes hands, is delayed, or needs review."]
      : ["دوّن مثالًا حقيقيًا من البداية حتى النهاية.", "حدّد أين يتسلّم شخص آخر المهمة وأين يحدث التأخير أو تحتاج العملية إلى مراجعة."],
    implementation_steps: english
      ? ["Agree on the minimum information to record.", "Try the revised workflow with a small set of cases.", ...offline]
      : ["اتفق على الحد الأدنى من المعلومات المطلوب تسجيلها.", "جرّب طريقة العمل الجديدة على عدد محدود من الحالات.", ...offline],
    expected_benefits: [english ? "A clearer view of each case and its next step." : "رؤية أوضح لحالة كل طلب والخطوة التالية."],
    assumptions: [],
    open_questions: [english ? "Which step causes the most delay today?" : "أي خطوة تسبب أكبر تأخير اليوم؟"],
  };
}
export function solutionBrief(solution: Solution, locale: Locale = "ar") {
  const labels = locale === "ar"
    ? ["الحل المقترح", "الفكرة", "المميزات المقترحة", "كيف يعمل الحل", "خطوات التنفيذ المقترحة", "الفائدة المتوقعة", "افتراضات تحتاج مراجعة", "أسئلة مفتوحة", "مقترح أولي يحتاج مراجعة الفريق؛ لا يتضمن التزامًا بالسعر أو الموعد أو التنفيذ."]
    : ["Proposed solution", "Overview", "Proposed features", "How it works", "Proposed implementation steps", "Expected benefits", "Assumptions to review", "Open questions", "Initial proposal for team review; no commitment to price, timing or delivery."];
  const groups = [solution.proposed_features,solution.workflow,solution.implementation_steps,solution.expected_benefits,solution.assumptions,solution.open_questions];
  return [labels[0]+": "+solution.title,labels[1]+": "+solution.description,
    ...groups.flatMap((items,i)=>items.length ? [labels[i+2]+":",...items.map((item,j)=>`${j+1}. ${item}`)] : []),labels[8]].join("\n");
}
