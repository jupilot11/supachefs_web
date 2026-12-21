import { NextResponse, type NextRequest } from "next/server";
import {
  acceptsMarkdown,
  agentPageFor,
  markdownRoute,
} from "@/lib/agent/pages";

/**
 * Markdown for AI agents. An agent page asked for with Accept: text/markdown, or by its .md URL, is rewritten
 * to its Markdown route; everything else passes through. The matcher keeps ordinary browser visits (which never
 * send text/markdown) out of here entirely, so the static pages and their cache are untouched.
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const page = agentPageFor(pathname);
  const wantsMd =
    pathname.endsWith(".md") || acceptsMarkdown(request.headers.get("accept"));
  if (!page || !wantsMd) return NextResponse.next();
  return NextResponse.rewrite(new URL(markdownRoute(page), request.url));
}

export const config = {
  matcher: [
    {
      source: "/((?!_next/|api/|md/|md$).*)",
      has: [{ type: "header", key: "accept", value: ".*text/markdown.*" }],
    },
    "/(.+\\.md)",
  ],
};
