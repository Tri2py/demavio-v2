import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { requireStaff } from "@/server/auth";
import { ServiceError, serviceErrorHeaders, rateLimit, verifyOrigin } from "@/server/security";
import {
  getTelegramAdminStatus,
  sendTelegramTestNotification,
} from "@/server/telegram";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const operation_id = randomUUID();
  try {
    const session = req.cookies.get("demavio_session")?.value;
    const user = await requireStaff(session, ["administrator"]);
    await rateLimit("telegram:status:" + user.id, 30, 60);
    const status = await getTelegramAdminStatus(true);
    return NextResponse.json(
      { telegram: status, operation_id },
      { status: 200, headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    if (err instanceof ServiceError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message }, operation_id },
        { status: err.status, headers: serviceErrorHeaders(err) },
      );
    }
    return NextResponse.json(
      { error: { code: "server_error", message: "تعذر فحص حالة تيليجرام." }, operation_id },
      { status: 500 },
    );
  }
}

export async function POST(req: NextRequest) {
  const operation_id = randomUUID();
  try {
    verifyOrigin(req.headers, req.url);
    const session = req.cookies.get("demavio_session")?.value;
    const user = await requireStaff(session, ["administrator"]);
    await rateLimit("telegram:test:" + user.id, 10, 60);
    const result = await sendTelegramTestNotification(user, "/admin/");
    const status = await getTelegramAdminStatus(false);
    return NextResponse.json(
      { result, telegram: status, operation_id },
      { status: result.ok ? 200 : 502, headers: { "Cache-Control": "no-store" } },
    );
  } catch (err) {
    if (err instanceof ServiceError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message }, operation_id },
        { status: err.status, headers: serviceErrorHeaders(err) },
      );
    }
    return NextResponse.json(
      { error: { code: "server_error", message: "تعذر إرسال إشعار التجربة." }, operation_id },
      { status: 500 },
    );
  }
}
