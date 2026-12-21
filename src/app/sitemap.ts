import type { MetadataRoute } from "next";
import { getLegal, getPage } from "@/lib/cms";
import { PAGE_PATHS } from "@/lib/cms/paths";
import type { LegalPage, PageSlug } from "@/lib/cms/schemas";
import { env } from "@/lib/env";

// lastmod comes from the CMS's updated_at where it has one; a page the API can't serve right now is still
// listed, just without a date.
const safe = (load: () => Promise<{ updated_at?: string | null }>) =>
  load().then(
    (d) => d.updated_at ?? null,
    () => null,
  );

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = env().NEXT_PUBLIC_SITE_URL;
  const entries: [string, Promise<string | null>][] = [
    ...(Object.entries(PAGE_PATHS) as [PageSlug, string][]).map(
      ([slug, path]): [string, Promise<string | null>] => [
        path,
        safe(() => getPage(slug)),
      ],
    ),
    ["/faqs", Promise.resolve(null)],
    ["/contact", Promise.resolve(null)],
    ...(["terms", "privacy"] as LegalPage[]).map(
      (p): [string, Promise<string | null>] => [
        `/${p}`,
        safe(() => getLegal(p)),
      ],
    ),
  ];
  return Promise.all(
    entries.map(async ([path, updated]) => {
      const at = await updated;
      const date = at ? new Date(at) : null;
      return {
        url: new URL(path, base).toString(),
        ...(date && !Number.isNaN(date.getTime()) && { lastModified: date }),
      };
    }),
  );
}
