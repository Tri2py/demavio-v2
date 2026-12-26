import type { NextConfig } from "next";

const isHttpsOrigin = process.env.PUBLIC_ORIGIN?.startsWith("https:") ?? false;
const isDev = process.env.NODE_ENV !== "production";

const cspDirectives = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "form-action 'self'",
  "img-src 'self' data: https:",
  "media-src 'self' https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  ...(isHttpsOrigin ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: cspDirectives },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  { key: "X-DNS-Prefetch-Control", value: "off" },
  { key: "X-Permitted-Cross-Domain-Policies", value: "none" },
  ...(isHttpsOrigin
    ? [{ key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" }]
    : []),
];

const config: NextConfig = {
  output: "standalone",
  trailingSlash: true,
  poweredByHeader: false,
  serverExternalPackages: ["pg"],
  experimental: {
    agentUpgrade: "security",
  },
  outputFileTracingExcludes: {
    "/*": [
      "./data/**",
      "./.env*",
      "./.git/**",
      "./public/media/**",
    ],
  },
  async redirects() {
    return [
      { source: "/about", destination: "/services/", permanent: true },
      { source: "/about/", destination: "/services/", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: securityHeaders,
      },
      {
        // Checked-in public images and fonts have stable names across releases.
        source: "/static/:path*",
        headers: [{
          key: "Cache-Control",
          value: "public, max-age=3600, s-maxage=86400, stale-while-revalidate=3600",
        }],
      },
    ];
  },
};

export default config;
