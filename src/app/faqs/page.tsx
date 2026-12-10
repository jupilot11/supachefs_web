import type { Metadata } from "next";
import { FaqsView } from "@/components/blocks/faqs-view";
import { getFaqs } from "@/lib/cms";
import { pageSeo } from "@/lib/seo";

// /faqs has no CMS page: the FAQs come from /faqs?audience=, the headings are fixed design copy.
export const metadata: Metadata = pageSeo({
  title: "FAQs",
  description:
    "Answers about ordering homemade food in Cebu, paying in the app, delivery, and how we verify every chef: an ID check, a call and a kitchen visit.",
  path: "/faqs",
});

export default async function Page() {
  const [customers, chefs] = await Promise.all([
    getFaqs("customers"),
    getFaqs("chefs"),
  ]);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [...customers.groups, ...chefs.groups].flatMap((g) =>
      g.items.map((i) => ({
        "@type": "Question",
        name: i.question,
        acceptedAnswer: { "@type": "Answer", text: i.answer },
      })),
    ),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <FaqsView data={{ customers, chefs }} />
    </>
  );
}
