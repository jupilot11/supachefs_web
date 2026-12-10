import { describe, expect, it } from "vitest";
import { dropPlaceholders, dropPlaceholderText } from "./placeholders";
import { faqFixtures, pageFixtures } from "./fixtures";
import { faqsSchema, PAGE_SLUGS, pageSchema } from "./schemas";

describe("dropPlaceholders", () => {
  it("strips a loose note and keeps the sentence", () => {
    expect(dropPlaceholders("So we built it. [Placeholder: year.]")).toBe(
      "So we built it.",
    );
    expect(dropPlaceholders("[Placeholder: x.] We walk you through it.")).toBe(
      "We walk you through it.",
    );
  });

  it("drops an array entry that has a note, keeps its siblings", () => {
    const out = dropPlaceholders({
      items: [
        { title: "Verified", body: "ID check." },
        { title: "Safety", body: "[Placeholder: permits.]" },
        { title: "[Placeholder: permits]", body: "x" },
      ],
    });
    expect(out.items).toEqual([{ title: "Verified", body: "ID check." }]);
  });

  it("works inside nested FAQ groups and leaves other values alone", () => {
    const out = dropPlaceholders({
      n: 3,
      ok: null,
      groups: [
        {
          topic: "Pay",
          items: [
            { id: 1, question: "Q1", answer: "A1" },
            {
              id: 2,
              question: "Q2",
              answer: "straight to your [Placeholder: x]",
            },
          ],
        },
      ],
    });
    expect(out.n).toBe(3);
    expect(out.ok).toBeNull();
    expect(out.groups[0].items).toHaveLength(1);
  });
});

describe("other to-do blanks", () => {
  it("drops a row whose figure is a blank dash", () => {
    const out = dropPlaceholders({
      rows: [
        { label: "Example", value: "₱1,800" },
        { label: "Tips (100% yours)", value: "+₱[—]" },
      ],
    });
    expect(out.rows).toEqual([{ label: "Example", value: "₱1,800" }]);
  });

  it("keeps the fee row: its [XX%] and amount are filled in from settings", () => {
    const row = { label: "SupaChefs fee [XX%]", value: "−₱[—]" };
    expect(dropPlaceholders({ rows: [row] }).rows).toEqual([row]);
  });

  it("drops a paragraph that names a [Founder name]-style blank", () => {
    const out = dropPlaceholders({
      paragraphs: ["[Founder name] kept seeing it.", "The food was great."],
    });
    expect(out.paragraphs).toEqual(["The food was great."]);
  });

  it("drops the sentence that holds a TBD blank, and empties a field that is only one", () => {
    expect(dropPlaceholders("Paid weekly. Cut-off is [day TBD]. Ask us.")).toBe(
      "Paid weekly. Ask us.",
    );
    expect(dropPlaceholders("[schedule TBD]")).toBe("");
  });

  it("leaves ordinary brackets alone", () => {
    expect(dropPlaceholders("Humba [pork belly] stew")).toBe(
      "Humba [pork belly] stew",
    );
    expect(dropPlaceholders({ chips: ["Cebu [City]"] }).chips).toEqual([
      "Cebu [City]",
    ]);
  });
});

describe("what visitors can receive", () => {
  it.each(PAGE_SLUGS)("page %s has no placeholder note", (slug) => {
    const page = dropPlaceholders(pageSchema.parse(pageFixtures[slug]));
    expect(JSON.stringify(page)).not.toMatch(/\[Placeholder/i);
    // Blanks other than the fee row's [XX%] template, which settings fill in
    expect(
      JSON.stringify(page).replace(
        /SupaChefs fee \[XX%\]","value":"−₱\[—\]/g,
        "",
      ),
    ).not.toMatch(/\[(?:[^\]]*\bTBD\b[^\]]*|[—–]+|[A-Z][a-z]+ name)\]/);
  });
  it.each(["customers", "chefs"] as const)("faqs %s has none", (a) => {
    const faqs = dropPlaceholders(faqsSchema.parse(faqFixtures[a]));
    expect(JSON.stringify(faqs)).not.toMatch(/\[Placeholder/i);
    expect(faqs.groups.flatMap((g) => g.items).length).toBeGreaterThan(0);
  });
});

describe("dropPlaceholderText (legal pages)", () => {
  it("keeps paragraphs and line breaks while dropping the blanks", () => {
    expect(
      dropPlaceholderText(
        "1. Data we collect.\nYour name. [Placeholder: list.]\n\n[Placeholder: second paragraph.]\n\n2. Contact.\nEmail us.",
      ),
    ).toBe("1. Data we collect.\nYour name.\n\n2. Contact.\nEmail us.");
  });

  it("returns empty text when everything was a blank", () => {
    expect(dropPlaceholderText("[Placeholder: a.]\n\n[Placeholder: b.]")).toBe(
      "",
    );
  });
});
