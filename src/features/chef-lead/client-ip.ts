/**
 * The visitor's IP for Laravel's per-IP limit (sent with our secret, so Laravel believes it). The leftmost
 * X-Forwarded-For entry is whatever the browser sent, so it is never used: the host's proxy appends the
 * address it saw on the right. CLIENT_IP_HEADER names a header the host sets itself (e.g. cf-connecting-ip
 * or x-real-ip) and wins when present.
 */
export function clientIpFrom(h: Headers, hostHeader?: string): string {
  const fromHost = hostHeader ? h.get(hostHeader)?.trim() : "";
  if (fromHost) return fromHost;
  const hops = (h.get("x-forwarded-for") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return hops.at(-1) ?? "";
}
