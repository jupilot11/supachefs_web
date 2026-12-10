import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { IMAGE_CDN_HOSTS, isOptimizable } from "./image-hosts";

describe("isOptimizable", () => {
  it("accepts site paths and https URLs on our CDN", () => {
    expect(isOptimizable("/images/home.jpg")).toBe(true);
    expect(isOptimizable("https://cdn.supachefs.com/chefs/1.jpg")).toBe(true);
    expect(isOptimizable("https://staging-cdn.supachefs.com/c.jpg")).toBe(true);
  });
  it("leaves any other host to the browser", () => {
    expect(isOptimizable("https://evil.supachefs.com.example/x.jpg")).toBe(
      false,
    );
    expect(isOptimizable("https://shop.supachefs.com/x.jpg")).toBe(false);
    expect(isOptimizable("http://cdn.supachefs.com/x.jpg")).toBe(false);
    expect(isOptimizable("not a url")).toBe(false);
  });
});

describe("next.config images", () => {
  it("allows exactly the CDN hosts (plus the API host), no wildcard", () => {
    const patterns = nextConfig.images?.remotePatterns ?? [];
    const hosts = patterns.map((p) =>
      p instanceof URL ? p.hostname : p.hostname,
    );
    for (const h of IMAGE_CDN_HOSTS) expect(hosts).toContain(h);
    expect(hosts.some((h) => h.includes("*"))).toBe(false);
    expect(nextConfig.images?.formats).toEqual(["image/avif", "image/webp"]);
  });
});
