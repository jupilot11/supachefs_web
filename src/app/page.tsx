import { CmsPage } from "@/components/blocks/cms-page";
import { JsonLd } from "@/components/seo/json-ld";
import { getSettings } from "@/lib/cms";
import { pageMetadata } from "@/lib/cms/route";
import { env } from "@/lib/env";
import { homeLd } from "@/lib/structured-data";

export const generateMetadata = () => pageMetadata("home", "/");

export default async function Page() {
  const settings = await getSettings();
  return (
    <>
      {homeLd(settings, env().NEXT_PUBLIC_SITE_URL).map((node) => (
        <JsonLd key={String(node["@type"])} data={node} />
      ))}
      <CmsPage slug="home" />
    </>
  );
}
