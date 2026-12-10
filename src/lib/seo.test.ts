import { describe, expect, it } from "vitest";
import { fullTitle, pageSeo } from "./seo";

describe("page titles", () => {
  it('follow "Page | SupaChefs"', () => {
    expect(fullTitle("FAQs")).toBe("FAQs | SupaChefs");
    expect(pageSeo({ title: "About us", path: "/about" }).title).toEqual({
      absolute: "About us | SupaChefs",
    });
  });
  it("keep a CMS title that already names the site", () => {
    expect(fullTitle("About SupaChefs")).toBe("About SupaChefs");
  });
});

describe("Open Graph", () => {
  it("carries the page URL and the default share image", () => {
    const og = pageSeo({ title: "FAQs", path: "/faqs", description: "d" })
      .openGraph as Record<string, unknown>;
    expect(og.url).toBe("/faqs");
    expect(og.images).toEqual([
      expect.objectContaining({ url: "/opengraph-image", width: 1200 }),
    ]);
  });
  it("uses the CMS image when one is set", () => {
    const og = pageSeo({
      title: "x",
      path: "/",
      image: "https://cdn.supachefs.com/og.jpg",
    }).openGraph as Record<string, unknown>;
    expect(og.images).toEqual(["https://cdn.supachefs.com/og.jpg"]);
  });
});
