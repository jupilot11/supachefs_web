// Markdown versions of the site's pages, for AI agents (Accept: text/markdown, /<page>.md, llms.txt).
// Built from the same CMS data the HTML renders, so the two never say different things. Pure: no fetching here.
import {
  isFeeRow,
  keepAmountTogether,
  parseAmount,
  receiveAmount,
} from "@/components/blocks/earnings-math";
import {
  DEFAULT_EMAIL,
  deleted,
  inAppSteps,
  kept,
  MAIL_SUBJECT,
} from "@/lib/delete-account";
import type {
  BlockData,
  Faqs,
  Legal,
  Page,
  Section,
  Settings,
  Testimonial,
  TopChef,
} from "@/lib/cms/schemas";

export type MdContext = {
  /** The site's origin, for absolute links. */
  base: string;
  /** The page's own path, for its "#section" links. Defaults to "/". */
  path?: string;
  settings: Settings;
  /** FAQs for the faq_preview sections, by audience. */
  faqs?: Partial<Record<Faqs["audience"], Faqs>>;
  /** The home page's live sections. */
  topChefs?: TopChef[];
  testimonials?: Testimonial[];
};

// Sections whose content comes from the app, not the CMS (registry.tsx's `live`).
const LIVE: Record<string, "chefs" | "testimonials"> = {
  "home/chefs": "chefs",
  "home/testimonial": "testimonials",
};

// Same split as the blocks' paragraphs() (components/blocks/shared.tsx): blank lines separate paragraphs.
const paragraphs = (text: string) => text.split(/\n\s*\n/).filter(Boolean);

const peso = (n: number) =>
  `₱${n.toLocaleString("en-PH", { maximumFractionDigits: 2 })}`;

/** One line of text: Markdown line breaks and stray "#" at the start would change the structure. */
const inline = (s: string) => s.replace(/\s*\n\s*/g, " ").trim();

const abs = (href: string, base: string, path = "/") =>
  href.startsWith("#")
    ? new URL(path + href, base).toString()
    : href.startsWith("/")
      ? new URL(href, base).toString()
      : href;

const link = (
  cta: { label: string; href: string } | null | undefined,
  ctx: Pick<MdContext, "base" | "path">,
) =>
  cta?.label && cta.href
    ? `[${inline(cta.label)}](${abs(cta.href, ctx.base, ctx.path)})`
    : null;

/** Heading, then body paragraphs; empty parts drop out. */
function header(title: string, body: string, level = "##"): string[] {
  return [
    title ? `${level} ${inline(title)}` : "",
    ...paragraphs(body ?? "").map((p) => p.trim()),
  ];
}

const join = (parts: (string | null | undefined | false)[]) =>
  parts.filter((p): p is string => Boolean(p && p.trim())).join("\n\n");

function liveSection(kind: "chefs" | "testimonials", ctx: MdContext): string {
  if (kind === "chefs") {
    const chefs = ctx.topChefs ?? [];
    if (!chefs.length) return "";
    return join([
      "## Cooking in your neighborhood",
      chefs
        .map((c) => {
          const meta = [c.cuisine, c.area].filter(Boolean).join(", ");
          const rating =
            c.rating !== null && c.reviews > 0
              ? ` (${c.rating.toFixed(1)}★ from ${c.reviews} reviews)`
              : "";
          return `- **${inline(c.name)}**${meta ? `: ${inline(meta)}` : ""}${rating}`;
        })
        .join("\n"),
    ]);
  }
  const reviews = ctx.testimonials ?? [];
  if (!reviews.length) return "";
  return join([
    "## Recent reviews from our customers",
    ...reviews.map(
      (r) =>
        `> ${inline(r.text)}\n>\n> ${inline(r.author)}${r.dish ? `, on ${inline(r.dish)}` : ""}${r.chef ? ` by ${inline(r.chef)}` : ""} (${r.rating}/5)`,
    ),
  ]);
}

