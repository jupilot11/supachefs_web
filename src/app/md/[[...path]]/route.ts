import { loadMarkdown } from "@/lib/agent/load";
import { CmsError } from "@/lib/cms/errors";
import { agentPageFor } from "@/lib/agent/pages";
import { env } from "@/lib/env";

const notFound = () =>
  new Response("Not found\n", {
    status: 404,
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });

// Reached through proxy.ts (Accept: text/markdown, or a /<page>.md URL), not linked directly.
export async function GET(
  _req: Request,
  { params }: RouteContext<"/md/[[...path]]">,
) {
  const { path = [] } = await params;
  const page = agentPageFor(`/${path.join("/")}`);
  if (!page) return notFound();
  const canonical = new URL(page.path, env().NEXT_PUBLIC_SITE_URL).toString();
  let body: string;
  try {
    body = await loadMarkdown(page);
  } catch (e) {
    // An unpublished CMS page is a 404 here too, like its HTML route; anything else stays an error.
    if (e instanceof CmsError && e.notFound) return notFound();
    throw e;
  }
  return new Response(body, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      // The same URL can be HTML or Markdown: shared caches must key on Accept and never hand one to the other.
      Vary: "Accept",
      "Cache-Control": "private, no-store",
      // Search engines index the HTML page, not this copy.
      Link: `<${canonical}>; rel="canonical"`,
      "X-Robots-Tag": "noindex",
    },
  });
}
