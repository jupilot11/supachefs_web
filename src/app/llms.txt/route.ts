import { loadLlmsTxt } from "@/lib/agent/load";

// Rebuilt from the CMS fetch cache, so admin edits (settings tag) show up without a deploy.
export async function GET() {
  return new Response(await loadLlmsTxt(), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=300",
    },
  });
}
