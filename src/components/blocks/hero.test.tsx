import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { settingsFixture } from "@/lib/cms/fixtures";
import type { Section } from "@/lib/cms/schemas";
import { renderSection } from "./registry";

const hero = (extra: object = {}): Section => ({
  key: "hero",
  type: "hero",
  data: {
    eyebrow: "ABOUT SUPACHEFS",
    title: "The best food in Cebu was always in someone's home.",
    body: "",
    primary_cta: null,
    secondary_cta: null,
    image_url: null,
    image_caption: "The team sharing lunch from three different chefs",
    ...extra,
  },
});
const html = (section: Section, slug = "about") =>
  renderToStaticMarkup(
    renderSection(section, { settings: settingsFixture, slug }),
  );

describe("about hero (banner)", () => {
  it("shows no photo box and no caption while no photo is set", () => {
    const out = html(hero());
    expect(out).toContain("ABOUT SUPACHEFS");
    expect(out).not.toContain("The team sharing lunch");
    expect(out).not.toContain("PHOTO");
    expect(out).not.toContain('preserveAspectRatio="none"');
    expect(out).not.toContain("<img");
    expect(out).not.toContain("lg:grid-cols-");
  });

  it("swaps in the CMS photo with a plain caption once one is uploaded", () => {
    const out = html(
      hero({ image_url: "https://cdn.supachefs.com/site/team.jpg" }),
    );
    expect(out).toContain("team.jpg");
    expect(out).toContain("The team sharing lunch from three different chefs");
    expect(out).not.toContain("PHOTO ·");
    expect(out).not.toContain('preserveAspectRatio="none"');
  });

  it("omits the chip when there is no caption", () => {
    const out = html(
      hero({
        image_url: "https://cdn.supachefs.com/site/team.jpg",
        image_caption: "",
      }),
    );
    expect(out).toContain("team.jpg");
    expect(out).not.toContain("bg-white/95");
  });
});

describe("other heroes", () => {
  it("keep the two-column layout and draw no placeholder tile without a photo", () => {
    const out = html(hero(), "home");
    expect(out).not.toContain("PHOTO ·");
    expect(out).not.toContain('preserveAspectRatio="none"');
  });
});
