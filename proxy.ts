import { NextResponse, type NextRequest } from "next/server";

const PROBE_PATH =
  /(?:^|\/)\.(?!well-known(?:\/|$))|(?:\.(?:php|asp|aspx|jsp|cgi|sql|sqlite3?|bak|old|orig|swp|env|ini|log|yml|yaml|toml))\/?$|\/wp-(?:admin|login|content|includes)|\/(?:phpmyadmin|phpinfo|xmlrpc\.php)|(?:^|\/)\.\.(?:\/|$)/i;

export function proxy(request: NextRequest) {
  if (["TRACE", "TRACK"].includes(request.method.toUpperCase())) {
    return new NextResponse("Method Not Allowed", {
      status: 405,
      headers: { "Cache-Control": "no-store", Allow: "GET, POST, HEAD, OPTIONS" },
    });
  }

  let pathname = request.nextUrl.pathname;
  try {
    pathname = decodeURIComponent(pathname);
  } catch {
    return new NextResponse("Bad Request", { status: 400 });
  }

  if (PROBE_PATH.test(pathname) || pathname.includes("\0")) {
    return new NextResponse("Not Found", {
      status: 404,
      headers: {
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const localeEntry = /^\/(en|ar)\/?$/.exec(pathname);
  if (localeEntry && ["GET", "HEAD"].includes(request.method)) {
    const destination = request.nextUrl.clone();
    destination.pathname = "/";
    const response = NextResponse.redirect(destination);
    response.cookies.set("demavio_locale", localeEntry[1], {
      path: "/",
      maxAge: 31536000,
      sameSite: "lax",
      secure: request.nextUrl.protocol === "https:",
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|static/).*)"],
};
