import { NextRequest, NextResponse } from "next/server";
import { readMedia } from "@/server/uploads";
export const runtime = "nodejs";
// A storage object may belong to an unpublished draft. Never let a shared
// cache retain a full object, a byte range or an unsuccessful lookup.
const privateHeaders = { "Cache-Control": "private, no-store" };
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  try {
    const { bytes, mime } = await readMedia((await params).path.join("/"));
    const headers = {
      "Content-Type": mime,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cross-Origin-Resource-Policy": "same-origin",
      ...privateHeaders,
      "Accept-Ranges": "bytes",
    };
    const range = req.headers.get("range");
    if (range) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(range);
      const invalidRange = () =>
        new NextResponse(null, {
          status: 416,
          headers: {
            ...privateHeaders,
            "Content-Range": `bytes */${bytes.length}`,
          },
        });
      if (!match || (!match[1] && !match[2])) return invalidRange();
      const start = match[1]
        ? Number(match[1])
        : Math.max(0, bytes.length - Number(match[2]));
      const end =
        match[1] && match[2]
          ? Math.min(Number(match[2]), bytes.length - 1)
          : bytes.length - 1;
      if (
        !Number.isSafeInteger(start) ||
        !Number.isSafeInteger(end) ||
        start > end ||
        start >= bytes.length
      )
        return invalidRange();
      return new NextResponse(new Uint8Array(bytes.subarray(start, end + 1)), {
        status: 206,
        headers: {
          ...headers,
          "Content-Range": `bytes ${start}-${end}/${bytes.length}`,
          "Content-Length": String(end - start + 1),
        },
      });
    }
    return new NextResponse(new Uint8Array(bytes), {
      headers: { ...headers, "Content-Length": String(bytes.length) },
    });
  } catch {
    return new NextResponse("Not found", {
      status: 404,
      headers: privateHeaders,
    });
  }
}
