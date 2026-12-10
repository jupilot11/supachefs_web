import type { Metadata } from "next";
import { LegalDocument } from "@/components/blocks/legal";
import { getLegal } from "@/lib/cms";
import { pageSeo } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { title } = await getLegal("privacy");
  return pageSeo({
    title,
    description:
      "How SupaChefs collects, uses and protects your personal data when you order homemade food in the app or apply to cook with us.",
    path: "/privacy",
  });
}

export default function Page() {
  return <LegalDocument page="privacy" />;
}
