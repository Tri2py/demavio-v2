import { projects } from "./catalog";
import { requirementsSchema, type Requirements } from "./contracts";
import type { Row } from "./db";
import { translator, type Locale } from "./translations";
import { localizeContent } from "./content";
import { normalizeText, mentions, offlineRequirement } from "./discovery";
import { assistantMode, extractWithAssistant, type ProviderStatus } from "./assistant-provider";
import { draftLocalPlan, solutionBrief, type Solution } from "./solution";
export const normalize = normalizeText;
export async function workflow(
  previous: Requirements,
  message = "",
  explicit?: Requirements,
  locale: Locale = "ar",
  externalConsent = false,
  previousSolution: Solution | null = null,
) {
  let r = requirementsSchema.parse(previous),
    n = normalize(message);
  const catalog = await projects();
  const features: Record<string, string[]> = {
    مبيعات: ["مبيعات", "بيع", "ببيع", "sales", "selling"],
    ديون: ["ديون", "دين", "debts", "credit"],
    مخزون: ["مخزون", "مستودع", "بضاعه", "inventory", "stock"],
    مواعيد: ["مواعيد", "حجز", "حجوزات", "appointments", "booking"],
  };
  for (const p of catalog) {
    for (const feature of p.features) {
      const name = feature.name as string;
      const english = localizeContent(feature, "en").name as string;
      features[name] = [...new Set([...(features[name] || []), name, english])];
    }
  }
  if (/محل|متجر|دكان|بقال|\b(shop|store|retail)\b/.test(n))
    r.business = "تجارة";
  else if (
    /عياده|طبيب|مواعيد|حجز|\b(clinic|doctor|appointments|booking|services)\b/.test(
      n,
    )
  )
    r.business = "خدمات";
  else if (/مزرعه|زراعه|حقول|\b(farm|agriculture|fields)\b/.test(n))
    r.business = "زراعة";
  for (const p of catalog) {
    const area = p.business_area;
    if (mentions(message, area.name) || mentions(message, localizeContent(area, "en").name)) {
      r.business = area.name;
      break;
    }
  }
  const found = Object.entries(features)
    .filter(([, words]) => words.some((w) => mentions(message, w)))
    .map(([key]) => key);
  if (found.length)
    r.feature_terms = /^(تصحيح|correction)/.test(n)
      ? found
      : [...new Set([...r.feature_terms, ...found])].slice(0, 15);
  const offline = offlineRequirement(message);
  if (offline !== null) r.offline = offline;
  const platforms = [];
  if (/هاتف|موبايل|جوال|\b(phone|mobile)\b/.test(n))
    platforms.push("mobile-web");
  if (/كمبيوتر|حاسوب|ويب|متصفح|\b(computer|desktop|web|browser)\b/.test(n))
    platforms.push("web");
  if (/اندرويد|android/.test(n)) platforms.push("android");
  if (/ايفون|آيفون|\bios\b|\biphone\b/.test(n)) platforms.push("ios");
  if (platforms.includes("mobile-web") && platforms.includes("web") &&
      !/كمبيوتر|حاسوب|\b(computer|desktop)\b/.test(n))
    platforms.splice(platforms.indexOf("web"), 1);
  if (platforms.length) r.platforms = platforms;
  if (/عالدفتر|علي دفتر|علي الدفتر|\b(notebook|paper ledger)\b/.test(n))
    r.workflow = "تسجيل يدوي على دفتر";
  const users = n.match(
    /([0-9٠-٩]+)\s*(مستخدم|موظف|اشخاص|users?\b|employees?\b|people\b)/,
  );
  if (users) r.users = users[0];
  else if (/مستخدمان|مستخدمين|موظفين/.test(n)) r.users = "مستخدمان";
  let fieldAnswer = false;
  for (const [field, label] of [
    ["workflow", "الطريقة الحالية"],
    ["users", "المستخدمون"],
    ["integrations", "التكاملات"],
    ["timing", "الموعد"],
    ["budget", "الميزانية"],
  ] as const) {
    if (n.startsWith(normalize(label) + ":") || n.startsWith(field + ":")) {
      r[field] = message.split(":").slice(1).join(":").trim().slice(0, 120);
      fieldAnswer = true;
    }
  }
  const constraint =
    /^(تصحيح[: ،]*|correction[: ,]*)?(بدون نت|دون اتصال|بدون انترنت|اوفلاين|الاتصال متاح|ما بدي اوفلاين|مستخدمان|هاتف|موبايل|كمبيوتر|ويب|اندرويد|offline|online only|no offline|offline (is )?not (needed|required)|phone|mobile|computer|desktop|web|browser|android)[ .!؟]*$/;
  if (
    message.trim() &&
    !fieldAnswer &&
    (!r.problem || (!constraint.test(n) && !users))
  )
    r.problem = (
      /^(تصحيح|correction)/.test(n)
        ? message
        : [r.problem, message].filter(Boolean).join("\n")
    ).slice(0, 4000);
  if (explicit) {
    r = requirementsSchema.parse(explicit);
    const businessNames: Record<string, string> = {
      retail: "تجارة",
      services: "خدمات",
      agriculture: "زراعة",
    };
    if (r.business)
      r.business = businessNames[r.business.toLowerCase()] || r.business;
    if (!r.feature_terms.length)
      r.feature_terms = Object.entries(features)
        .filter(([, words]) =>
          words.some((w) => mentions(r.problem || "", w)),
        )
        .map(([key]) => key);
  }
  let providerStatus: ProviderStatus = "not_used";
  let solution: Solution | null = null;
  if (!explicit) {
    const extraction = await extractWithAssistant(requirementsSchema.parse(previous), message, Object.keys(features), externalConsent, locale, previousSolution);
    providerStatus = extraction.status;
    solution = extraction.solution || null;
    if (extraction.requirements) r = extraction.requirements;
    // Explicit offline corrections remain authoritative even if a model misreads them.
    if (offline !== null) r.offline = offline;
    // A phone alone does not imply native Android/iOS development.
    if (platforms.length) r.platforms = platforms;
  }
  const localPlan = !solution && providerStatus !== "ready" ? draftLocalPlan(r, locale) : null;
  solution ??= localPlan;
  const ranked = catalog
    .map((p) => {
      const displayProject = localizeContent(p, locale);
      const implemented = p.features
        .filter((f: Row) => f.implemented)
        .map((f: Row) => f.name as string);
      let score =
        r.feature_terms.filter((term) =>
          implemented.some((name: string) =>
            mentions(name, term),
          ),
        ).length * 10;
      if (
        r.business &&
        normalize(p.business_area.name).includes(normalize(r.business))
      )
        score += 4;
      score += normalize(r.problem || "")
        .split(/\s+/)
        .filter(
          (word) =>
            word.length > 3 &&
            normalize(p.problem + " " + p.description).includes(word),
        ).length;
      const gaps = r.feature_terms
        .filter(
          (term) =>
            !implemented.some((name: string) =>
              mentions(name, term),
            ),
        )
        .map((term) => "تطوير مطلوب: " + term);
      if (r.offline && !p.offline_capable)
        gaps.push("العمل دون اتصال يحتاج تطويرًا وتقييمًا.");
      if (
        r.platforms.some(
          (platform) => !p.platforms.some((t: Row) => t.slug === platform),
        )
      )
        gaps.push("المنصات المطلوبة تحتاج مراجعة.");
      if (["development", "showcase"].includes(p.availability))
        gaps.push("هذا المشروع ليس عرضًا جاهزًا.");
      const demo = p.demos.find((d: Row) => d.available);
      const matched = r.feature_terms.filter(term => implemented.some((name: string) => mentions(name, term)));
      if (!matched.length) gaps.push("توافق الوظائف يحتاج مراجعة الفريق.");
      const businessMatch = r.business && normalize(p.business_area.name) === normalize(r.business);
      return {
        score,
        gaps,
        project_id: p.id,
        name: displayProject.name,
        url: p.url,
        kind: gaps.length ? "customization" : "match",
        availability: p.availability_label,
        availability_code: p.availability,
        matched_features: matched,
        demo_kind: demo?.kind || null,
        implemented_features: displayProject.features
          .filter((f: Row) => f.implemented)
          .map((f: Row) => f.name),
        proposed_work: gaps,
        limitations: displayProject.limitations,
        fixture: !!p.fixture,
        reason: matched.length
          ? `مميزات مطابقة: ${matched.map(f => translator(locale)(f)).join("، ")}`
          : businessMatch
            ? "المشروع من مجال نشاطك؛ توافق الوظائف يحتاج مراجعة."
            : "توجد كلمات مشتركة في وصف المشكلة؛ المطابقة غير مؤكدة.",
        demo_url: demo ? `/demos/${demo.id}/` : null,
        review_notes: [
          r.users ? "عدد المستخدمين يحتاج تحققًا من السعة." : "",
          r.integrations ? "التكاملات تحتاج مراجعة منفصلة." : "",
        ].filter(Boolean),
      };
    })
    .filter((p) => p.score > 0)
    .sort((a, b) => a.gaps.length - b.gaps.length || b.score - a.score)
    .slice(0, 3);
  let outcome =
    !r.business || !r.problem
      ? "clarification"
      : ranked.length
        ? ranked[0].kind
        : "new_solution";
  if (
    /نصيحه|خطوات بسيطه|بدون تطبيق|جدول بسيط|\b(advice|simple steps|without an app|simple spreadsheet)\b/.test(
      normalize(r.problem || ""),
    )
  )
    outcome = "advice";
  const questions: string[] = [],
    question_fields: string[] = [];
  const ask = (field: string, value: unknown, label: string) => {
    if (
      (value === null ||
        value === "" ||
        (Array.isArray(value) && !value.length)) &&
      !r.skipped_fields.includes(field as any) &&
      questions.length < 2
    ) {
      questions.push(label);
      question_fields.push(field);
    }
  };
  ask("business", r.business, "ما طبيعة نشاطك؟");
  ask("problem", r.problem, "ما المشكلة التي تريد حلها؟");
  ask("offline", r.offline, "هل العمل دون اتصال ضروري؟");
  ask("users", r.users, "كم شخصًا سيستخدم الحل؟");
  ask("platforms", r.platforms, "هل تحتاج الهاتف أم الكمبيوتر؟");
  ask("workflow", r.workflow, "كيف تنفّذ المهمة حاليًا؟");
  ask("integrations", r.integrations, "هل تحتاج ربطًا بخدمات أو أنظمة أخرى؟");
  ask("timing", r.timing, "هل لديك موعد مستهدف؟");
  const summary = `النشاط: ${r.business || "غير معروف"}\nالمشكلة: ${r.problem || "غير معروفة"}\nالطريقة الحالية: ${r.workflow || "غير معروفة"}\nالمستخدمون: ${r.users || "غير معروف"}\nالمنصات: ${r.platforms.join("، ") || "غير معروفة"}\nدون اتصال: ${r.offline === null ? "غير معروف" : r.offline ? "ضروري" : "غير ضروري"}\nالتكاملات: ${r.integrations || "غير معروفة"}\nالموعد: ${r.timing || "غير محدد"}\nالميزانية: ${r.budget || "غير محددة"}`;
  const result = {
    mode: providerStatus === "ready" ? assistantMode() : "structured_search",
    provider_status: providerStatus,
    solution_source: localPlan ? "local" : solution ? "ai" : null,
    requirements: r,
    solution,
    outcome,
    questions,
    question_fields,
    summary: solution ? summary + "\n\n" + solutionBrief(solution, locale) : summary,
    unknowns: Object.entries(r)
      .filter(([key, v]) => key !== "skipped_fields" && (v === null || v === "" || (Array.isArray(v) && !v.length)))
      .map(([k]) => k),
    recommendations: ["advice", "clarification"].includes(outcome)
      ? []
      : ranked.map(({ score, gaps, ...p }) => p),
    advice:
      outcome === "advice"
        ? [
            "دوّن خطوات العمل وحدد موضع التأخير.",
            "ابدأ بجدول بسيط بصلاحيات واضحة ونسخة احتياطية.",
          ]
        : [],
    proposal:
      outcome === "new_solution"
        ? {
            description: `مقترح أولي لنشاط ${r.business}`,
            proposed_features: r.feature_terms.length
              ? r.feature_terms.map((f) => "مقترح: تنظيم " + f)
              : [
                  "تسجيل البيانات ومتابعة حالتها",
                  "عرض ملخص للعمل بصلاحيات مناسبة",
                ],
            open_questions: [
              "ما أقل وظائف تحقق فائدة عملية؟",
              "ما البيانات والتكاملات المطلوبة؟",
            ],
            disclaimer:
              "مقترح أولي يحتاج مراجعة الفريق؛ ليس التزامًا بالتنفيذ أو السعر أو الموعد.",
          }
        : null,
    next_action: "راجع الملخص قبل تأكيد طلب التواصل.",
  };
  if (locale === "ar") return result;
  const tr = translator(locale);
  function display(value: any): any {
    if (typeof value === "string") return tr(value);
    if (Array.isArray(value)) return value.map(display);
    if (value && typeof value === "object")
      return Object.fromEntries(
        Object.entries(value).map(([k, v]) => [k, display(v)]),
      );
    return value;
  }
  const englishSummary = `Business: ${tr(r.business || "غير معروف")}\nProblem: ${r.problem || "Unknown"}\nCurrent workflow: ${tr(r.workflow || "غير معروف")}\nUsers: ${r.users || "Unknown"}\nPlatforms: ${r.platforms.join(", ") || "Unknown"}\nOffline access: ${tr(r.offline === null ? "غير معروف" : r.offline ? "ضروري" : "غير ضروري")}\nIntegrations: ${r.integrations || "Unknown"}\nTimeline: ${r.timing || "Unspecified"}\nBudget: ${r.budget || "Unspecified"}`;
  return {
    ...display(result),
    solution,
    requirements: r,
    summary: solution ? englishSummary + "\n\n" + solutionBrief(solution, locale) : englishSummary,
  } as typeof result;
}
