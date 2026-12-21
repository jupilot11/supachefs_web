// schema.org JSON-LD for the site. Unset details (phone, address, socials, store links) are left out, never sent empty.
import type { Settings } from "@/lib/cms/schemas";

type Node = Record<string, unknown>;

const orgId = (base: string) => new URL("/#organization", base).toString();

/** Every page: who runs the site. */
export function organizationLd(settings: Settings, base: string): Node {
  const { social, contact } = settings;
  const sameAs = [
    social.facebook_url,
    social.instagram_url,
    social.tiktok_url,
  ].filter(Boolean);
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": orgId(base),
    name: "SupaChefs",
    legalName: "SupaLabs, Inc.",
    url: base,
    logo:
      settings.logo_url ||
      new URL("/images/supachefs-wordmark.png", base).toString(),
    ...(contact.email && { email: contact.email }),
    ...(contact.phone && { telephone: contact.phone }),
    // One free-text line in the admin: the whole of it is the street address; the business is in the Philippines.
    ...(contact.address && {
      address: {
        "@type": "PostalAddress",
        streetAddress: contact.address,
        addressCountry: "PH",
      },
    }),
    ...(sameAs.length > 0 && { sameAs }),
    ...((contact.email || contact.phone) && {
      contactPoint: {
        "@type": "ContactPoint",
        contactType: "customer support",
        ...(contact.email && { email: contact.email }),
        ...(contact.phone && { telephone: contact.phone }),
        url: new URL("/contact", base).toString(),
      },
    }),
  };
}

/** Every page: the site itself. */
export function websiteLd(base: string): Node {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": new URL("/#website", base).toString(),
    name: "SupaChefs",
    url: base,
    inLanguage: "en",
    publisher: { "@id": orgId(base) },
  };
}

/** Home page: what SupaChefs offers, and the app it's ordered in. */
export function homeLd(settings: Settings, base: string): Node[] {
  const { app_store_url, play_store_url } = settings.store;
  const service: Node = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: "SupaChefs homemade food marketplace",
    serviceType: "Homemade food ordering and delivery",
    description:
      "Homemade meals from verified home cooks in Cebu, ordered and paid for in the SupaChefs app.",
    provider: { "@id": orgId(base) },
    areaServed: {
      "@type": "AdministrativeArea",
      name: "Cebu, Philippines",
    },
    url: base,
  };
  const stores = [
    app_store_url && { os: "iOS", url: app_store_url },
    play_store_url && { os: "Android", url: play_store_url },
  ].filter((s): s is { os: string; url: string } => Boolean(s));
  if (!stores.length) return [service];
  const app: Node = {
    "@context": "https://schema.org",
    "@type": "MobileApplication",
    name: "SupaChefs",
    operatingSystem: stores.map((s) => s.os).join(", "),
    applicationCategory: "ShoppingApplication",
    installUrl: stores.map((s) => s.url),
    publisher: { "@id": orgId(base) },
  };
  return [service, app];
}

/** For a <script type="application/ld+json">: "<" escaped so CMS text can't close the tag. */
export const jsonLdHtml = (node: Node) =>
  JSON.stringify(node).replace(/</g, "\\u003c");
