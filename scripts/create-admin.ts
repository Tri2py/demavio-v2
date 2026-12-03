import { loadEnvConfig } from "@next/env";
loadEnvConfig(process.cwd());
import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { db, one, insert, now } from "../server/db";
import { passwordHash } from "../server/security";
const rl = createInterface({ input: stdin, output: stdout });
try {
  const username = (await rl.question("Administrator username: ")).trim();
  const email = (await rl.question("Administrator email: "))
    .trim()
    .toLowerCase();
  // Password comes from a short-lived environment variable, never a CLI argument or log.
  const password = process.env.DEMAVIO_ADMIN_PASSWORD || "";
  if (!/^[\w.@+-]{2,150}$/.test(username) || !email.includes("@"))
    throw new Error("Valid username and email required.");
  if (password.length < 12 || password.length > 256 || /^\d+$/.test(password))
    throw new Error(
      "Set DEMAVIO_ADMIN_PASSWORD to a unique password of at least 12 characters before running this command.",
    );
  if (
    await one(
      "SELECT id FROM platform_app_adminuser WHERE username=?",
      username,
    )
  )
    throw new Error("Username already exists. No changes made.");
  await insert("platform_app_adminuser", {
    username,
    email,
    password: passwordHash(password),
    first_name: "",
    last_name: "",
    is_staff: 1,
    is_superuser: 1,
    is_active: 1,
    role: "administrator",
    date_joined: now(),
    last_login: null,
  });
  delete process.env.DEMAVIO_ADMIN_PASSWORD;
  console.log(
    "Administrator created. Remove DEMAVIO_ADMIN_PASSWORD from your shell environment.",
  );
} finally {
  rl.close();
  await db().end();
}
