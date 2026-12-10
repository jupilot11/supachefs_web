// A to-do blank in admin copy: "[Placeholder: …]", "[schedule TBD]", "[—]" (an amount still to come) or "[Founder name]".
// Ordinary brackets ("Humba [pork belly]") are not blanks.
const BLANK =
  /\[(?:Placeholder[^\]]*|[^\]]*\bTBD\b[^\]]*|[—–]+|[A-Z][a-z]+ name)\]/i;
const NOTE = /\s*\[Placeholder[^\]]*\]/gi;
// The earnings fee row is a template: settings fill its "[XX%]" and the amount beside it, so its blanks are expected.
const TEMPLATE = /\[XX%\]/;

const texts = (item: unknown): string[] =>
  typeof item === "string"
    ? [item]
    : item !== null && typeof item === "object" && !Array.isArray(item)
      ? Object.values(item).filter((v): v is string => typeof v === "string")
      : [];

// An array entry (card, FAQ, step, chip, row, paragraph) is unpublishable when one of its own text fields has a blank.
const hasBlank = (item: unknown): boolean => {
  const own = texts(item);
  return !own.some((t) => TEMPLATE.test(t)) && own.some((t) => BLANK.test(t));
};

// Loose text loses its "[Placeholder: …]" notes, and any sentence still holding a blank, so nothing reads half-written.
const cleanText = (text: string): string =>
  text
    .replace(NOTE, "")
    .split(/(?<=[.!?])\s+/)
    .filter((sentence) => !BLANK.test(sentence))
    .join(" ")
    .trim();

/**
 * Admin drafts carry to-do blanks. A visitor must never read one: an array entry with a blank is dropped whole,
 * and loose text (a paragraph, a body, a single field) loses the sentence the blank is in, which can leave it empty.
 * shortcut: a group whose entries are all dropped stays as an empty heading; upgrade if the CMS ever ships that.
 */
export function dropPlaceholders<T>(value: T): T {
  if (typeof value === "string") return cleanText(value) as T;
  if (Array.isArray(value))
    return value.filter((i) => !hasBlank(i)).map(dropPlaceholders) as T;
  if (value !== null && typeof value === "object") {
    // A template row keeps its text as written, for the block to fill in
    if (texts(value).some((t) => TEMPLATE.test(t))) return value;
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, dropPlaceholders(v)]),
    ) as T;
  }
  return value;
}

/**
 * Long free text (Privacy, Terms): the same sentence rule, applied line by line so paragraphs and line
 * breaks survive. Lines and paragraphs left empty are removed; all blanks gives "".
 */
export function dropPlaceholderText(text: string): string {
  return text
    .split(/\n\s*\n/)
    .map((para) => para.split("\n").map(cleanText).filter(Boolean).join("\n"))
    .filter(Boolean)
    .join("\n\n");
}
