import { lookup } from "node:dns/promises";
import https from "node:https";
import { all, one, run, insert, transaction, now } from "./db";
import { settings } from "./catalog";
import { ServiceError } from "./security";

function publicV4(address: string) {
  const n = address.split(".").map(Number);
  return (
    n.length === 4 &&
    n.every((v) => Number.isInteger(v) && v >= 0 && v <= 255) &&
    ![0, 10, 127].includes(n[0]) &&
    n[0] < 224 &&
    !(n[0] === 169 && n[1] === 254) &&
    !(n[0] === 172 && n[1] >= 16 && n[1] <= 31) &&
    !(n[0] === 192 && n[1] === 168) &&
    !(n[0] === 100 && n[1] >= 64 && n[1] <= 127) &&
    !(n[0] === 198 && [18, 19].includes(n[1]))
  );
}
export async function checkDemoUrl(value: string): Promise<boolean> {
  const url = new URL(value);
  if (
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    !["", "443"].includes(url.port) ||
    !(process.env.DEMO_ALLOWED_HOSTS || "")
      .split(",")
      .map((s) => s.trim())
      .includes(url.hostname)
  )
    return false;
  const addresses = await lookup(url.hostname, { all: true, family: 4 });
  if (!addresses.length || addresses.some((r) => !publicV4(r.address)))
    return false;
  return new Promise((resolve) => {
    // Pin the checked address, and do not follow redirects into another network.
    const request = https.request(
      url,
      {
        method: "HEAD",
        lookup: ((_: unknown, options: any, callback: any) =>
          options?.all
            ? callback(null, [{ address: addresses[0].address, family: 4 }])
            : callback(null, addresses[0].address, 4)) as any,
      },
      (response) => {
        response.resume();
        resolve(
          !!response.statusCode &&
            response.statusCode >= 200 &&
            response.statusCode < 300,
        );
      },
    );
    request.setTimeout(5000, () => request.destroy());
    request.on("error", () => resolve(false));
    request.end();
  });
}
export async function maintain({
  checkDemos = false,
}: { checkDemos?: boolean } = {}) {
  const result = {
    expired_sessions: 0,
    expired_resets: 0,
    expired_handoffs: 0,
    expired_conversations: 0,
    expired_enquiries: 0,
    demos_checked: 0,
    demos_failed: 0,
    retention_enabled: false,
  };
  await transaction(async () => {
    // One worker at a time, including a manually triggered run.
    const site = (await one(
      "SELECT * FROM platform_app_sitesettings WHERE id=1 FOR UPDATE",
    ))!;
    result.retention_enabled =
      !!site.privacy_approved &&
      !!(await one(
        "SELECT id FROM platform_app_contentpage WHERE slug='privacy' AND approved=1",
      ));
    result.expired_sessions = (
      await run("DELETE FROM node_sessions WHERE expires<?", Date.now())
    ).changes;
    result.expired_resets = (
      await run("DELETE FROM node_password_resets WHERE expires<?", Date.now())
    ).changes;
    result.expired_handoffs = (
      await run("DELETE FROM node_handoffs WHERE expires<?", Date.now())
    ).changes;
    if (result.retention_enabled) {
      const expired = await all(
        "SELECT id FROM platform_app_enquiry WHERE closed_at IS NOT NULL AND closed_at<?",
        new Date(
          Date.now() - site.closed_enquiry_days * 86400000,
        ).toISOString(),
      );
      for (const e of expired) {
        for (const table of [
          "platform_app_internalnote",
          "platform_app_enquirystatushistory",
          "platform_app_enquiryprojectsnapshot",
        ])
          await run(`DELETE FROM ${table} WHERE enquiry_id=?`, e.id);
        await run("DELETE FROM platform_app_enquiry WHERE id=?", e.id);
        result.expired_enquiries++;
      }
      const conversations = await all(
        "SELECT id FROM platform_app_conversation c WHERE NOT EXISTS(SELECT 1 FROM platform_app_enquiry e WHERE e.conversation_id=c.id) AND (c.expires_at<? OR c.created_at<?)",
        now(),
        new Date(Date.now() - site.conversation_days * 86400000).toISOString(),
      );
      for (const c of conversations) {
        await run(
          "DELETE FROM platform_app_message WHERE conversation_id=?",
          c.id,
        );
        await run("DELETE FROM platform_app_conversation WHERE id=?", c.id);
        result.expired_conversations++;
      }
    }
    await run("DELETE FROM node_limits WHERE expires<?", Date.now());
  });
  if (checkDemos) {
    const demos = await all(
      "SELECT id,url FROM platform_app_demoendpoint WHERE local_fixture=0 AND status='active'",
    );
    for (const d of demos) {
      let ok = false;
      try {
        ok = await checkDemoUrl(d.url);
      } catch {
        /* A failed external check never disrupts the catalog. */
      }
      await run(
        "UPDATE platform_app_demoendpoint SET last_checked_at=?,last_check_ok=? WHERE id=? AND url=?",
        now(),
        +ok,
        d.id,
        d.url,
      );
      result.demos_checked++;
      if (!ok) result.demos_failed++;
    }
  }
  await insert("node_maintenance_runs", {
    created_at: now(),
    result: JSON.stringify(result),
  });
  return result;
}
