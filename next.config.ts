import type { NextConfig } from "next";
import { execSync } from "node:child_process";

// Same value for browser and server code of one build (the commit), used to detect a newer deployment.
const build = process.env.WORKERS_CI_COMMIT_SHA || (() => { try { return execSync("git rev-parse HEAD", { stdio: ["ignore", "pipe", "ignore"] }).toString().trim(); } catch { return ""; } })();

const nextConfig: NextConfig = {
  env: { NEXT_PUBLIC_BUILD: build },
  images: {
    unoptimized: true,
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },
  async headers() {
    const noindex = [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }];
    return [
      { source: "/admin/:path*", headers: noindex },
      { source: "/erp/:path*", headers: noindex },
      { source: "/pos/:path*", headers: noindex },
      { source: "/customer/:path*", headers: noindex },
      { source: "/api/admin/:path*", headers: noindex },
      { source: "/api/pos/:path*", headers: noindex },
      { source: "/api/customer/:path*", headers: noindex },
      { source: "/api/portal-auth", headers: noindex },
      { source: "/api/cron/:path*", headers: noindex },
      { source: "/api/sms/:path*", headers: noindex },
      {
        source: "/sw.js",
        headers: [
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Service-Worker-Allowed",
            value: "/",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          {
            key: "X-Frame-Options",
            value: "SAMEORIGIN",
          },
          {
            key: "X-Content-Type-Options",
            value: "nosniff",
          },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
