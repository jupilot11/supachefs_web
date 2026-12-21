// The search_faqs WebMCP tool's logic: read /faqs.md (built by faqsMarkdown) back into questions, then rank them.

export type FaqHit = {
  audience: "customers" | "chefs";
  topic: string;
  question: string;
  answer: string;
};

/** Questions are "####" under a "###" topic under "## For customers" / "## For chefs" (markdown.ts). */
export function parseFaqMarkdown(md: string): FaqHit[] {
  const hits: FaqHit[] = [];
  let audience: FaqHit["audience"] | null = null;
  let topic = "";
  let current: FaqHit | null = null;
  for (const line of md.split("\n")) {
    if (line.startsWith("#### ")) {
      if (current) hits.push(current);
      current = audience
        ? { audience, topic, question: line.slice(5).trim(), answer: "" }
        : null;
    } else if (line.startsWith("### ")) {
      if (current) hits.push(current);
      current = null;
      topic = line.slice(4).trim();
    } else if (line.startsWith("## ")) {
      if (current) hits.push(current);
      current = null;
      const t = line.slice(3).toLowerCase();
      audience = t.includes("chef")
        ? "chefs"
        : t.includes("customer")
          ? "customers"
          : null;
    } else if (current) {
      current.answer += `${line}\n`;
    }
  }
  if (current) hits.push(current);
  return hits.map((h) => ({ ...h, answer: h.answer.trim() }));
}

const STOP = new Set(
  "a an and are can do does for how i if in is it me my of on or the to what when where which who why will with you your".split(
    " ",
  ),
);

/**
 * Questions ranked by how many of the query's words they contain (a word in the question counts double).
 * Agents ask in full sentences, so not every word has to match, but at least one must.
 */
export function rankFaqs(
  faqs: FaqHit[],
  query: string,
  audience?: FaqHit["audience"],
  limit = 5,
): FaqHit[] {
  const words = query
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length > 1 && !STOP.has(w));
  const pool = audience ? faqs.filter((f) => f.audience === audience) : faqs;
  if (!words.length) return pool.slice(0, limit);
  return pool
    .map((f) => {
      const q = f.question.toLowerCase();
      const a = f.answer.toLowerCase();
      const score = words.reduce(
        (n, w) => n + (q.includes(w) ? 2 : a.includes(w) ? 1 : 0),
        0,
      );
      return { f, score };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, limit)
    .map((x) => x.f);
}
