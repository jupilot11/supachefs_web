import type { Metadata, Viewport } from "next";
import { Lora, Plus_Jakarta_Sans } from "next/font/google";
import { Footer } from "@/components/layout/footer";
import { Nav } from "@/components/layout/nav";
import { PreviewBar } from "@/components/layout/preview-bar";
import { REVEAL_BOOT } from "@/components/motion/reveal";
import { RevealObserver } from "@/components/motion/reveal-observer";
import { WebMcpTools } from "@/components/agent/web-mcp";
import { JsonLd } from "@/components/seo/json-ld";
import { getSettings } from "@/lib/cms";
import { env } from "@/lib/env";
import { organizationLd, websiteLd } from "@/lib/structured-data";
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
  const base = env().NEXT_PUBLIC_SITE_URL;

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
        <JsonLd data={organizationLd(settings, base)} />
        <JsonLd data={websiteLd(base)} />
        <RevealObserver />
        <WebMcpTools />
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
