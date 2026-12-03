import { z } from "zod";
import type { Locale } from "./translations";

const translatedFields = [
  "name",
  "description",
  "problem",
  "audience",
  "story",
  "limitations",
  "operating_requirements",
  "roles",
  "offer_rights",
  "offer_installation",
  "offer_hosting",
  "offer_support",
  "offer_updates",
  "price_notes",
  "title",
  "body",
  "alt",
  "platform",
  "cleanup_policy",
  "label",
] as const;
export const translationsSchema = z
  .object({
    en: z
      .object(
        Object.fromEntries(
          translatedFields.map((key) => [
            key,
            z.string().trim().max(50000).optional(),
          ]),
        ),
      )
      .strict()
      .optional(),
  })
  .strict();
export function readTranslations(value: unknown): Record<string, any> {
  try {
    return translationsSchema.parse(
      typeof value === "string" ? JSON.parse(value) : value || {},
    );
  } catch {
    return {};
  }
}
/** Only translated display fields are applied; URLs, permissions and identifiers cannot be overridden. */
export function localizeContent<T>(value: T, locale: Locale): T {
  if (Array.isArray(value))
    return value.map((v) => localizeContent(v, locale)) as T;
  if (!value || typeof value !== "object") return value;
  const record = value as Record<string, any>;
  const translated =
    locale === "en" ? readTranslations(record.translations).en || {} : {};
  return Object.fromEntries(
    Object.entries(record).map(([key, item]) => [
      key,
      key === "translations"
        ? readTranslations(item)
        : translatedFields.includes(key as any) &&
            typeof translated[key] === "string" &&
            translated[key].trim()
          ? translated[key]
          : localizeContent(item, locale),
    ]),
  ) as T;
}

export const publicUrl = z
  .string()
  .trim()
  .max(200)
  .refine((value) => {
    try {
      const u = new URL(value);
      return u.protocol === "https:" && !u.username && !u.password;
    } catch {
      return false;
    }
  }, "استخدم رابط HTTPS عامًا صالحًا.");
export const mediaPath = z
  .string()
  .max(100)
  .regex(
    /^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_.-]+\.(?:png|jpg|jpeg|gif|webp|mp4|webm)$/,
  )
  .refine((v) => !v.includes(".."));
export const mediaSchema = z
  .object({
    kind: z.enum(["image", "video"]),
    image: z.union([mediaPath, z.literal("")]).default(""),
    url: z.union([publicUrl, z.literal("")]).default(""),
    alt: z.string().trim().min(1).max(250),
    order: z.number().int().min(0).max(1000).default(0),
    translations: translationsSchema.default({}),
  })
  .strict()
  .refine((v) => !!v.image || !!v.url, "أضف ملفًا أو رابطًا للوسائط.");
export const demoSchema = z
  .object({
    kind: z.enum(["live", "representation", "video", "install"]),
    status: z.enum(["active", "disabled", "maintenance"]),
    url: z.union([publicUrl, z.literal("")]).default(""),
    local_fixture: z.boolean().default(false),
    platform: z.string().trim().min(1).max(100),
    roles: z.string().trim().min(1).max(200),
    description: z.string().trim().min(1).max(4000),
    isolation_approved: z.boolean().default(false),
    cleanup_policy: z.string().trim().min(1).max(4000),
    session_minutes: z.number().int().min(1).max(240).default(30),
    translations: translationsSchema.default({}),
  })
  .strict()
  .superRefine((v, ctx) => {
    if (v.local_fixture) {
      if (
        process.env.DEMAVIO_SHOW_FIXTURES !== "true" ||
        v.kind !== "representation"
      )
        ctx.addIssue({
          code: "custom",
          message: "التمثيل المحلي متاح لأمثلة التطوير فقط.",
        });
    } else {
      if (!v.url)
        ctx.addIssue({ code: "custom", message: "رابط التجربة مطلوب." });
      if (v.status === "active" && v.kind !== "video" && !v.isolation_approved)
        ctx.addIssue({
          code: "custom",
          message: "اعتمد عزل التجربة قبل تفعيلها.",
        });
      if (v.url) {
        try {
          if (
            !(process.env.DEMO_ALLOWED_HOSTS || "")
              .split(",")
              .map((s) => s.trim())
              .includes(new URL(v.url).hostname)
          )
            ctx.addIssue({
              code: "custom",
              message: "أضف نطاق التجربة إلى DEMO_ALLOWED_HOSTS أولًا.",
            });
        } catch {
          ctx.addIssue({
            code: "custom",
            message: "استخدم رابط HTTPS عامًا صالحًا.",
          });
        }
      }
    }
  });
export const downloadSchema = z
  .object({
    label: z.string().trim().min(1).max(180),
    url: publicUrl,
    approved: z.boolean().default(false),
    translations: translationsSchema.default({}),
  })
  .strict();
