// The pages an agent can read as Markdown, and where. No server-only imports: proxy.ts and the WebMCP tools use it too.

export type AgentPage = {
  /** The HTML page's path. */
  path: string;
  title: string;
  /** One line for llms.txt and the WebMCP tool descriptions. */
  summary: string;
};

export const AGENT_PAGES: readonly AgentPage[] = [
  {
    path: "/",
    title: "Home",
    summary:
      "What SupaChefs is: homemade meals from verified home cooks in Cebu, ordered in the app.",
  },
  {
    path: "/how-it-works/customers",
    title: "How it works for customers",
    summary: "Ordering, paying in the app, and delivery, step by step.",
  },
  {
    path: "/how-it-works/chefs",
    title: "How it works for chefs",
    summary:
      "Cooking from home on SupaChefs: listing dishes, orders, earnings and payouts.",
  },
  {
    path: "/become-a-chef",
    title: "Become a chef",
    summary:
      "Requirements, the verification steps (ID check, a call, a kitchen visit) and how to apply.",
  },
  {
    path: "/faqs",
    title: "FAQs",
    summary: "Answers for customers and for chefs.",
  },
  {
    path: "/about",
    title: "About",
    summary: "The story and values behind SupaChefs.",
  },
  {
    path: "/contact",
    title: "Contact",
    summary: "Email, phone, address and Messenger for the SupaChefs team.",
  },
  {
    path: "/delete-account",
    title: "Delete your account",
    summary: "How to delete a SupaChefs account and what is removed.",
  },
  { path: "/terms", title: "Terms", summary: "Terms of service." },
  { path: "/privacy", title: "Privacy Policy", summary: "Privacy policy." },
];

/** "/" -> "/index.md", "/about" -> "/about.md". */
export const markdownUrl = (path: string) =>
  path === "/" ? "/index.md" : `${path}.md`;

/** The page a request is for, by its HTML path or its .md URL; null for anything else. */
export function agentPageFor(pathname: string): AgentPage | null {
  let path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  if (path.endsWith(".md")) {
    path = path.slice(0, -3);
    if (path === "/index") path = "/";
  }
  return AGENT_PAGES.find((p) => p.path === path) ?? null;
}

/** The internal route that renders a page's Markdown (app/md/[[...path]]/route.ts). */
export const markdownRoute = (page: AgentPage) =>
  page.path === "/" ? "/md" : `/md${page.path}`;

/**
 * True when the Accept header asks for Markdown (and doesn't refuse it with q=0). Browsers never list
 * text/markdown, so a plain visit always gets HTML.
 */
export function acceptsMarkdown(accept: string | null): boolean {
  if (!accept) return false;
  return accept.split(",").some((part) => {
    const [type, ...params] = part.trim().toLowerCase().split(";");
    if (type.trim() !== "text/markdown") return false;
    const q = params.map((p) => p.trim()).find((p) => p.startsWith("q="));
    return q === undefined || Number(q.slice(2)) > 0;
  });
}
