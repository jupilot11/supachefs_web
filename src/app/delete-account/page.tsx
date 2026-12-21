import type { Metadata } from "next";
import Link from "next/link";
import { Mail } from "lucide-react";
import { Sections } from "@/components/blocks/registry";
import { getSettings } from "@/lib/cms";
import { loadPageOrNull } from "@/lib/cms/route";
import type { BlockData, Section } from "@/lib/cms/schemas";
import { pageSeo } from "@/lib/seo";

// Google Play's account-deletion policy needs a public page, linked from the Data safety form, that names the
// app, shows the steps, and says what is deleted, what is kept and for how long. The in-app steps (and their
// screenshots) are the CMS page's Steps section and the email is the admin's Contact email; the rest is fixed
// here because it mirrors the Privacy Policy (sections 9 and 13, written in the admin) and what User::wipe()
// actually removes in the Laravel app: change them together.
const MAIL_SUBJECT = "Delete my account";
// Site::DEFAULT_EMAIL in the Laravel app: what the API sends when no contact email is set.
const DEFAULT_EMAIL = "admin@supachefs.com";

// Search and sharing fields come from the admin; the built-in ones stay if the CMS page can't be loaded.
export async function generateMetadata(): Promise<Metadata> {
  const seo = (await loadPageOrNull("delete-account"))?.seo;
  return pageSeo({
    title: seo?.title || "Delete your account",
    description:
      seo?.description ||
      "How to delete your SupaChefs account and its data, in the app or by email without the app, and which records the law makes us keep.",
    path: "/delete-account",
    image: seo?.og_image_url,
  });
}

const step = (title: string, body: string) => ({
  title,
  body,
  chips: [],
  image_url: null,
});
// The seeded copy, shown when the CMS page is unpublished, unreachable or has no steps: the URL never 404s.
const fallbackSteps: BlockData<"steps"> = {
  eyebrow: "",
  title: "Delete it in the app",
  body: "Takes under a minute. Your account is deleted straight away.",
  items: [
    step("Open Settings", "Sign in, tap Profile at the bottom, then Settings."),
    step("Tap Delete Account", "It's the last row in Settings, in red."),
    step(
      "Confirm",
      "Tap Delete Account again. Your account and its data are gone.",
    ),
  ],
};

function inAppSteps(sections: Section[] | undefined): Section {
  const found = sections?.find((s) => s.key === "steps" && s.type === "steps");
  const data = found?.data as BlockData<"steps"> | undefined;
  return {
    key: "steps",
    type: "steps",
    data: data?.items.length ? data : fallbackSteps,
  };
}

const deleted = [
  "Your name, email, mobile number and password",
  "Saved addresses, map pin and profile photo",
  "Favourites, cart and notification settings",
  "The link to your Google or Apple sign-in",
  "For chefs: your kitchen address, bank and GCash payout details, your chef application with its ID photos, and your stories. Your kitchen closes for good.",
];

const kept: [record: string, period: string][] = [
  ["Orders, payments, refunds, cash-outs and tax records", "At least 5 years"],
  ["Food-safety incident reports", "5 years"],
  ["Support messages and complaints", "2 years after they're resolved"],
  ["Device and log data", "Up to 13 months"],
];

const panel = "rounded-2xl border border-sand-light bg-white p-5 lg:p-8";
const panelTitle =
  "flex items-center gap-3 text-xl font-bold tracking-[-0.01em] text-primary lg:text-2xl";
const panelIcon =
  "grid size-10 flex-none place-items-center rounded-xl bg-orange-tint text-orange-dark";
const sectionTitle =
  "text-2xl leading-[1.2] font-bold tracking-[-0.015em] text-primary lg:text-3xl";