/** One CMS section as Markdown. Unknown block types give "" (the HTML skips them too). */
export function sectionMarkdown(
  section: Section,
  slug: string,
  ctx: MdContext,
): string {
  const live = LIVE[`${slug}/${section.key}`];
  if (live) return liveSection(live, ctx);
  const { base } = ctx;
  // The section was validated against its block schema in lib/cms; each case narrows it by type.
  const s = section;
  switch (s.type) {
    case "hero": {
      const d = (s as Extract<Section, { type: "hero" }>).data;
      return join([
        ...header(d.title, d.body, "#"),
        [link(d.primary_cta, ctx), link(d.secondary_cta, ctx)]
          .filter(Boolean)
          .join(" · "),
      ]);
    }
    case "steps": {
      const d = (s as Extract<Section, { type: "steps" }>).data;
      return join([
        ...header(d.title, d.body),
        d.items
          .map(
            (i, n) =>
              `${n + 1}. **${inline(i.title)}**${i.body ? `: ${inline(i.body)}` : ""}`,
          )
          .join("\n"),
      ]);
    }
    case "cards": {
      const d = (s as Extract<Section, { type: "cards" }>).data;
      return join([
        ...header(d.title, d.body),
        d.items
          .map(
            (i) =>
              `- **${inline(i.title)}**${i.body ? `: ${inline(i.body)}` : ""}`,
          )
          .join("\n"),
        link(d.link, ctx),
      ]);
    }
    case "comparison": {
      const d = (s as Extract<Section, { type: "comparison" }>).data;
      const cell = (t: string) => inline(t).replace(/\|/g, "\\|");
      return join([
        ...header(d.title, d.body),
        [
          `| | ${cell(d.us_label)} | ${cell(d.them_label)} |`,
          "| --- | --- | --- |",
          ...d.rows.map(
            (r) => `| ${cell(r.label)} | ${cell(r.us)} | ${cell(r.them)} |`,
          ),
        ].join("\n"),
      ]);
    }
    case "quote": {
      const d = (s as Extract<Section, { type: "quote" }>).data;
      const who = [d.author, d.author_meta]
        .filter(Boolean)
        .map(inline)
        .join(", ");
      return d.text ? `> ${inline(d.text)}${who ? `\n>\n> ${who}` : ""}` : "";
    }
    case "chefs": {
      const d = (s as Extract<Section, { type: "chefs" }>).data;
      return join([
        d.title && `## ${inline(d.title)}`,
        d.items
          .map(
            (c) =>
              `- **${inline(c.name)}**${[c.cuisine, c.area].filter(Boolean).length ? `: ${[c.cuisine, c.area].filter(Boolean).map(inline).join(", ")}` : ""}${c.story ? `. ${inline(c.story)}` : ""}`,
          )
          .join("\n"),
      ]);
    }
    case "rich_text": {
      const d = (s as Extract<Section, { type: "rich_text" }>).data;
      return join([
        d.title && `## ${inline(d.title)}`,
        ...d.paragraphs.map((p) => p.trim()),
        (d.points ?? [])
          .map(
            (p) =>
              `- **${inline(p.title)}**${p.body ? `: ${inline(p.body)}` : ""}`,
          )
          .join("\n"),
      ]);
    }
    case "earnings": {
      const d = (s as Extract<Section, { type: "earnings" }>).data;
      // Same rule as the Earnings block: the fee row and the net come from the live platform fee.
      const pct = ctx.settings.platform_fee_percent;
      const example = parseAmount(d.rows[0]?.value ?? "");
      const calc = example === null ? null : receiveAmount(example, pct);
      const rows = d.rows.map((r) =>
        isFeeRow(r.label)
          ? `| ${inline(r.label.replace(/\[XX%\]/, `(${pct}%)`))} | ${calc ? `−${peso(calc.fee)}` : inline(r.value)} |`
          : `| ${inline(keepAmountTogether(r.label))} | ${inline(r.value)} |`,
      );
      if (calc) rows.push(`| **You receive** | **${peso(calc.net)}** |`);
      return join([
        ...header(d.title, d.body),
        ["| | |", "| --- | --- |", ...rows].join("\n"),
        d.payout_schedule &&
          d.payout_method &&
          `Payouts: ${inline(d.payout_schedule)} to your ${inline(d.payout_method)}.`,
      ]);
    }
    case "faq_preview": {
      const d = (s as Extract<Section, { type: "faq_preview" }>).data;
      const items = (ctx.faqs?.[d.audience]?.groups ?? [])
        .flatMap((g) => g.items)
        .slice(0, d.limit);
      if (!items.length) return "";
      return join([
        d.title && `## ${inline(d.title)}`,
        ...items.map((i) => `### ${inline(i.question)}\n\n${i.answer.trim()}`),
        `[All FAQs](${abs("/faqs", base)})`,
      ]);
    }
    case "cta": {
      const d = (s as Extract<Section, { type: "cta" }>).data;
      return join([
        ...header(d.title, d.body),
        [link(d.primary_cta, ctx), link(d.secondary_cta, ctx)]
          .filter(Boolean)
          .join(" · "),
      ]);
    }
    default:
      return "";
  }
}

