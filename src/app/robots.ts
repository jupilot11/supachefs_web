import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  const base = env().NEXT_PUBLIC_SITE_URL;
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/api/", "/download"],
      // https://contentsignals.org: search and AI answers may use the site; model training may not (owner's call, 2026-12-21).
      other: { "Content-Signal": "search=yes, ai-input=yes, ai-train=no" },
    },
    sitemap: new URL("/sitemap.xml", base).toString(),
  };
}
