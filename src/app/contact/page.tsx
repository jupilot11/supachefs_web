import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { JsonLd } from "@/components/seo/json-ld";
import { getSettings } from "@/lib/cms";
import { env } from "@/lib/env";
import { pageSeo } from "@/lib/seo";

export const metadata: Metadata = pageSeo({
  title: "Contact the SupaChefs team in Cebu",
  description:
    "Reach the SupaChefs team in Cebu by email, phone or Messenger: questions about an order, becoming a chef, or your account.",
  path: "/contact",
});

const panel = "rounded-2xl border border-sand-light bg-white p-5 lg:p-8";
const panelTitle =
  "flex items-center gap-3 text-xl font-bold tracking-[-0.01em] text-primary lg:text-2xl";
const panelIcon =
  "grid size-10 flex-none place-items-center rounded-xl bg-orange-tint text-orange-dark";
const sectionTitle =
  "text-2xl leading-[1.2] font-bold tracking-[-0.015em] text-primary lg:text-3xl";
const inlineLink =
  "font-semibold break-words text-orange-dark underline underline-offset-4 hover:text-orange-deep";

// Where people who came here with a common question get the answer faster.
const shortcuts = [
  { label: "Customer and chef FAQs", href: "/faqs" },
  { label: "How to become a chef", href: "/become-a-chef" },
  { label: "Delete your account", href: "/delete-account" },
];

const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;

export default async function Page() {
  const settings = await getSettings();
  const { contact, social } = settings;
  const base = env().NEXT_PUBLIC_SITE_URL;

  // Unset details drop out of the list; nothing shows as blank.
  const details = [
    contact.phone && {
      term: "Phone",
      value: (
        <a
          href={telHref(contact.phone)}
          className={`${inlineLink} whitespace-nowrap`}
        >
          {contact.phone}
        </a>
      ),
    },
    contact.address && {
      term: "Address",
      value: (
        <address className="whitespace-pre-line not-italic">
          {contact.address}
        </address>
      ),
    },
    contact.messenger_url && {
      term: "Messenger",
      value: (
        <a
          href={contact.messenger_url}
          target="_blank"
          rel="noopener noreferrer"
          className={inlineLink}
        >
          Message us on Facebook
        </a>
      ),
    },
    ...(
      [
        ["Facebook", social.facebook_url],
        ["Instagram", social.instagram_url],
        ["TikTok", social.tiktok_url],
      ] as const
    )
      .filter(([, url]) => url)
      .map(([term, url]) => ({
        term,
        value: (
          <a
            href={url!}
            target="_blank"
            rel="noopener noreferrer"
            className={inlineLink}
          >
            SupaChefs on {term}
          </a>
        ),
      })),
  ].filter((d): d is { term: string; value: React.JSX.Element } => Boolean(d));

  return (
    <article className="py-12 lg:py-20">
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "ContactPage",
          name: "Contact SupaChefs",
          url: new URL("/contact", base).toString(),
          about: { "@id": new URL("/#organization", base).toString() },
        }}
      />
      <div className="container-page">
        <header className="max-w-3xl">
          <h1 className="text-[36px] leading-[1.1] font-extrabold tracking-[-0.025em] text-balance text-primary lg:text-5xl">
            Talk to the SupaChefs team
          </h1>
          <p className="mt-4 text-secondary lg:text-lg">
            Questions about an order, cooking with us, or your account. Our team
            is in Cebu and replies within the day.
          </p>
        </header>

        <div className="mt-10 grid gap-4 lg:mt-14 lg:grid-cols-[1.1fr_1fr] lg:gap-6">
          {contact.email && (
            <section aria-labelledby="by-email" className={panel}>
              <h2 id="by-email" className={panelTitle}>
                <span aria-hidden className={panelIcon}>
                  <Mail className="size-5" />
                </span>
                Email us
              </h2>
              <p className="mt-5 text-secondary">
                The fastest way to reach us. Include your order number if it’s
                about an order.
              </p>
              <a
                href={`mailto:${contact.email}`}
                translate="no"
                className={`${buttonVariants()} mt-6 max-w-full break-all`}
              >
                {contact.email}
              </a>
            </section>
          )}

          {details.length > 0 && (
            <section
              aria-labelledby="other-ways"
              className="rounded-2xl bg-orange-wash p-5 lg:p-8"
            >
              <h2 id="other-ways" className={panelTitle}>
                Other ways to reach us
              </h2>
              <dl className="mt-3 text-secondary">
                {details.map((d) => (
                  <div
                    key={d.term}
                    className="grid gap-0.5 border-b border-sand-light py-3.5 last:border-b-0 last:pb-0 sm:grid-cols-[8rem_1fr] sm:gap-4"
                  >
                    <dt className="font-bold text-primary">{d.term}</dt>
                    <dd className="min-w-0">{d.value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          )}
        </div>

        <section aria-labelledby="shortcuts" className="mt-12 lg:mt-16">
          <h2 id="shortcuts" className={sectionTitle}>
            Your answer may already be here
          </h2>
          <ul className="mt-4 flex flex-col gap-1 sm:flex-row sm:flex-wrap sm:gap-x-8">
            {shortcuts.map((s) => (
              <li key={s.href}>
                <Link
                  href={s.href}
                  className={`${inlineLink} inline-flex min-h-11 items-center`}
                >
                  {s.label}
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-sm text-secondary">
            SupaChefs is operated by SupaLabs, Inc.
          </p>
        </section>
      </div>
    </article>
  );
}
