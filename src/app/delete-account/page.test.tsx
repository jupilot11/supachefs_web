import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { getSettings } from "@/lib/cms";
import { settingsFixture } from "@/lib/cms/fixtures";
import { loadPageOrNull } from "@/lib/cms/route";
import type { Page as CmsPage } from "@/lib/cms/schemas";
import Page, { generateMetadata } from "./page";

vi.mock("@/lib/cms", () => ({ getSettings: vi.fn() }));
vi.mock("@/lib/cms/route", () => ({ loadPageOrNull: vi.fn() }));

afterEach(() => vi.clearAllMocks());

const PHONE = "aspect-[10/17]";
const step = (title: string, image_url: string | null) => ({
  title,
  body: `${title} text`,
  chips: [],
  image_url,
});
const cmsPage = (items: ReturnType<typeof step>[]): CmsPage => ({
  slug: "delete-account",
  title: "Delete account",
  seo: { title: "Delete your account", description: "", og_image_url: null },
  sections: [
    {
      key: "steps",
      type: "steps",
      data: { eyebrow: "", title: "Delete it in the app", body: "", items },
    },
  ],
  updated_at: "2026-12-21T09:00:00+08:00",
});

async function render({
  page = null as CmsPage | null,
  email = "admin@supachefs.com" as string | null,
} = {}) {
  vi.mocked(loadPageOrNull).mockResolvedValue(page);
  vi.mocked(getSettings).mockResolvedValue({
    ...settingsFixture,
    contact: { ...settingsFixture.contact, email },
  });
  const html = renderToStaticMarkup(await Page());
  const text = html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");
  return { html, text };
}
const stepsList = (html: string) =>
  /<ol[^>]*>([\s\S]*?)<\/ol>/.exec(html)?.[1] ?? "";

describe("delete-account page", () => {
  it("names the app as it appears on the store listing, under one h1", async () => {
    const { html, text } = await render();
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(text).toContain("Delete your SupaChefs account");
    expect(text).toContain("Supachefs: Homemade Food Cebu");
  });

  it("shows the admin's steps with each screenshot in a phone frame", async () => {
    const { html } = await render({
      page: cmsPage([
        step("Open Settings", "https://cdn.supachefs.com/site/one.jpg"),
        step("Tap Delete Account", "https://cdn.supachefs.com/site/two.jpg"),
        step("Confirm", "https://cdn.supachefs.com/site/three.jpg"),
      ]),
    });
    const steps = stepsList(html);
    expect(steps.match(/<li[\s>]/g)).toHaveLength(3);
    expect(steps.split(PHONE)).toHaveLength(4);
    for (const f of ["one.jpg", "two.jpg", "three.jpg"])
      expect(steps).toContain(f);
    expect(steps).toContain("Confirm: app screen");
  });

  it("shows plain numbered steps, not empty phone frames, before any screenshot is uploaded", async () => {
    const { html } = await render({
      page: cmsPage([step("Open Settings", null), step("Confirm", null)]),
    });
    expect(stepsList(html).match(/<li[\s>]/g)).toHaveLength(2);
    expect(html).not.toContain(PHONE);
  });

  it("still shows the built-in steps when the CMS page is unpublished, down or has no steps", async () => {
    for (const page of [null, cmsPage([])]) {
      const { html, text } = await render({ page });
      const steps = stepsList(html);
      expect(steps.match(/<li[\s>]/g)).toHaveLength(3);
      const order = ["Open Settings", "Tap Delete Account", "Confirm"].map(
        (s) => steps.indexOf(s),
      );
      expect(
        order.every((i, n) => i >= 0 && (n === 0 || i > order[n - 1])),
      ).toBe(true);
      expect(text).toContain("tap Profile at the bottom, then Settings");
      expect(html).not.toContain(PHONE);
    }
  });

  it("offers deletion by email at the address set in the admin, with the subject filled in", async () => {
    const { html, text } = await render({ email: "help@supachefs.com" });
    expect(html).toContain(
      'href="mailto:help@supachefs.com?subject=Delete%20my%20account"',
    );
    expect(text).toContain("help@supachefs.com");
    expect(html).not.toContain("privacy@supachefs.com");
    expect(text).toContain("You don't need to reinstall or open the app");
    expect(text).toContain("15 working days");
  });

  it("falls back to the default address when the admin left the contact email empty", async () => {
    const { html } = await render({ email: null });
    expect(html).toContain(
      'href="mailto:admin@supachefs.com?subject=Delete%20my%20account"',
    );
  });

  it("says what is deleted and what is kept, with each period", async () => {
    const { html, text } = await render();
    expect(text).toContain("What we delete");
    expect(text).toContain("bank and GCash payout details");
    for (const [record, period] of [
      [
        "Orders, payments, refunds, cash-outs and tax records",
        "At least 5 years",
      ],
      ["Food-safety incident reports", "5 years"],
      ["Support messages and complaints", "2 years after they're resolved"],
      ["Device and log data", "Up to 13 months"],
    ])
      expect(html).toMatch(
        new RegExp(
          `<th scope="row"[^>]*>${record}</th><td[^>]*>${period.replace("'", "&#x27;")}</td>`,
        ),
      );
    // wipe() leaves orders as they are: say so, and never claim kept records hold no contact details
    expect(text).toContain(
      "Past orders keep the delivery address and phone number given for each order",
    );
    expect(text).not.toContain("no longer show your name or contact details");
    expect(html).toContain('href="/privacy"');
  });

  it("takes its title and description from the admin, with its own canonical", async () => {
    const page = cmsPage([]);
    page.seo = {
      title: "Close your account",
      description: "How to close it.",
      og_image_url: null,
    };
    vi.mocked(loadPageOrNull).mockResolvedValue(page);
    const metadata = await generateMetadata();
    expect(metadata.title).toEqual({
      absolute: "Close your account | SupaChefs",
    });
    expect(metadata.description).toBe("How to close it.");
    expect(metadata.alternates?.canonical).toBe("/delete-account");
  });

  it("keeps its built-in title and description when the CMS page can't be loaded", async () => {
    vi.mocked(loadPageOrNull).mockResolvedValue(null);
    const metadata = await generateMetadata();
    expect(metadata.title).toEqual({
      absolute: "Delete your account | SupaChefs",
    });
    expect(metadata.description).toMatch(/delete your SupaChefs account/i);
    expect(metadata.alternates?.canonical).toBe("/delete-account");
  });
});
