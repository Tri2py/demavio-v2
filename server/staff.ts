import { z } from "zod";
import { randomUUID } from "node:crypto";
import { insert, now, transaction, run } from "./db";
import type { Row } from "./db";
import { authorizeStaff } from "./auth";
import { passwordHash, audit, ServiceError, rateLimit } from "./security";
export const staffSchema = z
  .object({
    email: z
      .string()
      .trim()
      .max(254)
      .pipe(z.email())
      .transform((v) => v.toLowerCase()),
    password: z.string().min(12).max(128),
    name: z.string().trim().min(2).max(120),
    role: z.enum(["administrator", "editor", "handler"]),
  })
  .strict();
export async function createStaff(actor: Row, input: unknown) {
  authorizeStaff(actor, ["administrator"]);
  const d = staffSchema.parse(input);
  await rateLimit("staff-create:" + actor.id, 20);
  try {
    return await transaction(async () => {
      const id = await insert("platform_app_adminuser", {
        username: "staff_" + randomUUID(),
        password: passwordHash(d.password),
        email: d.email,
        first_name: d.name,
        last_name: "",
        role: d.role,
        is_superuser: d.role === "administrator" ? 1 : 0,
        is_active: 1,
        is_staff: 1,
        date_joined: now(),
        last_login: null,
      });
      await audit("staff_created", String(id), actor.id);
      return { created: true, user: { id, email: d.email, role: d.role } };
    });
  } catch (e) {
    if ((e as { code?: string }).code === "23505")
      throw new ServiceError(
        "duplicate_account",
        "يوجد حساب بهذا البريد الإلكتروني.",
        409,
      );
    throw e;
  }
}
