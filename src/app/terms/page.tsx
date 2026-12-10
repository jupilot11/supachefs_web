import type { Metadata } from "next";
import { LegalDocument } from "@/components/blocks/legal";
import { getLegal } from "@/lib/cms";
import { pageSeo } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { title } = await getLegal("terms");
  return pageSeo({
    title,
    description:
      "The terms for ordering homemade food from home chefs in Cebu on SupaChefs, and for selling your own cooking as a SupaChefs chef.",
    path: "/terms",
  });
}

export default function Page() {
  return <LegalDocument page="terms" />;
}
