import { after, NextRequest, NextResponse } from "next/server";
import { createStaff } from "@/server/staff";
import { requireStaff, authorizeStaff, currentStaff } from "@/server/auth";
import { randomUUID } from "node:crypto";
import { z, ZodError } from "zod";
import { all, one, run, insert, transaction, now } from "@/server/db";
import {
  projects,
  search,
  publicProject,
  settings,
  taxonomies,
} from "@/server/catalog";
import {
  ServiceError,
  rateLimit,
  token,
  hash,
  verifyPassword,
  dummyPasswordVerify,
  verifyConversation,
  verifyOrigin,
  clientFingerprint,
  audit,
  administrator,
  permittedEnquiries,
} from "@/server/security";
import { saveEnquiry, enquiryDetail, updateEnquiry } from "@/server/enquiries";
import {
  requirementsSchema,
  startSchema,
  messageSchema,
  handoffSchema,
} from "@/server/contracts";
import { workflow } from "@/server/assistant";
import { assistantMode, configuredAssistantProvider } from "@/server/assistant-provider";
import { solutionSchema } from "@/server/solution";
import { requestKind } from "@/server/discovery";
import { saveProject, saveContent, saveSettings } from "@/server/admin";
import {
  enquiryPage,
  enquiriesCsv,
  updateStaff,
  revisions,
  restoreRevision,
  operationsSummary,
  saveAssistantSettings,
  reindex,
  saveEvaluation,
  runEvaluations,
} from "@/server/admin-operations";
import { localizeContent, translationsSchema } from "@/server/content";
import { trackEnquiry } from "@/server/enquiry-status";
import {
  sendTelegramNotification,
  senderFromUser,
  sendTelegramTestNotification,
} from "@/server/telegram";
export const runtime = "nodejs";
export const maxDuration = 60;
export const dynamic = "force-dynamic";
function sessionCookieOptions(req: NextRequest) {
  const secure =
    process.env.PUBLIC_ORIGIN?.startsWith("https:") ||
    req.nextUrl.protocol === "https:" ||
    req.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() === "https";
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure,
    path: "/",
  };
}
function parsePositiveId(segment: string | undefined): number {
  if (!segment || !/^[1-9]\d{0,11}$/.test(segment)) {
    throw new ServiceError("not_found", "المسار غير متاح.", 404);
  }
  const n = Number(segment);
  if (!Number.isSafeInteger(n) || n <= 0) {
    throw new ServiceError("not_found", "المسار غير متاح.", 404);
  }
  return n;
}
async function handler(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const operation_id = randomUUID(),
    { path } = await params,
    route = path.join("/"),
    write = req.method === "POST",
    fp = clientFingerprint(req.headers),
    cookieOptions = sessionCookieOptions(req);
  const reply = (data: object, status = 200) =>
    NextResponse.json(
      { ...data, operation_id },
      {
        status,
        headers: {
          "Cache-Control": "no-store",
          "X-Operation-ID": operation_id,
        },
      },
    );
  try {
    let body: unknown;
    if (write) {
      verifyOrigin(req.headers, req.url);
      if (!req.headers.get("content-type")?.startsWith("application/json"))
        throw new ServiceError("invalid_content_type", "أرسل JSON.", 415);
      if (Number(req.headers.get("content-length") || 0) > 262144)
        throw new ServiceError("body_too_large", "الطلب كبير جدًا.", 413);
      const raw = await req.text();
      if (Buffer.byteLength(raw) > 262144)
        throw new ServiceError("body_too_large", "الطلب كبير جدًا.", 413);
      try {
        body = JSON.parse(raw);
      } catch {
        throw new ServiceError("invalid_json", "بيانات غير صالحة.");
      }
    }
    if (route === "health" && !write) {
      await one("SELECT 1 AS ok");
      return reply({ status: "ok", runtime: "nodejs" });
    }
    if (route === "configuration" && !write) {
      const s = await settings();
      return reply({
        name: s.name,
        primary_color: s.primary_color,
        assistant_enabled: !!s.assistant_enabled,
        demos_enabled: !!s.demos_enabled,
        assistant_mode: assistantMode(),
        whatsapp_available: !!s.whatsapp_number,
        language:
          req.cookies.get("demavio_locale")?.value === "en" ? "en" : "ar",
        direction:
          req.cookies.get("demavio_locale")?.value === "en" ? "ltr" : "rtl",
        contact_url: "/contact/",
      });
    }
    if (route === "taxonomies" && !write) {
      const terms = localizeContent(await taxonomies(), req.cookies.get("demavio_locale")?.value === "en" ? "en" : "ar");
      return reply({
        taxonomies: Object.fromEntries(
          await Promise.all(
            ["business", "type", "platform", "technology", "tag"].map(
              async (kind) => [
                kind,
terms
                  .filter((t) => t.kind === kind)
                  .map(({ slug, name }) => ({ slug, name })),
              ],
            ),
          ),
        ),
      });
    }
    if (route === "projects" && !write) {
      const result = await search(
        req.nextUrl.searchParams,
        req.cookies.get("demavio_locale")?.value === "en" ? "en" : "ar",
      );
      return reply({ ...result, results: result.results.map(publicProject) });
    }
    if (path[0] === "projects" && path.length === 2 && !write) {
      const p = (await projects()).find((p) => p.slug === path[1]);
      if (!p) throw new ServiceError("not_found", "المشروع غير متاح.", 404);
      return reply({
        project: localizeContent(
          publicProject(p),
          req.cookies.get("demavio_locale")?.value === "en" ? "en" : "ar",
        ),
      });
    }
    if (path[0] === "content" && path.length === 2 && !write) {
      if (
        !["services", "about", "faq", "privacy", "demo-terms"].includes(path[1])
      )
        throw new ServiceError("not_found", "الصفحة غير متاحة.", 404);
      const page = await one(
        "SELECT slug,title,body,updated_at,translations FROM platform_app_contentpage WHERE slug=? AND approved=1",
        path[1],
      );
      if (!page) throw new ServiceError("not_found", "الصفحة غير متاحة.", 404);
      return reply({
        page: localizeContent(
          page,
          req.cookies.get("demavio_locale")?.value === "en" ? "en" : "ar",
        ),
      });
    }
    const session = req.cookies.get("demavio_session")?.value;
    if (
      write &&
      ["auth/forgot-password", "auth/reset-password"].includes(route)
    ) {
      await rateLimit("auth-recovery:ip:" + fp, 15, 900);
      const { requestPasswordReset, finishPasswordReset } =
        await import("@/server/password-recovery");
      return reply(
        await (route === "auth/forgot-password"
          ? requestPasswordReset(body)
          : finishPasswordReset(body)),
      );
    }
    if (route === "auth/login" && write) {
      const d = z
        .object({
          email: z.string().trim().max(254).pipe(z.email()),
          password: z.string().min(1).max(256),
        })
        .strict()
        .parse(body);
      await rateLimit("login:ip:" + fp, 20, 300);
      await rateLimit("login:" + hash(d.email.toLowerCase()), 8, 300);
      const u = await one(
        "SELECT * FROM platform_app_adminuser WHERE lower(email)=? AND is_active=1 AND is_staff=1",
        d.email.toLowerCase(),
      );
      const validPassword = u ? verifyPassword(d.password, u.password) : (dummyPasswordVerify(d.password), false);
      if (!u || !validPassword)
        throw new ServiceError(
          "invalid_login",
          "بيانات الدخول غير صحيحة.",
          401,
        );
      if (process.env.REQUIRE_ADMIN_OTP === "true")
        throw new ServiceError(
          "otp_required",
          "دخول هذا الحساب يتطلب إعداد المصادقة الثنائية في نسخة Node.",
          503,
        );
      const raw = token();
      await run("DELETE FROM node_sessions WHERE expires<?", Date.now());
      await insert("node_sessions", {
        token_hash: hash(raw),
        user_id: u.id,
        expires: Date.now() + 8 * 3600000,
      });
      await audit("staff_login", String(u.id), u.id);
      const response = reply({ authenticated: true });
      response.cookies.set("demavio_session", raw, {
        ...cookieOptions,
        maxAge: 8 * 3600,
      });
      return response;
    }
    if (route === "auth/logout" && write) {
      if (session)
        await run(
          "DELETE FROM node_sessions WHERE token_hash=?",
          hash(session),
        );
      const response = reply({ authenticated: false });
      response.cookies.set("demavio_session", "", {
        ...cookieOptions,
        maxAge: 0,
      });
      return response;
    }
    if (route === "enquiries/track" && write) {
      await rateLimit("tracking:ip:" + fp, 30, 300);
      return reply(await trackEnquiry(body));
    }
    if (route === "enquiries" && write) {
      const d = body as Record<string, unknown>;
      const result = await saveEnquiry(body, async () => {
        await rateLimit("enquiry:ip:" + fp, 25, 3600);
        await rateLimit(
          "enquiry:" + hash(String(d?.email || d?.phone || "anonymous")),
          10,
        );
      });
      if (result.created) {
        const staffUser = session ? await currentStaff(session) : null;
        const kindMap: Record<string, string> = {
          general: "General Inquiry",
          purchase: "Project Inquiry",
          customization: "Project Customization",
          new_solution: "New Solution Request",
          maintenance: "Maintenance & Support",
        };
        const kindLabel = kindMap[String(d?.kind || "general")] || "Contact Form";
        const extraLines = [
          d?.business ? `Business: ${String(d.business)}` : "",
          d?.problem ? `Problem: ${String(d.problem)}` : "",
          d?.budget ? `Budget: ${String(d.budget)}` : "",
          d?.timing ? `Timing: ${String(d.timing)}` : "",
        ].filter(Boolean);
        const content = [String(d?.summary || ""), ...extraLines]
          .filter(Boolean)
          .join("\n\n");
        await sendTelegramNotification({
          sender: senderFromUser(staffUser, {
            name: typeof d?.name === "string" ? d.name : undefined,
            email: typeof d?.email === "string" ? d.email : undefined,
            phone: typeof d?.phone === "string" ? d.phone : undefined,
          }),
          type: kindLabel,
          subject: `Enquiry ${result.reference}`,
          message: content || "New enquiry submitted.",
          pageUrl: "/contact/",
          dedupeKey: `enquiry:${result.reference}`,
        });
      }
      const response = reply(result);
      if (result.created && req.cookies.get("demavio_handoff")?.value) {
        response.cookies.set("demavio_handoff", "", {
          ...cookieOptions,
          maxAge: 0,
        });
      }
      return response;
    }
    if (route === "assistant/start" && write) {
      const d = startSchema.parse(body),
        s = await settings();
      if (!s.assistant_enabled)
        throw new ServiceError(
          "disabled",
          "البحث الموجه غير متاح حاليًا.",
          503,
        );
      await rateLimit("assistant:start:ip:" + fp, 40, 3600);
      await rateLimit("assistant:start:global", 200, 3600);
      const id = randomUUID(),
        secret = token();
      const provider = configuredAssistantProvider();
      const consentProvider = d.external_ai_consent && provider &&
        (d.external_ai_provider === provider || (!d.external_ai_provider && provider === "gemini"))
        ? provider : null;
      const legacyConsent = d.external_ai_consent && !d.external_ai_provider && !provider;
      await insert("platform_app_conversation", {
        id: id.replaceAll("-", ""),
        token_hash: hash(secret),
        consent: 1,
        external_ai_consent: Number(Boolean(consentProvider) || legacyConsent),
        external_ai_provider: consentProvider,
        requirements: JSON.stringify(
          requirementsSchema.parse({ goal: d.goal }),
        ),
        message_count: 0,
        expires_at: new Date(
          Date.now() + s.conversation_days * 86400000,
        ).toISOString(),
        created_at: now(),
      });
      return reply({
        conversation_id: id,
        token: secret,
        mode: assistantMode(consentProvider),
        prompt: "صف نشاطك والمشكلة التي تريد حلها.",
      });
    }
    if (route === "assistant/message" && write) {
      const d = messageSchema.parse(body),
        s = await settings();
      if (!s.assistant_enabled)
        throw new ServiceError("disabled", "البحث الموجه غير متاح.", 503);
      await rateLimit("assistant:msg:ip:" + fp, 120, 3600);
      await rateLimit(
        "assistant:daily:" + new Date().toISOString().slice(0, 10),
        s.assistant_daily_limit,
        86400,
      );
      const output = await transaction(async () => {
        await run(
          "SELECT id FROM platform_app_conversation WHERE id=? FOR UPDATE",
          d.conversation_id.replaceAll("-", ""),
        );
        const c = await verifyConversation(d.conversation_id, d.token);
        const provider = configuredAssistantProvider();
        const hasProviderConsent = Boolean(c.external_ai_consent && provider &&
          provider === (c.external_ai_provider ?? "gemini"));
        if (c.message_count >= s.assistant_conversation_limit)
          throw new ServiceError(
            "limit",
            "وصلت المحادثة إلى الحد المتاح.",
            429,
          );
        const result = await workflow(
          requirementsSchema.parse(JSON.parse(c.requirements)),
          d.message,
          d.requirements,
          req.cookies.get("demavio_locale")?.value === "en" ? "en" : "ar",
          hasProviderConsent,
          solutionSchema.safeParse(JSON.parse(c.solution || "null")).data || null,
        );
        await run(
          "UPDATE platform_app_conversation SET requirements=?,solution=?,message_count=message_count+1 WHERE id=?",
          JSON.stringify(result.requirements),
          JSON.stringify(result.solution),
          c.id,
        );
        await insert("platform_app_message", {
          conversation_id: c.id,
          role: "user",
          text: d.message,
          created_at: now(),
        });
        await insert("platform_app_message", {
          conversation_id: c.id,
          role: "assistant",
          text: JSON.stringify(result),
          created_at: now(),
        });
        await audit("assistant_message", c.id);
        return result;
      });
      const notify = async () => {
        const staffUser = session ? await currentStaff(session) : null;
        await sendTelegramNotification({
          sender: senderFromUser(staffUser),
          type: "Guided Assistant Message",
          subject: `Conversation ${d.conversation_id.slice(0, 8)}`,
          message: d.message.trim() || "Updated structured requirements",
          pageUrl: "/assistant/",
        });
      };
      if (process.env.NODE_ENV === "test") await notify();
      else after(notify);
      return reply(output);
    }
    if (route === "assistant/handoff" && write) {
      const d = handoffSchema.parse(body);
      const conversation = await verifyConversation(d.conversation_id, d.token);
      const requirements = requirementsSchema.parse(
        JSON.parse(conversation.requirements),
      );
      if (d.solution_requested && !solutionSchema.safeParse(JSON.parse(conversation.solution || "null")).success)
        throw new ServiceError("solution_unavailable", "اطلب إعداد الحل مجددًا قبل إرساله للتنفيذ.", 409);
      const availableProjects = await projects();
      if (
        d.project_ids.some((id) => !availableProjects.some((p) => p.id === id))
      )
        throw new ServiceError(
          "project_unavailable",
          "راجع المشاريع المختارة.",
          409,
        );
      const raw = token();
      await run("DELETE FROM node_handoffs WHERE expires<?", Date.now());
      await insert("node_handoffs", {
        token_hash: hash(raw),
        content: JSON.stringify({
          summary: d.summary,
          project_ids: d.project_ids,
          conversation_id: d.conversation_id,
          conversation_token: d.token,
          kind: d.solution_requested ? "new_solution" : availableProjects.some(p => d.project_ids.includes(p.id) && ["showcase", "development"].includes(p.availability))
            ? requestKind(availableProjects.filter(p => d.project_ids.includes(p.id)).map(p => ({ availability: p.availability })))
            : d.kind,
          business: requirements.business || "",
          problem: requirements.problem || "",
          budget: requirements.budget || "",
          timing: requirements.timing || "",
        }),
        expires: Date.now() + 3600000,
      });
      const staffUser = session ? await currentStaff(session) : null;
      await sendTelegramNotification({
        sender: senderFromUser(staffUser),
        type: "Assistant Handoff",
        subject: d.solution_requested
          ? "Solution Implementation Handoff"
          : "Project Discovery Handoff",
        message: d.summary || "Assistant summary handed off to contact form.",
        pageUrl: "/assistant/",
        dedupeKey: `handoff:${d.conversation_id}:${hash(d.summary).slice(0, 12)}`,
      });
      const response = reply({
        url: "/contact/?source=assistant",
        enquiry_saved: false,
      });
      response.cookies.set("demavio_handoff", raw, {
        ...cookieOptions,
        maxAge: 3600,
      });
      return response;
    }
    if (route === "whatsapp/open" && write) {
      await rateLimit("whatsapp:ip:" + fp, 25, 3600);
      const d = z
          .object({
            project_id: z.number().int().positive().optional(),
            summary: z.string().max(280).default(""),
          })
          .strict()
          .parse(body),
        s = await settings();
      if (!s.whatsapp_number)
        throw new ServiceError("unavailable", "قناة واتساب غير مفعلة.", 503);
      const p = d.project_id
        ? (await projects()).find((p) => p.id === d.project_id)
        : null;
      if (d.project_id && !p)
        throw new ServiceError("not_found", "المشروع غير متاح.", 404);
      await audit("whatsapp_opened");
      const staffUser = session ? await currentStaff(session) : null;
      await sendTelegramNotification({
        sender: senderFromUser(staffUser),
        type: "WhatsApp Inquiry",
        subject: p ? p.name : "General WhatsApp Inquiry",
        message: d.summary.trim() || "Visitor initiated a WhatsApp message.",
        pageUrl: p ? p.url : "/projects/",
      });
      return reply({
        url: `https://wa.me/${s.whatsapp_number}?text=${encodeURIComponent(d.summary + (p ? "\n" + (process.env.PUBLIC_ORIGIN || "") + p.url : ""))}`,
        enquiry_saved: false,
        event: "whatsapp_opened",
      });
    }
    if (path[0] === "admin") {
      const user = await requireStaff(session);
      if (route === "admin/users" && write) {
        authorizeStaff(user, ["administrator"]);
        return reply(await createStaff(user, body));
      }
      if (route === "admin/enquiries" && !write) {
        return reply(await enquiryPage(user, req.nextUrl.searchParams));
      }
      if (route === "admin/enquiries/export" && !write) {
        const result = await enquiryPage(user, req.nextUrl.searchParams, true);
        await audit("enquiries_exported", "", user.id);
        return new NextResponse(enquiriesCsv(result.results), {
          headers: {
            "Content-Type": "text/csv; charset=utf-8",
            "Content-Disposition": 'attachment; filename="enquiries.csv"',
            "Cache-Control": "no-store",
          },
        });
      }
      if (path[1] === "users" && path.length === 3 && write)
        return reply(await updateStaff(user, parsePositiveId(path[2]), body));
      if (route === "admin/operations" && !write)
        return reply(await operationsSummary(user));
      if (route === "admin/telegram/test" && write) {
        await rateLimit("telegram:test:" + user.id, 10, 60);
        return reply(await sendTelegramTestNotification(user, "/admin/"));
      }
      if (route === "admin/assistant/settings" && write)
        return reply(await saveAssistantSettings(user, body));
      if (route === "admin/assistant/reindex" && write)
        return reply(await reindex(user));
      if (route === "admin/assistant/evaluations") {
        authorizeStaff(user, ["administrator"]);
        return reply(
          write
            ? await saveEvaluation(user, body)
            : {
                cases: await all(
                  "SELECT id,name,message,expected,approved,fixture FROM platform_app_assistantevaluationcase ORDER BY id DESC LIMIT 100",
                ),
                runs: await all(
                  "SELECT id,passed,total,created_at,results FROM platform_app_assistantevaluationrun ORDER BY id DESC LIMIT 10",
                ),
              },
        );
      }
      if (route === "admin/assistant/evaluate" && write)
        return reply(await runEvaluations(user));
      if (path[1] === "testimonials") {
        authorizeStaff(user, ["administrator", "editor"]);
        if (!write)
          return reply({
            results: await all(
              "SELECT * FROM platform_app_testimonial ORDER BY id DESC",
            ),
          });
        const d = z
          .object({
            attribution: z.string().trim().min(1).max(180),
            text: z.string().trim().min(1).max(4000),
            approval_evidence: z.string().trim().max(4000),
            approved: z.boolean(),
          })
          .strict()
          .parse(body);
        if (d.approved && !d.approval_evidence)
          throw new ServiceError(
            "approval_required",
            "أضف دليل الموافقة قبل نشر الشهادة.",
          );
        if (path[2]) {
          const testimonialId = parsePositiveId(path[2]);
          if (
            !(
              await run(
                "UPDATE platform_app_testimonial SET attribution=?,text=?,approval_evidence=?,approved=? WHERE id=?",
                d.attribution,
                d.text,
                d.approval_evidence,
                +d.approved,
                testimonialId,
              )
            ).changes
          )
            throw new ServiceError("not_found", "الشهادة غير موجودة.", 404);
        } else
          await insert("platform_app_testimonial", {
            ...d,
            approved: +d.approved,
          });
        await audit("testimonial_updated", path[2] || "", user.id);
        return reply({ saved: true });
      }
      if (path[1] === "taxonomies" && path.length === 3 && write) {
        authorizeStaff(user, ["administrator", "editor"]);
        const d = z
          .object({
            name: z.string().trim().min(1).max(100),
            translations: translationsSchema,
          })
          .strict()
          .parse(body);
        const taxonomyId = parsePositiveId(path[2]);
        if (
          !(
            await run(
              "UPDATE platform_app_taxonomy SET name=?,translations=? WHERE id=?",
              d.name,
              JSON.stringify(d.translations),
              taxonomyId,
            )
          ).changes
        )
          throw new ServiceError("not_found", "التصنيف غير موجود.", 404);
        await audit("taxonomy_updated", String(taxonomyId), user.id);
        return reply({ saved: true });
      }
      if (
        path[1] === "projects" &&
        path[3] === "revisions" &&
        path.length === 4 &&
        !write
      )
        return reply({ revisions: await revisions(user, parsePositiveId(path[2])) });
      if (
        path[1] === "projects" &&
        path[3] === "restore" &&
        path.length === 4 &&
        write
      ) {
        const d = z
          .object({ revision_id: z.number().int().positive() })
          .strict()
          .parse(body);
        return reply({
          project: await restoreRevision(user, parsePositiveId(path[2]), d.revision_id),
        });
      }
      if (path[1] === "enquiries" && path.length === 3) {
        const id = parsePositiveId(path[2]);
        return reply({
          enquiry: write
            ? await updateEnquiry(user, id, body)
            : await enquiryDetail(user, id),
        });
      }
      if (path[1] === "projects") {
        authorizeStaff(user, ["administrator", "editor"]);
        if (write)
          return reply({
            project: await saveProject(
              user,
              path[2] ? parsePositiveId(path[2]) : null,
              body,
            ),
          });
        return reply({ results: await projects(true) });
      }
      if (route === "admin/content") {
        authorizeStaff(user, ["administrator", "editor"]);
        return reply(
          write
            ? await saveContent(user, body)
            : { results: await all("SELECT * FROM platform_app_contentpage") },
        );
      }
      if (route === "admin/settings") {
        authorizeStaff(user, ["administrator"]);
        return reply(
          write
            ? await saveSettings(user, body)
            : { settings: await settings() },
        );
      }
      if (route === "admin/taxonomies" && write) {
        authorizeStaff(user, ["administrator", "editor"]);
        const d = z
          .object({
            kind: z.enum(["business", "type", "platform", "technology", "tag"]),
            name: z.string().trim().min(1).max(100),
            slug: z
              .string()
              .regex(/^[a-z0-9-]+$/)
              .max(100),
            translations: translationsSchema.optional(),
          })
          .strict()
          .parse(body);
        const id = await insert("platform_app_taxonomy", {
          ...d,
          translations: JSON.stringify(d.translations || {}),
        });
        await audit("taxonomy_created", String(id), user.id);
        return reply({ id });
      }
      if (route === "admin/sessions/revoke" && write) {
        authorizeStaff(user, ["administrator"]);
        const d = z
          .object({ user_id: z.number().int().positive() })
          .strict()
          .parse(body);
        await run("DELETE FROM node_sessions WHERE user_id=?", d.user_id);

        await audit("sessions_revoked", String(d.user_id), user.id);
        return reply({ revoked: true });
      }
    }
    throw new ServiceError("not_found", "المسار غير متاح.", 404);
  } catch (error) {
    if (error instanceof ZodError)
      return reply(
        {
          error: {
            code: "validation_error",
            message: "راجع الحقول المطلوبة.",
            fields: error.flatten().fieldErrors,
          },
        },
        400,
      );
    if (error instanceof ServiceError)
      return reply(
        { error: { code: error.code, message: error.message } },
        error.status,
      );
    console.error(
      "Demavio request failed",
      operation_id,
      error instanceof Error ? error.name : "Error",
    );
    return reply(
      {
        error: {
          code: "server_error",
          message: "تعذر إتمام العملية. أعد المحاولة بنفس الطلب.",
        },
      },
      503,
    );
  }
}
export { handler as GET, handler as POST };
