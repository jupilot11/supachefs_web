import type { NextConfig } from "next";
import { IMAGE_CDN_HOSTS } from "./src/lib/image-hosts";

// Same rule as fixturesEnabled() in src/lib/env.ts (a config file cannot import it).
const fixtures =
  process.env.CMS_FIXTURES === "1" &&
  (process.env.NODE_ENV !== "production" ||
    process.env.CMS_FIXTURES_IN_PROD === "1");
// No silent localhost fallback in production: images would build against a host that cannot work.
const apiBase =
  process.env.API_BASE_URL ||
  (process.env.NODE_ENV === "production" && !fixtures
    ? ""
    : "http://localhost:4010");
if (!apiBase)
  throw new Error("API_BASE_URL is required for a production build.");

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Static, nonce-free headers: a nonce CSP needs dynamic rendering and would end the static pages.
  // frame-ancestors 'self': if the Laravel admin embeds a preview, add its origin here.
  // HSTS is left to the host or CDN.
  headers: async () => [
    {
      source: "/:path*",
      headers: [
        {
          key: "Content-Security-Policy",
          value: [
            "frame-ancestors 'self'",
            "base-uri 'self'",
            "object-src 'none'",
            // Scripts only from this site and Cloudflare Turnstile. 'unsafe-inline' stays: Next's inline
            // bootstrap scripts can't carry a nonce on static pages. Dev needs eval for React's tooling.
            `script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com${process.env.NODE_ENV === "production" ? "" : " 'unsafe-eval'"}`,
          ].join("; "),
        },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
  // The header's "How It Works" is a menu with no page of its own; a typed or shared /how-it-works lands on the customer page.
  // Temporary (307), so a How It Works overview page can take the address later.
  redirects: async () => [
    {
      source: "/how-it-works",
      destination: "/how-it-works/customers",
      permanent: false,
    },
  ],
  // The brief's model: fetch() with next.tags / next.revalidate (tag-based ISR).
  // create-next-app enables Cache Components by default, which replaces that model.
  cacheComponents: false,
  partialPrefetching: false,
  images: {
    // AVIF first (smaller), WebP for browsers without it.
    formats: ["image/avif", "image/webp"],
    // next/image only serves hosts listed here: the API host, plus the exact CDN hosts the API returns
    // image URLs on (src/lib/image-hosts.ts). Photos on any other host render unoptimized.
    remotePatterns: [
      new URL(`${apiBase}/**`),
      ...IMAGE_CDN_HOSTS.map((hostname) => ({
        protocol: "https" as const,
        hostname,
      })),
    ],
  },
  // Hostinger kills Turbopack's child-process pool during the Tailwind loader step ("node process exited
  // before we could connect"). Worker threads run inside the Next process instead.
  // shortcut: Next falls back to child processes on Node >= 24.13.1, so keep the host on Node 22.
  experimental: { turbopackPluginRuntimeStrategy: "workerThreads" },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
