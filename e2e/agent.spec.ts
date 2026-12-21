import { expect, test } from "@playwright/test";
import { hydrated } from "./helpers";

// Chrome has no navigator.modelContext yet: a stub records what the page registers and lets the test call it.
const MODEL_CONTEXT_STUB = `
window.__tools = {};
navigator.modelContext = {
  registerTool(tool, options) {
    window.__tools[tool.name] = tool;
    options?.signal?.addEventListener("abort", () => delete window.__tools[tool.name]);
  },
  unregisterTool(name) { delete window.__tools[name]; },
};
`;

type Result = { content: { type: string; text: string }[] };
type StubTool = {
  inputSchema: {
    required: string[];
    properties: Record<string, { enum?: string[] }>;
  };
  execute: (input: object) => Promise<Result>;
};
// What MODEL_CONTEXT_STUB keeps on window.
type Stubbed = Window & { __tools: Record<string, StubTool> };

test.describe("WebMCP tools", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(MODEL_CONTEXT_STUB);
  });

  test("register on page load, with schemas, and answer from the site", async ({
    page,
  }) => {
    await page.goto("/");
    await hydrated(page);
    await expect
      .poll(() =>
        page.evaluate(() =>
          Object.keys((window as unknown as Stubbed).__tools).sort(),
        ),
      )
      .toEqual([
        "get_contact_info",
        "get_page_content",
        "open_page",
        "search_faqs",
      ]);

    const schema = await page.evaluate(
      () => (window as unknown as Stubbed).__tools.get_page_content.inputSchema,
    );
    expect(schema.required).toEqual(["page"]);
    expect(schema.properties.page.enum).toContain("/faqs");

    const call = (name: string, input: object) =>
      page.evaluate(
        ([n, i]) =>
          (window as unknown as Stubbed).__tools[n as string].execute(i),
        [name, input] as const,
      ) as Promise<Result>;

    const about = await call("get_page_content", { page: "/about" });
    expect(about.content[0].text).toMatch(/^# /);

    const contact = await call("get_contact_info", {});
    expect(contact.content[0].text).toContain("admin@supachefs.com");

    const faqs = await call("search_faqs", {
      query: "how do I pay",
      audience: "customers",
    });
    expect(faqs.content[0].text).toMatch(/GCash|pay/i);

    await expect(call("get_page_content", { page: "/admin" })).rejects.toThrow(
      /Unknown page/,
    );

    await call("open_page", { page: "/contact" });
    await expect(page).toHaveURL(/\/contact$/);
    // Still registered once after a client-side navigation (the layout stays mounted)
    expect(
      await page.evaluate(
        () => Object.keys((window as unknown as Stubbed).__tools).length,
      ),
    ).toBe(4);
  });
});

test("nothing breaks without WebMCP", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await hydrated(page);
  expect(errors).toEqual([]);
});
