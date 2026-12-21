import type { BlockData, Section } from "@/lib/cms/schemas";

// Google Play's account-deletion policy needs a public page, linked from the Data safety form, that names the
// app, shows the steps, and says what is deleted, what is kept and for how long. The in-app steps (and their
// screenshots) are the CMS page's Steps section and the email is the admin's Contact email; the rest is fixed
// here because it mirrors the Privacy Policy (sections 9 and 13, written in the admin) and what User::wipe()
// actually removes in the Laravel app: change them together.
export const MAIL_SUBJECT = "Delete my account";
// Site::DEFAULT_EMAIL in the Laravel app: what the API sends when no contact email is set.
export const DEFAULT_EMAIL = "admin@supachefs.com";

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

export function inAppSteps(sections: Section[] | undefined): Section {
  const found = sections?.find((s) => s.key === "steps" && s.type === "steps");
  const data = found?.data as BlockData<"steps"> | undefined;
  return {
    key: "steps",
    type: "steps",
    data: data?.items.length ? data : fallbackSteps,
  };
}

export const deleted = [
  "Your name, email, mobile number and password",
  "Saved addresses, map pin and profile photo",
  "Favourites, cart and notification settings",
  "The link to your Google or Apple sign-in",
  "For chefs: your kitchen address, bank and GCash payout details, your chef application with its ID photos, and your stories. Your kitchen closes for good.",
];

export const kept: [record: string, period: string][] = [
  ["Orders, payments, refunds, cash-outs and tax records", "At least 5 years"],
  ["Food-safety incident reports", "5 years"],
  ["Support messages and complaints", "2 years after they're resolved"],
  ["Device and log data", "Up to 13 months"],
];
