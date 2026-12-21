import type { Metadata } from "next";
import { agentPageFor, markdownUrl } from "./agent/pages";

const SITE = "SupaChefs";
const NAMES_SITE = /supachefs/i;

/** "Page | SupaChefs" on every page. A CMS title that already names SupaChefs is used as written. */
export const fullTitle = (title: string) =>
  NAMES_SITE.test(title) ? title : `${title} | ${SITE}`;

// app/opengraph-image.tsx, generated at build time.
const SHARE_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: "SupaChefs: homemade meals from verified home cooks in Cebu",
};

/**
 * Title, description, canonical and Open Graph for one page. A page's openGraph replaces the layout's
 * whole object (share image included), so the site name, type and default image are repeated here. The
 * title is absolute: the layout's template doesn't reach the home page, which shares its segment.
 */
export function pageSeo({
  title,
  description,
  path,
  image,
}: {
  title: string;
  description?: string;
  path: string;
  image?: string | null;
}): Metadata {
  return {
    title: { absolute: fullTitle(title) },
    description,
    alternates: {
      canonical: path,
      // The same page as Markdown, for AI agents (src/proxy.ts).
      ...(agentPageFor(path) && {
        types: { "text/markdown": markdownUrl(path) },
      }),
    },
    openGraph: {
      siteName: SITE,
      type: "website",
      title: fullTitle(title),
      description,
      url: path,
      images: image ? [image] : [SHARE_IMAGE],
    },
  };
}
