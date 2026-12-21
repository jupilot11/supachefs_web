import "server-only";
import {
  getFaqs,
  getLegal,
  getPage,
  getSettings,
  getTestimonials,
  getTopChefs,
} from "@/lib/cms";
import { PAGE_PATHS } from "@/lib/cms/paths";
import type { LegalPage, PageSlug } from "@/lib/cms/schemas";
import { env } from "@/lib/env";
import {
  contactMarkdown,
  deleteAccountMarkdown,
  faqsMarkdown,
  legalMarkdown,
  pageMarkdown,
  type MdContext,
} from "./markdown";
import { AGENT_PAGES, markdownUrl, type AgentPage } from "./pages";

const SLUG_BY_PATH = Object.fromEntries(
  Object.entries(PAGE_PATHS).map(([slug, path]) => [path, slug as PageSlug]),
) as Record<string, PageSlug>;

/** A page's Markdown, from the same published CMS data as its HTML (never drafts). */
export async function loadMarkdown(page: AgentPage): Promise<string> {
  const base = env().NEXT_PUBLIC_SITE_URL;
  const settings = await getSettings();
  if (page.path === "/contact") return contactMarkdown(settings);
  if (page.path === "/faqs") {
    const [customers, chefs] = await Promise.all([
      getFaqs("customers"),
      getFaqs("chefs"),
    ]);
    return faqsMarkdown(customers, chefs);
  }
  if (page.path === "/terms" || page.path === "/privacy")
    return legalMarkdown(await getLegal(page.path.slice(1) as LegalPage));

  if (page.path === "/delete-account") {
    // Same rule as the page: the CMS supplies the steps if it can; the URL never fails (Google Play links it).
    const cms = await getPage("delete-account").catch(() => null);
    return deleteAccountMarkdown(cms?.sections, settings.contact.email, {
      base,
    });
  }

  const slug = SLUG_BY_PATH[page.path];
  const cms = await getPage(slug);
  const types = new Set(cms.sections.map((s) => s.type));
  const ctx: MdContext = { base, settings, path: page.path };
  if (types.has("faq_preview")) {
    const [customers, chefs] = await Promise.all([
      getFaqs("customers"),
      getFaqs("chefs"),
    ]);
    ctx.faqs = { customers, chefs };
  }
  if (slug === "home") {
    [ctx.topChefs, ctx.testimonials] = await Promise.all([
      getTopChefs(),
      getTestimonials(),
    ]);
  }
  const md = pageMarkdown(cms, slug, ctx);
  // The application form is built into the page, not the CMS: say where it is.
  return slug === "become-a-chef"
    ? `${md}\n## Apply\n\nApply with the form at ${new URL("/become-a-chef#apply", base)}. The form is for people to fill in, not agents: it includes a Cloudflare check.\n`
    : md;
}

/** llms.txt (https://llmstxt.org): what SupaChefs is, then every page with its Markdown link. */
export async function loadLlmsTxt(): Promise<string> {
  const base = env().NEXT_PUBLIC_SITE_URL;
  const { store, contact } = await getSettings();
  const url = (p: string) => new URL(p, base).toString();
  const pages = AGENT_PAGES.map(
    (p) => `- [${p.title}](${url(markdownUrl(p.path))}): ${p.summary}`,
  );
  const app = [
    store.app_store_url &&
      `- [SupaChefs on the App Store](${store.app_store_url})`,
    store.play_store_url &&
      `- [SupaChefs on Google Play](${store.play_store_url})`,
  ].filter(Boolean);
  return (
    [
      "# SupaChefs",
      "> SupaChefs is a marketplace app for homemade meals from verified home cooks in Cebu, Philippines. Customers order and pay in the app; chefs cook from their own kitchens after an ID check, a call and a kitchen visit. Operated by SupaLabs, Inc.",
      "Every page below is also served as Markdown: request it with `Accept: text/markdown`, or use the .md link. Ordering happens in the mobile app, not on this website.",
      "## Pages",
      pages.join("\n"),
      ...(app.length ? ["## The app", app.join("\n")] : []),
      "## Contact",
      [
        contact.email && `- Email: ${contact.email}`,
        contact.phone && `- Phone: ${contact.phone}`,
        `- [All contact details](${url("/contact.md")})`,
      ]
        .filter(Boolean)
        .join("\n"),
    ].join("\n\n") + "\n"
  );
}
