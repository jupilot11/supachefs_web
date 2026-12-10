import type { Metadata, Viewport } from "next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";
import { Footer } from "@/components/layout/footer";
import { Nav } from "@/components/layout/nav";
import { PreviewBar } from "@/components/layout/preview-bar";
import { REVEAL_BOOT } from "@/components/motion/reveal";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { getSettings } from "@/lib/cms";
import { env } from "@/lib/env";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});
// Lora is only used in italic, for quoted people further down the page: no preload.
const lora = Lora({
  subsets: ["latin"],
  weight: "400",
  style: ["italic"],
  variable: "--font-lora",
  display: "swap",
  preload: false,
});

export const viewport: Viewport = { themeColor: "#E84C1E" };

export function generateMetadata(): Metadata {
  return {
    metadataBase: new URL(env().NEXT_PUBLIC_SITE_URL),
    // One pattern on every page: "Page | SupaChefs" (lib/seo.ts applies it to CMS titles too).
    title: { default: "SupaChefs", template: "%s | SupaChefs" },
    openGraph: { siteName: "SupaChefs", type: "website" },
    twitter: { card: "summary_large_image" },
  };
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const settings = await getSettings();
  const { social, contact } = settings;
  const sameAs = [
    social.facebook_url,
    social.instagram_url,
    social.tiktok_url,
  ].filter(Boolean);
  const orgJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "SupaChefs",
    url: env().NEXT_PUBLIC_SITE_URL,
    logo:
      settings.logo_url ||
      new URL(
        "/images/supachefs-wordmark.png",
        env().NEXT_PUBLIC_SITE_URL,
      ).toString(),
    ...(sameAs.length > 0 && { sameAs }),
    ...(contact.email && {
      contactPoint: {
        "@type": "ContactPoint",
        email: contact.email,
        contactType: "customer support",
      },
    }),
  };

  return (
    // suppressHydrationWarning: the <head> script adds the "js" class before React hydrates.
    <html
      lang="en"
      className={`${jakarta.variable} ${lora.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: REVEAL_BOOT }} />
      </head>
      <body className="min-h-dvh overflow-x-clip">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(orgJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <RevealObserver />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:m-2 focus:rounded-md focus:bg-white focus:px-4 focus:py-3"
        >
          Skip to content
        </a>
        <PreviewBar />
        <Nav store={settings.store} logoUrl={settings.logo_url} />
        <main id="main">{children}</main>
        <Footer settings={settings} />
      </body>
    </html>
  );
}
