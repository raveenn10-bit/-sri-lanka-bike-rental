import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
