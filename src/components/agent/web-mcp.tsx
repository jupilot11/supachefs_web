"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { parseFaqMarkdown, rankFaqs } from "@/lib/agent/faq-tool";
import { AGENT_PAGES, markdownUrl } from "@/lib/agent/pages";

// WebMCP (https://webmachinelearning.github.io/webmcp/): tools an in-browser AI agent can call on this page.
// All read the site's own Markdown (same origin, published content only); one navigates. Nothing writes:
// the chef form stays human-only (Turnstile).

type ToolResult = { content: { type: "text"; text: string }[] };
type Tool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<ToolResult>;
};
type ModelContext = {
  registerTool: (tool: Tool, options?: { signal?: AbortSignal }) => unknown;
  unregisterTool?: (name: string) => unknown;
};

const text = (t: string): ToolResult => ({
  content: [{ type: "text", text: t }],
});

const PAGE_PATHS = AGENT_PAGES.map((p) => p.path);
const pageList = AGENT_PAGES.map((p) => `${p.path} (${p.title})`).join(", ");
const pageInput = {
  type: "object",
  properties: {
    page: {
      type: "string",
      enum: PAGE_PATHS,
      description: `The page's path: ${pageList}.`,
    },
  },
  required: ["page"],
};

async function readMarkdown(path: string): Promise<string> {
  const res = await fetch(markdownUrl(path), {
    headers: { Accept: "text/markdown" },
  });
  if (!res.ok) throw new Error(`Could not load ${path} (HTTP ${res.status}).`);
  return res.text();
}

const pagePath = (input: Record<string, unknown>) => {
  const page = String(input.page ?? "");
  if (!PAGE_PATHS.includes(page))
    throw new Error(
      `Unknown page "${page}". Use one of: ${PAGE_PATHS.join(", ")}.`,
    );
  return page;
};

function tools(navigate: (path: string) => void): Tool[] {
  return [
    {
      name: "get_page_content",
      description:
        "Read a SupaChefs website page as Markdown: what SupaChefs is, how ordering and cooking work, becoming a chef, FAQs, contact details, account deletion, terms and privacy.",
      inputSchema: pageInput,
      annotations: { readOnlyHint: true },
      execute: async (input) => text(await readMarkdown(pagePath(input))),
    },
    {
      name: "search_faqs",
      description:
        "Search the SupaChefs FAQs (ordering, payment, delivery, chef verification, earnings) and return the best-matching questions with their answers.",
      inputSchema: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "What the person wants to know, in their words.",
          },
          audience: {
            type: "string",
            enum: ["customers", "chefs"],
            description:
              "Only FAQs for customers, or only for chefs. Leave out for both.",
          },
        },
        required: ["query"],
      },
      annotations: { readOnlyHint: true },
      execute: async (input) => {
        const audience =
          input.audience === "customers" || input.audience === "chefs"
            ? input.audience
            : undefined;
        const hits = rankFaqs(
          parseFaqMarkdown(await readMarkdown("/faqs")),
          String(input.query ?? ""),
          audience,
        );
        if (!hits.length)
          return text(
            "No FAQ matches that. Try other words, or read the whole list with get_page_content for /faqs.",
          );
        return text(
          hits
            .map(
              (h) =>
                `## ${h.question}\n(${h.audience}, ${h.topic})\n\n${h.answer}`,
            )
            .join("\n\n"),
        );
      },
    },
    {
      name: "get_contact_info",
      description:
        "How to reach the SupaChefs team: email, phone, address, Messenger and social links.",
      inputSchema: { type: "object", properties: {} },
      annotations: { readOnlyHint: true },
      execute: async () => text(await readMarkdown("/contact")),
    },
    {
      name: "open_page",
      description: "Show a SupaChefs website page to the person in this tab.",
      inputSchema: pageInput,
      execute: async (input) => {
        const path = pagePath(input);
        navigate(path);
        return text(`Opened ${path}.`);
      },
    },
  ];
}

export function WebMcpTools() {
  const router = useRouter();
  useEffect(() => {
    const mc = (navigator as Navigator & { modelContext?: ModelContext })
      .modelContext;
    if (!mc?.registerTool) return;
    const controller = new AbortController();
    const names: string[] = [];
    for (const tool of tools((path) => router.push(path))) {
      try {
        mc.registerTool(tool, { signal: controller.signal });
        names.push(tool.name);
      } catch (e) {
        console.warn(`[webmcp] ${tool.name} not registered:`, e);
      }
    }
    // Strict Mode mounts twice in dev: remove the tools so the next mount can register them again.
    return () => {
      controller.abort();
      for (const name of names) {
        try {
          mc.unregisterTool?.(name);
        } catch {
          // Already removed by the abort signal.
        }
      }
    };
  }, [router]);
  return null;
}
