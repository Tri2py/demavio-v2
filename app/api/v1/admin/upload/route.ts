import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/server/auth";
import { storeUpload } from "@/server/uploads";
import { ServiceError, serviceErrorHeaders, rateLimit, audit, verifyOrigin } from "@/server/security";
export const runtime = "nodejs";
export async function POST(request: NextRequest) {
  try {
    verifyOrigin(request.headers, request.url);
    const user = await requireStaff(
      request.cookies.get("demavio_session")?.value,
      ["administrator", "editor"],
    );
    if (Number(request.headers.get("content-length") || 0) > 51 * 1024 * 1024)
      throw new ServiceError("file_too_large", "الملف كبير جدًا.", 413);
    await rateLimit(`uploads:${user.id}`, 60);
    const data = await request.formData(),
      file = data.get("file");
    if (!(file instanceof File))
      throw new ServiceError("invalid_media", "اختر ملفًا للرفع.");
    const result = await storeUpload(file);
    await audit("media_uploaded", result.path, user.id);
    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    const e =
      error instanceof ServiceError
        ? error
        : new ServiceError("upload_failed", "تعذر رفع الملف.", 500);
    return NextResponse.json(
      { error: { code: e.code, message: e.message } },
      { status: e.status, headers: serviceErrorHeaders(e) },
    );
  }
}
