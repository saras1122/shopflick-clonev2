import type { NextConfig } from "next";

// ADR-0002: the browser only talks to this origin; /api/* is forwarded to Spring Boot.
// Rewrites are resolved when the app is built, so Docker passes BACKEND_URL as a build argument.
const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8080";

// PRD §6, TC-SEC-03: page headers. Next's inline bootstrap scripts need 'unsafe-inline' without nonces, and
// nonces would force dynamic rendering (guides/content-security-policy). No upgrade-insecure-requests: the
// Docker stack serves plain HTTP. The API (/api/*) sets its own headers in Spring Security.
const isDev = process.env.NODE_ENV === "development";
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const pageHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async headers() {
    return [{ source: "/((?!api/).*)", headers: pageHeaders }];
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },
};

export default nextConfig;
