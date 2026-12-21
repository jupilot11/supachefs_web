import { jsonLdHtml } from "@/lib/structured-data";

/** One schema.org node. Separate tags per node, so even simple parsers read every type. */
export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: jsonLdHtml(data) }}
    />
  );
}
