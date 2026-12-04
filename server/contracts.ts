import { z } from "zod";
const text = (max: number) => z.string().trim().max(max).default("");
export const enquirySchema = z
  .object({
    idempotency_key: z.uuid(),
    kind: z.enum([
      "purchase",
      "customization",
      "new_solution",
      "maintenance",
      "general",
    ]),
    source: z
      .enum(["direct", "project", "assistant", "services"])
      .default("direct"),
    name: z.string().trim().min(2).max(120),
    email: z.union([z.email(), z.literal("")]).default(""),
    phone: text(30)
      .transform((v) =>
        v
          .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
          .replace(/[\s()\-]/g, ""),
      )
      .refine((v) => !v || /^\+?\d{8,15}$/.test(v), "رقم الهاتف غير صالح"),
    business: text(200),
    problem: text(4000),
    summary: z.string().trim().min(5).max(16000),
    budget: text(120),
    timing: text(120),
    project_ids: z
      .array(z.number().int().positive())
      .max(3)
      .default([])
      .refine((ids) => new Set(ids).size === ids.length),
    consent: z.literal(true),
    reviewed: z.literal(true),
    conversation_id: z.uuid().nullable().optional(),
    conversation_token: text(100),
  })
  .strict()
  .refine((v) => v.email || v.phone, "أدخل بريدًا أو رقم هاتف")
  .refine(
    (v) => v.kind !== "new_solution" || (v.business && v.problem),
    "حدد النشاط والمشكلة",
  )
  .refine(
    (v) =>
      !["purchase", "customization"].includes(v.kind) || v.project_ids.length,
    "اختر المشروع",
  );
export const requirementsSchema = z
  .object({
    goal: z.enum(["find", "solve"]).default("find"),
    business: z.string().max(200).nullable().default(null),
    problem: z.string().max(4000).nullable().default(null),
    workflow: z.string().max(1000).nullable().default(null),
    users: z.string().max(200).nullable().default(null),
    platforms: z.array(z.string().max(100)).max(5).default([]),
    offline: z.boolean().nullable().default(null),
    integrations: z.string().max(500).nullable().default(null),
    budget: z.string().max(120).nullable().default(null),
    timing: z.string().max(120).nullable().default(null),
    feature_terms: z.array(z.string().max(180)).max(15).default([]),
    skipped_fields: z
      .array(
        z.enum([
          "offline",
          "users",
          "platforms",
          "workflow",
          "integrations",
          "timing",
        ]),
      )
      .max(6)
      .default([]),
  })
  .strict();
export type Requirements = z.infer<typeof requirementsSchema>;
export const startSchema = z
  .object({
    consent: z.literal(true),
    external_ai_consent: z.boolean().default(false),
    external_ai_provider: z.enum(["gemini", "zai"]).optional(),
    site_guide: z.literal(true).optional(),
    goal: z.enum(["find", "solve"]).default("find"),
  })
  .strict();
export const messageSchema = z
  .object({
    conversation_id: z.uuid(),
    token: z.string().min(20).max(100),
    message: text(4000),
    requirements: requirementsSchema.optional(),
  })
  .strict();
export const handoffSchema = z
  .object({
    conversation_id: z.uuid(),
    token: z.string().min(20).max(100),
    summary: z.string().trim().min(5).max(16000),
    project_ids: z.array(z.number().int().positive()).max(3),
    solution_requested: z.boolean().default(false),
    kind:z.enum(["general","purchase","customization","new_solution","maintenance"]).default("general"),
  })
  .strict();
export const states = [
  "new",
  "review",
  "contacted",
  "awaiting",
  "offered",
  "agreed",
  "progress",
  "completed",
  "closed",
] as const;
export const updateEnquirySchema = z
  .object({
    status: z.enum(states).optional(),
    closure_reason: text(4000),
    assigned_to: z.number().int().positive().nullable().optional(),
    note: text(4000),
  })
  .strict();