/** A CMS page. Its first hero gives the "#" heading (the page title does without one); the SEO summary follows it. */
export function pageMarkdown(page: Page, slug: string, ctx: MdContext): string {
  const body = page.sections.map((s) => sectionMarkdown(s, slug, ctx));
  const summary = page.seo.description && `> ${inline(page.seo.description)}`;
  const h1 = body.findIndex((b) => b.startsWith("# "));
  const parts =
    h1 === -1
      ? [`# ${inline(page.title)}`, summary, ...body]
      : [...body.slice(0, h1 + 1), summary, ...body.slice(h1 + 1)];
  return join(parts) + "\n";
}

export function faqsMarkdown(customers: Faqs, chefs: Faqs): string {
  const audience = (title: string, faqs: Faqs) =>
    join([
      `## ${title}`,
      ...faqs.groups.map((g) =>
        join([
          `### ${inline(g.topic)}`,
          ...g.items.map(
            (i) => `#### ${inline(i.question)}\n\n${i.answer.trim()}`,
          ),
        ]),
      ),
    ]);
  return (
    join([
      "# FAQs",
      "> Answers about ordering homemade food in Cebu, paying in the app, delivery, and how SupaChefs verifies every chef.",
      customers.groups.length > 0 && audience("For customers", customers),
      chefs.groups.length > 0 && audience("For chefs", chefs),
    ]) + "\n"
  );
}

export function legalMarkdown(doc: Legal): string {
  return (
    join([
      `# ${inline(doc.title)}`,
      doc.updated_at &&
        doc.content &&
        `Last updated: ${doc.updated_at.slice(0, 10)}`,
      ...(doc.content
        ? paragraphs(doc.content).map((p) => p.trim())
        : ["This page is being updated."]),
    ]) + "\n"
  );
}

/** What /contact shows, as a list. Unset details drop out. */
export function contactLines(settings: Settings): string[] {
  const { contact, social } = settings;
  return [
    contact.email && `- Email: [${contact.email}](mailto:${contact.email})`,
    contact.phone && `- Phone: ${contact.phone}`,
    contact.address && `- Address: ${inline(contact.address)}`,
    contact.messenger_url && `- Facebook Messenger: ${contact.messenger_url}`,
    social.facebook_url && `- Facebook: ${social.facebook_url}`,
    social.instagram_url && `- Instagram: ${social.instagram_url}`,
    social.tiktok_url && `- TikTok: ${social.tiktok_url}`,
  ].filter((l): l is string => Boolean(l));
}

export function contactMarkdown(settings: Settings): string {
  const lines = contactLines(settings);
  return (
    join([
      "# Contact SupaChefs",
      "> Questions about an order, becoming a chef, or your account: our team is in Cebu and replies within the day.",
      lines.length ? lines.join("\n") : "Contact details are being updated.",
      "SupaChefs is operated by SupaLabs, Inc.",
    ]) + "\n"
  );
}

/**
 * /delete-account: the in-app steps from the CMS (or the built-in ones) plus the fixed email route and the
 * deleted/kept lists, as on the page (lib/delete-account.ts). Works with no CMS page at all: it must never fail.
 */
export function deleteAccountMarkdown(
  sections: Section[] | undefined,
  email: string | null,
  ctx: Pick<MdContext, "base">,
): string {
  const to = email || DEFAULT_EMAIL;
  const steps = inAppSteps(sections).data as BlockData<"steps">;
  return (
    join([
      "# Delete your SupaChefs account",
      "For the Supachefs: Homemade Food Cebu app by SupaLabs, Inc. You can delete your account and its data at any time, with or without the app.",
      `## ${inline(steps.title || "Delete it in the app")}`,
      steps.body && inline(steps.body),
      steps.items
        .map(
          (i, n) =>
            `${n + 1}. **${inline(i.title)}**${i.body ? `: ${inline(i.body)}` : ""}`,
        )
        .join("\n"),
      "## No app? Ask us by email",
      `Email [${to}](mailto:${to}) from the email address on your SupaChefs account, with the subject "${MAIL_SUBJECT}". You don't need to reinstall or open the app. We confirm the request is yours and complete it within 15 working days.`,
      "## Before you delete",
      "- Orders in progress must be delivered or cancelled first.\n- Chefs must cash out their wallet balance and wait for any cash-out in progress to finish.",
      "## What we delete",
      deleted.map((d) => `- ${d}`).join("\n"),
      'Reviews you wrote stay up, shown as from "Deleted user".',
      "## What we keep, and for how long",
      "Philippine law makes us keep some records. They are no longer linked to your name. Past orders keep the delivery address and phone number given for each order.",
      kept.map(([record, period]) => `- ${record}: ${period}`).join("\n"),
      `The full details are in our [Privacy Policy](${abs("/privacy", ctx.base)}), sections 9 and 13.`,
    ]) + "\n"
  );
}
