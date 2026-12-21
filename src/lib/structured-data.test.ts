import { describe, expect, it } from "vitest";
import { parse } from "@/lib/cms/client";
import { settingsFixture } from "@/lib/cms/fixtures";
import { settingsSchema, type Settings } from "@/lib/cms/schemas";
import {
  homeLd,
  jsonLdHtml,
  organizationLd,
  websiteLd,
} from "./structured-data";

const base = "https://supachefs.com";
const settings = parse(settingsSchema, settingsFixture, "settings");

describe("Organization", () => {
  it("carries the phone and address the admin set", () => {
    const org = organizationLd(settings, base);
    expect(org).toMatchObject({
      "@type": "Organization",
      telephone: "+63 32 123 4567",
      email: "admin@supachefs.com",
      address: {
        "@type": "PostalAddress",
        streetAddress: "12 Gorordo Ave, Lahug, Cebu City 6000",
        addressCountry: "PH",
      },
      contactPoint: { telephone: "+63 32 123 4567", url: `${base}/contact` },
    });
  });

  it("leaves unset details out instead of sending them empty", () => {
    const bare: Settings = {
      ...settings,
      contact: { email: null, messenger_url: null, phone: null, address: null },
    };
    const org = organizationLd(bare, base);
    for (const key of [
      "telephone",
      "address",
      "email",
      "contactPoint",
      "sameAs",
    ])
      expect(org).not.toHaveProperty(key);
  });

  it("reads an API that predates phone and address", () => {
    const old = structuredClone(settingsFixture) as {
      contact: { phone?: string; address?: string };
    };
    delete old.contact.phone;
    delete old.contact.address;
    const parsed = parse(settingsSchema, old, "settings");
    expect(parsed.contact.phone).toBeNull();
    expect(organizationLd(parsed, base)).not.toHaveProperty("telephone");
    // "" from the admin means unset too
    old.contact.phone = "  ";
    expect(parse(settingsSchema, old, "settings").contact.phone).toBeNull();
  });
});

describe("other types", () => {
  it("home adds Service and MobileApplication linked to the Organization", () => {
    const [service, app] = homeLd(settings, base);
    expect(service).toMatchObject({
      "@type": "Service",
      provider: { "@id": `${base}/#organization` },
    });
    expect(app).toMatchObject({
      "@type": "MobileApplication",
      operatingSystem: "iOS, Android",
    });
    expect(websiteLd(base)["@type"]).toBe("WebSite");
  });

  it("drops the app when no store link is set", () => {
    const none: Settings = {
      ...settings,
      store: { app_store_url: null, play_store_url: null },
    };
    expect(homeLd(none, base).map((n) => n["@type"])).toEqual(["Service"]);
  });

  it("escapes < so CMS text cannot close the script tag", () => {
    expect(jsonLdHtml({ x: "</script>" })).toBe('{"x":"\\u003c/script>"}');
  });
});
