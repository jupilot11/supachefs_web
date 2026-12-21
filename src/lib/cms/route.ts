import "server-only";
import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { notFound } from "next/navigation";
import { pageSeo } from "../seo";
import { CmsError } from "./errors";
import { getPage } from "./queries";
import type { Page, PageSlug } from "./schemas";

/** Loads a page for a route: draft content in draft mode, 404 when the API says so. */
export async function loadPage(slug: PageSlug): Promise<Page> {
  const { isEnabled } = await draftMode();
  try {
    return await getPage(slug, { preview: isEnabled });
  } catch (e) {
    if (e instanceof CmsError && e.notFound) notFound();
    throw e;
  }
}

/**
 * For a page that must always render (Google Play checks /delete-account): null when the page is unpublished or the
 * CMS can't serve it, so the route shows its built-in copy instead of a 404 or an error.
 */
export async function loadPageOrNull(slug: PageSlug): Promise<Page | null> {
  const { isEnabled } = await draftMode();
  try {
    return await getPage(slug, { preview: isEnabled });
  } catch (e) {
    // Unpublished (or not migrated yet) is expected: one line. Anything else keeps its stack.
    if (e instanceof CmsError && e.notFound)
      console.warn(`[cms] ${slug} is not published, built-in copy shown`);
    else console.warn(`[cms] ${slug} unavailable, built-in copy shown:`, e);
    return null;
  }
}

export async function pageMetadata(
  slug: PageSlug,
  path: string,
): Promise<Metadata> {
  const { seo } = await loadPage(slug);
  return pageSeo({
    title: seo.title,
    description: seo.description,
    path,
    image: seo.og_image_url,
  });
}
