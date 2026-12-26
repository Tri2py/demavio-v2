import { NextRequest, NextResponse } from "next/server";
import { projects } from "@/server/catalog";
import {
  audit,
  verifyOrigin,
  rateLimit,
  clientFingerprint,
  ServiceError,
  serviceErrorHeaders,
} from "@/server/security";
import type { Row } from "@/server/db";
export const runtime = "nodejs";
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    verifyOrigin(request.headers, request.url);
  } catch {
    return new NextResponse("Forbidden", { status: 403 });
  }
  try {
    await rateLimit("demo-launch:ip:" + clientFingerprint(request.headers), 60, 3600);
  } catch (error) {
    if (error instanceof ServiceError && error.status === 429)
      return new NextResponse(error.message, {
        status: 429,
        headers: serviceErrorHeaders(error),
      });
    return new NextResponse("Demo temporarily unavailable", {
      status: 503,
      headers: { "Cache-Control": "no-store" },
    });
  }
  const origin = process.env.PUBLIC_ORIGIN || new URL(request.url).origin;
  const { id } = await params;
  if (!/^[1-9]\d{0,11}$/.test(id))
    return new NextResponse("Demo unavailable", { status: 404 });
  const project = (await projects()).find((p) =>
    p.demos.some((d: Row) => d.id === Number(id)),
  );
  const demo = project?.demos.find((d: Row) => d.id === Number(id));
  if (!demo?.available)
    return new NextResponse("Demo unavailable", { status: 404 });
  await audit("demo_started", id);
  return NextResponse.redirect(
    demo.local_fixture ? new URL(`/demos/${id}/open/`, origin) : demo.url,
    303,
  );
}
