import { loadEnvConfig } from "@next/env";
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { db, one, run, transaction } from "../server/db";
import { passwordHash } from "../server/security";
loadEnvConfig(process.cwd());
const rl = createInterface({ input: stdin, output: stdout });
try {
  const email = (await rl.question("Existing admin email: "))
    .trim()
    .toLowerCase();
  const password = process.env.DEMAVIO_ADMIN_PASSWORD || "";
  if (password.length < 12 || password.length > 128)
    throw new Error(
      "Set DEMAVIO_ADMIN_PASSWORD to a strong password (12–128 characters).",
    );
  await transaction(async () => {
    const user = await one(
      "SELECT id FROM platform_app_adminuser WHERE lower(email)=? AND is_active=1 AND is_staff=1 FOR UPDATE",
      email,
    );
    if (!user)
      throw new Error(
        "No active staff account found. Use npm run admin:create for a new administrator.",
      );
    await run(
      "UPDATE platform_app_adminuser SET password=? WHERE id=?",
      passwordHash(password),
      user.id,
    );
    await run("DELETE FROM node_sessions WHERE user_id=?", user.id);
    await run("DELETE FROM node_password_resets WHERE user_id=?", user.id);
  });
  console.log("Local password updated; previous sessions revoked.");
} finally {
  rl.close();
  delete process.env.DEMAVIO_ADMIN_PASSWORD;
  await db().end();
}
