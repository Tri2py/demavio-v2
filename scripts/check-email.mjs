import nextEnv from "@next/env";
import nodemailer from "nodemailer";
nextEnv.loadEnvConfig(process.cwd());
const required = ["SMTP_HOST", "SMTP_FROM", "SMTP_USER", "SMTP_PASSWORD"];
const missing = required.filter((key) => !process.env[key]);
if (missing.length) {
  console.error("Add these values to .env.local: " + missing.join(", "));
  process.exitCode = 1;
} else {
  const mail = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    requireTLS: process.env.SMTP_SECURE !== "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD },
    connectionTimeout: 5000,
    greetingTimeout: 5000,
    socketTimeout: 10000,
  });
  try {
    await mail.verify();
    console.log("SMTP connection and authentication verified. No email sent.");
  } catch (error) {
    console.error(
      "SMTP verification failed:",
      error.code || "connection_error",
    );
    process.exitCode = 1;
  } finally {
    mail.close();
  }
}