export default async function Page() {
  const [page, settings] = await Promise.all([
    loadPageOrNull("delete-account"),
    getSettings(),
  ]);
  const email = settings.contact.email || DEFAULT_EMAIL;

  return (
    <article className="py-12 lg:py-20">
      <header className="container-page">
        <div className="max-w-3xl">
          <h1 className="text-[36px] leading-[1.1] font-extrabold tracking-[-0.025em] text-balance text-primary lg:text-5xl">
            Delete your SupaChefs account
          </h1>
          <p className="mt-4 text-secondary lg:text-lg">
            For the{" "}
            <b className="text-primary">Supachefs: Homemade Food Cebu</b> app by
            SupaLabs, Inc. You can delete your account and its data at any time,
            with or without the app.
          </p>
        </div>
      </header>

      {/* Steps brings its own section padding; trimmed on top so it sits under the intro. */}
      <div className="[&>section]:pt-8 lg:[&>section]:pt-12">
        <Sections
          sections={[inAppSteps(page?.sections)]}
          settings={settings}
          slug="delete-account"
        />
      </div>

      <div className="container-page">
        <div className="grid gap-4 lg:grid-cols-2 lg:gap-6">
          <section aria-labelledby="by-email" className={panel}>
            <h2 id="by-email" className={panelTitle}>
              <span aria-hidden className={panelIcon}>
                <Mail className="size-5" />
              </span>
              No app? Ask us by email
            </h2>
            <p className="mt-5 text-secondary">
              Email{" "}
              <a
                href={`mailto:${email}?subject=${encodeURIComponent(MAIL_SUBJECT)}`}
                translate="no"
                className="font-semibold break-all text-orange-dark underline underline-offset-4 hover:text-orange-deep"
              >
                {email}
              </a>{" "}
              from the email address on your SupaChefs account, with the subject{" "}
              <b className="text-primary">“{MAIL_SUBJECT}”</b>.
            </p>
            <p className="mt-3 text-secondary">
              You don&apos;t need to reinstall or open the app. We confirm the
              request is yours and complete it within 15 working days.
            </p>
          </section>

          <section
            aria-labelledby="before"
            className="rounded-2xl bg-orange-wash p-5 text-secondary lg:p-8"
          >
            <h2 id="before" className={panelTitle}>
              Before you delete
            </h2>
            <p className="mt-5">
              Orders in progress must be delivered or cancelled first.
            </p>
            <p className="mt-3">
              Chefs must cash out their wallet balance and wait for any cash-out
              in progress to finish.
            </p>
          </section>
        </div>

        <div className="mt-12 grid gap-12 lg:mt-16 lg:grid-cols-2 lg:gap-10">
          <section aria-labelledby="what-we-delete">
            <h2 id="what-we-delete" className={sectionTitle}>
              What we delete
            </h2>
            <ul className="mt-4 flex flex-col gap-2.5 text-secondary">
              {deleted.map((item) => (
                <li key={item} className="flex gap-3">
                  <span
                    aria-hidden
                    className="mt-[0.6em] size-1.5 flex-none rounded-full bg-brand"
                  />
                  {item}
                </li>
              ))}
            </ul>
            <p className="mt-4 text-secondary">
              Reviews you wrote stay up, shown as from “Deleted user”.
            </p>
          </section>

          <section aria-labelledby="what-we-keep">
            <h2 id="what-we-keep" className={sectionTitle}>
              What we keep, and for how long
            </h2>
            <p className="mt-4 text-secondary">
              Philippine law makes us keep some records. They are no longer
              linked to your name. Past orders keep the delivery address and
              phone number given for each order.
            </p>
            <table className="mt-4 w-full border-collapse text-left">
              <caption className="sr-only">
                Records we keep after you delete your account
              </caption>
              <thead className="sr-only">
                <tr>
                  <th scope="col">Record</th>
                  <th scope="col">Kept for</th>
                </tr>
              </thead>
              <tbody>
                {kept.map(([record, period]) => (
                  <tr key={record} className="border-b border-sand-light">
                    <th
                      scope="row"
                      className="py-3 pr-4 align-top font-normal text-secondary"
                    >
                      {record}
                    </th>
                    <td className="py-3 align-top font-semibold text-primary">
                      {period}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-4 text-secondary">
              The full details are in our{" "}
              <Link
                href="/privacy"
                className="font-semibold text-orange-dark underline underline-offset-4 hover:text-orange-deep"
              >
                Privacy Policy
              </Link>
              , sections 9 and 13.
            </p>
          </section>
        </div>
      </div>
    </article>
  );
}
