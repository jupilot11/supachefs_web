import { describe, expect, it } from "vitest";
import { IMAGE_CDN_HOSTS, imagesConfig, isOptimizable } from "./image-hosts";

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

describe("imagesConfig (next.config images)", () => {
  const images = imagesConfig("https://api.supachefs.com");
  it("allows exactly the CDN hosts plus the API host, no wildcard", () => {
    const hosts = (images.remotePatterns ?? []).map((p) => p.hostname);
    expect(hosts).toEqual(["api.supachefs.com", ...IMAGE_CDN_HOSTS]);
    expect(hosts.some((h) => h.includes("*"))).toBe(false);
  });
  it("serves AVIF first, then WebP", () => {
    expect(images.formats).toEqual(["image/avif", "image/webp"]);
  });
});
