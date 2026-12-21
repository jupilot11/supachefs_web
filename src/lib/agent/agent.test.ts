import { describe, expect, it } from "vitest";
import { parse } from "@/lib/cms/client";
import {
  faqFixtures,
  legalFixtures,
  pageFixtures,
  settingsFixture,
} from "@/lib/cms/fixtures";
import {
  faqsSchema,
  pageSchema,
  settingsSchema,
  type Settings,
} from "@/lib/cms/schemas";
import { parseFaqMarkdown, rankFaqs } from "./faq-tool";
import {
  contactMarkdown,
  deleteAccountMarkdown,
  faqsMarkdown,
  legalMarkdown,
  pageMarkdown,
} from "./markdown";
import {
  acceptsMarkdown,
  agentPageFor,
  markdownRoute,
  markdownUrl,
} from "./pages";

const base = "https://supachefs.com";
const settings = parse(settingsSchema, settingsFixture, "settings");
const customers = parse(faqsSchema, faqFixtures.customers, "faqs");
const chefs = parse(faqsSchema, faqFixtures.chefs, "faqs");
const page = (slug: keyof typeof pageFixtures) =>
  parse(pageSchema, pageFixtures[slug], slug);

describe("content negotiation", () => {
  it("serves Markdown only when Accept lists text/markdown with q > 0", () => {
    expect(acceptsMarkdown("text/markdown")).toBe(true);
    expect(acceptsMarkdown("text/markdown;q=0.9, text/html;q=0.8")).toBe(true);
    expect(acceptsMarkdown("TEXT/MARKDOWN")).toBe(true);
    expect(acceptsMarkdown("text/markdown;q=0")).toBe(false);
    // What browsers send
    expect(
      acceptsMarkdown(
        "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      ),
    ).toBe(false);
    expect(acceptsMarkdown(null)).toBe(false);
  });

  it("maps HTML paths and .md URLs to the same page, and nothing else", () => {
    expect(agentPageFor("/")?.path).toBe("/");
    expect(agentPageFor("/index.md")?.path).toBe("/");
    expect(agentPageFor("/how-it-works/chefs.md")?.path).toBe(
      "/how-it-works/chefs",
    );
    expect(agentPageFor("/about/")?.path).toBe("/about");
    expect(agentPageFor("/download")).toBeNull();
    expect(agentPageFor("/llms.txt")).toBeNull();
    expect(agentPageFor("/nope.md")).toBeNull();
    expect(markdownUrl("/")).toBe("/index.md");
    expect(markdownUrl("/faqs")).toBe("/faqs.md");
    expect(markdownRoute(agentPageFor("/")!)).toBe("/md");
    expect(markdownRoute(agentPageFor("/about.md")!)).toBe("/md/about");
  });
});

describe("page Markdown", () => {
  it("renders the home page from its CMS sections, with one top heading and absolute links", () => {
    const md = pageMarkdown(page("home"), "home", {
      base,
      path: "/",
      settings,
      topChefs: [],
      testimonials: [],
    });
    const hero = page("home").sections[0].data as { title: string };
    expect(md.startsWith(`# ${hero.title.replace(/\s*\n\s*/g, " ")}`)).toBe(
      true,
    );
    expect(md.match(/^# /gm)).toHaveLength(1);
    expect(md).not.toMatch(/\]\((\/|#)/); // no relative or bare #anchor links
    expect(md).toContain(`](${base}/#download)`);
    expect(md).not.toMatch(/<[a-z]/i); // no HTML
    // Live sections with no data are left out, like on the page
    expect(md).not.toContain("Recent reviews from our customers");
  });

  it("works out the earnings example from the live platform fee", () => {
    const md = pageMarkdown(page("how-it-works-chefs"), "how-it-works-chefs", {
      base,
      settings: { ...settings, platform_fee_percent: 10 },
    });
    expect(md).toContain("(10%)");
    expect(md).toContain("**You receive**");
    expect(md).not.toContain("[XX%]");
  });

  it("includes FAQ previews when the FAQs are given", () => {
    const md = pageMarkdown(
      page("how-it-works-customers"),
      "how-it-works-customers",
      { base, settings, faqs: { customers, chefs } },
    );
    expect(md).toContain(`### ${customers.groups[0].items[0].question}`);
    expect(md).toContain(`[All FAQs](${base}/faqs)`);
  });

  it("FAQ Markdown parses back into every question for the search tool", () => {
    const md = faqsMarkdown(customers, chefs);
    const all = parseFaqMarkdown(md);
    const count = (f: typeof customers) =>
      f.groups.reduce((n, g) => n + g.items.length, 0);
    expect(all).toHaveLength(count(customers) + count(chefs));
    expect(all.filter((f) => f.audience === "chefs")).toHaveLength(
      count(chefs),
    );
    const first = customers.groups[0].items[0];
    expect(all[0]).toMatchObject({
      audience: "customers",
      topic: customers.groups[0].topic,
      question: first.question,
      answer: first.answer.trim(),
    });
  });

  it("legal pages keep their paragraphs", () => {
    const md = legalMarkdown({
      title: "Terms",
      content: "One.\n\nTwo.",
      updated_at: "2026-11-12T08:00:00+08:00",
    });
    expect(md).toBe("# Terms\n\nLast updated: 2026-11-12\n\nOne.\n\nTwo.\n");
    expect(legalMarkdown({ ...legalFixtures.terms, content: "" })).toContain(
      "being updated",
    );
  });
});

describe("contact Markdown", () => {
  it("lists only the details that are set", () => {
    const md = contactMarkdown(settings);
    expect(md).toContain("- Phone: +63 32 123 4567");
    expect(md).toContain("- Address: 12 Gorordo Ave");
    expect(md).not.toContain("Messenger");
    const bare: Settings = {
      ...settings,
      contact: { email: null, messenger_url: null, phone: null, address: null },
    };
    expect(contactMarkdown(bare)).toContain("being updated");
  });
});

describe("FAQ search tool", () => {
  const faqs = parseFaqMarkdown(faqsMarkdown(customers, chefs));

  it("finds questions from a full-sentence query and ranks question matches first", () => {
    const q = customers.groups[0].items[0].question;
    const hits = rankFaqs(faqs, `hey, ${q.toLowerCase()}`);
    expect(hits[0].question).toBe(q);
    expect(hits.length).toBeLessThanOrEqual(5);
  });

  it("filters by audience and returns nothing for unrelated words", () => {
    expect(
      rankFaqs(faqs, "chef", "chefs").every((h) => h.audience === "chefs"),
    ).toBe(true);
    expect(rankFaqs(faqs, "xylophone zeppelin")).toEqual([]);
  });
});

describe("delete-account Markdown", () => {
  it("has the email route and both lists, even with no CMS page", () => {
    const md = deleteAccountMarkdown(undefined, null, { base });
    expect(md).toContain("## Delete it in the app");
    expect(md).toContain("1. **Open Settings**");
    expect(md).toContain('subject "Delete my account"');
    expect(md).toContain("mailto:admin@supachefs.com");
    expect(md).toContain("## What we delete");
    expect(md).toContain("- Device and log data: Up to 13 months");
    expect(md).toContain(`(${base}/privacy)`);
  });

  it("uses the CMS steps and the admin's email when there are some", () => {
    const sections = page("delete-account").sections;
    const steps = sections.find((s) => s.key === "steps")!.data as {
      items: { title: string }[];
    };
    const md = deleteAccountMarkdown(sections, "help@example.com", { base });
    expect(md).toContain(`1. **${steps.items[0].title}**`);
    expect(md).toContain("mailto:help@example.com");
  });
});
