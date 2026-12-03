import { z } from "zod";
import nodemailer from "nodemailer";
import { hash, token, rateLimit, ServiceError, passwordHash } from "./security";
import { one, run, transaction } from "./db";
import { resetEmail } from "./reset-email";
export function mailConfigured() {
  return !!(process.env.SMTP_HOST && process.env.SMTP_FROM &&
    (process.env.SMTP_HOST!=='smtp.gmail.com'||(process.env.SMTP_USER&&process.env.SMTP_PASSWORD)));
}
export async function requestPasswordReset(input: unknown) {
  const { email } = z
    .object({
      email: z
        .string()
        .trim()
        .max(254)
        .pipe(z.email())
        .transform((v) => v.toLowerCase()),
    })
    .strict()
    .parse(input);
  await rateLimit("password-reset:" + hash(email), 3, 3600);
  await rateLimit("password-reset:global", 30, 3600);
  if (!mailConfigured())
    throw new ServiceError(
      "mail_unavailable",
      "إرسال رسائل الاستعادة غير مفعّل حاليًا. تواصل مع مدير المنصة.",
      503,
    );
  const user = await one(
    "SELECT id,email FROM platform_app_adminuser WHERE lower(email)=? AND is_active=1 AND is_staff=1",
    email,
  );
  if (user) {
    const secret = token();
    await run("DELETE FROM node_password_resets WHERE expires<?", Date.now());
    await run(
      "INSERT INTO node_password_resets(token_hash,user_id,expires) VALUES(?,?,?)",
      hash(secret),
      user.id,
      Date.now() + 15 * 60000,
    );
    const link = new URL("/admin/reset-password/", process.env.PUBLIC_ORIGIN);
    link.hash = "token=" + secret;
    const mail = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: process.env.SMTP_SECURE === "true",
      requireTLS: process.env.SMTP_SECURE !== "true",
      connectionTimeout: 5000,
      greetingTimeout: 5000,
      socketTimeout: 10000,
      auth: process.env.SMTP_USER
        ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD }
        : undefined,
    });
    try {
      await mail.sendMail({
        from: process.env.SMTP_FROM,
        to: user.email,
        ...resetEmail(link),
      });
    } catch {
      await run(
        "DELETE FROM node_password_resets WHERE token_hash=?",
        hash(secret),
      );
      // No recipient, password or reset token in logs; keep the public response uniform.
      console.error("password_reset_delivery_failed");
    }
  }
  return { accepted: true };
}
export async function finishPasswordReset(input: unknown) {
  const d = z
    .object({
      token: z.string().regex(/^[a-f0-9]{64}$/),
      password: z.string().min(12).max(128),
      confirm: z.string(),
    })
    .strict()
    .parse(input);
  if (d.password !== d.confirm)
    throw new ServiceError("password_mismatch", "كلمتا المرور غير متطابقتين.");
  await rateLimit("password-update:" + hash(d.token), 5, 900);
  const encoded = passwordHash(d.password);
  await transaction(async () => {
    const reset = await one(
      "SELECT r.user_id FROM node_password_resets r JOIN platform_app_adminuser u ON u.id=r.user_id WHERE r.token_hash=? AND r.expires>? AND u.is_active=1 AND u.is_staff=1 FOR UPDATE OF r,u",
      hash(d.token),
      Date.now(),
    );
    if (!reset)
      throw new ServiceError(
        "invalid_recovery",
        "رابط الاستعادة غير صالح أو انتهت صلاحيته أو استُخدم من قبل. اطلب رابطًا جديدًا.",
        401,
      );
    await run(
      "UPDATE platform_app_adminuser SET password=? WHERE id=?",
      encoded,
      reset.user_id,
    );
    await run(
      "DELETE FROM node_password_resets WHERE user_id=?",
      reset.user_id,
    );
    await run("DELETE FROM node_sessions WHERE user_id=?", reset.user_id);
  });
  return { updated: true };
}
