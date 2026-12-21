import type { NextConfig } from "next";

// The CDN hosts the API returns image URLs on (production and staging). next.config.ts allows exactly these,
// plus the API host itself, in images.remotePatterns. Type imports only: next.config.ts loads this file.
export const IMAGE_CDN_HOSTS = [
  "cdn.supachefs.com",
  "staging-cdn.supachefs.com",
];

/** True when next/image may resize this URL (a site path or an https URL on our CDN). */
export function isOptimizable(src: string): boolean {
  if (src.startsWith("/")) return true;
  try {
    const url = new URL(src);
    return url.protocol === "https:" && IMAGE_CDN_HOSTS.includes(url.hostname);
  } catch {
    return false;
  }
}

/**
 * next.config.ts's `images` block. It lives here so tests never import next.config: the Hostinger build
 * rewrites that file's default export, and `next build` type-checks the tests too.
 */
export function imagesConfig(
  apiBase: string,
): NonNullable<NextConfig["images"]> {
  return {
    // AVIF first (smaller), WebP for browsers without it.
    formats: ["image/avif", "image/webp"],
    // next/image only serves hosts listed here: the API host, plus the exact CDN hosts above.
    // Photos on any other host render unoptimized.
    remotePatterns: [
      new URL(`${apiBase}/**`),
      ...IMAGE_CDN_HOSTS.map((hostname) => ({
        protocol: "https" as const,
        hostname,
      })),
    ],
  };
}
