// The CDN hosts the API returns image URLs on (production and staging). next.config.ts allows exactly these,
// plus the API host itself, in images.remotePatterns. No imports: next.config.ts loads this file.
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
