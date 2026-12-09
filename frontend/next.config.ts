import type { NextConfig } from "next";

// ADR-0002: the browser only talks to this origin; /api/* is forwarded to Spring Boot.
// Rewrites are resolved when the app is built, so Docker passes BACKEND_URL as a build argument.
const backendUrl = process.env.BACKEND_URL ?? "http://localhost:8080";

const nextConfig: NextConfig = {
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${backendUrl}/api/:path*` }];
  },
};

export default nextConfig;
