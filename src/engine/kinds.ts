/** What a money line on an aid offer is. */
export const KINDS = {
  ask: "The letter doesn't say. Please choose",
  grant: "Free money", loan: "Loan the student repays", parent: "Loan a parent repays", work: "Pay from a campus job",
  tuition: "Tuition and fees", housing: "Housing", food: "Food", books: "Books and supplies", travel: "Transportation", personal: "Personal and other costs",
  coa: "Cost of attendance, the whole year", total: "Another total on the letter", family: "What the family is expected to pay", skip: "Not a price or aid",
} as const;
export type Kind = keyof typeof KINDS;
export const COSTS: Kind[] = ["tuition", "housing", "food", "books", "travel", "personal"];
export type Loan = "sub" | "unsub" | "plus" | "other";
export type Label = { kind: Kind; loan?: Loan; sure: boolean };
/** The part of the letter a line stands in. "aid": aid of any kind. "after": below an aid part, with no heading of its own that we know. */
export type Under = "grant" | "loan" | "work" | "aid" | "after" | "cost" | null;

const LOAN = /\bloans?\b|\blend|\bborrow|\brepay|\bfinancing\b|\bcredit (check|union|based)|\bpromissory\b|\bincome.share\b|\b(un)?-?subsidi[sz]ed\b|\b(un)?sub\b|\bstafford\b|\bperkins\b|\bplus\b/;
/** Words that say a line is a gift. "Award", "aid", "honors" and "assistance" don't: loans are called that too. */
const GIFT = /\bgrants?\b|\bscholarships?\b|\bpell\b|\bf?seog\b|\bwaivers?\b|\bremission\b|\bgift\b|\btuition discount\b/;
const WORK = /work.?study|\bemployment\b|\b(student|campus|work) (job|pay|wages|earnings)\b|\bassistantship\b|\bcampus work\b|\b(resident|student|teaching|research) assistant\b/;

/** Neither a cost nor aid until a person says so. A waiver may be free money, or a charge that was dropped. */
const NEITHER = /\bpayments?\b|\binstall?ments?\b|\bdeposits?\b|\brefunds?\b|\b(pre-?paid|529)\b|\b(amount|balance|total|now|still) due\b|\bdue (now|by|on|at|date)\b|\bwaiver\b/;
export const neither = (t: string) => NEITHER.test(t) || (/\bwaivers\b/.test(t) && !/\b(grants|scholarships)\b/.test(t));
/** Words that make "tuition" or "housing" doubtful: "Tuition assistance" is not a cost. */
const HELP = /\b(awards?|aid|assistance|benefits?|credit|stipend|discount|reduction|relief|subsidy|support|programs?|scholars?|funds?)\b/;

/** A heading that says what the lines under it are. One that names several kinds of aid says only that it is aid. */
export function heading(text: string): Under {
  if (/\$\s?\d/.test(text)) return null;
  const t = text.toLowerCase(), is = [LOAN.test(t) && "loan", GIFT.test(t) || /free money/.test(t) ? "grant" : false, WORK.test(t) && "work"].filter(Boolean) as Under[];
  const cost = /\b(costs?|expenses?|charges?|budget)\b/.test(t);
  if (is.length) return is.length === 1 ? is[0] : cost ? null : "aid";
  const aid = /\b(aid|assistance|awards?|awarded|package|funding|benefits|credits)\b/.test(t);
  if (cost) return !aid && !/\b(after|net|remaining)\b/.test(t) ? "cost" : null;
  return aid && t.length < 50 && !/[.!?]$/.test(t.trim()) ? "aid" : null;
}

const costs: [RegExp, Kind][] = [
  [/\b(housing|room|residence|rent|dorm|living (expenses?|allowance|costs?))\b/, "housing"],
  [/\b(food|meals?|board|dining|living (expenses?|allowance|costs?))\b/, "food"],
  [/\b(books?|supplies|course materials|equipment|computer|laptop)\b/, "books"],
  [/\b(transportation|travel|commuting|parking|transit)\b/, "travel"],
  [/\b(insurance|personal|misc|miscellaneous|other (education|educational|living|costs?|expenses?)|child ?care|loan fees?)\b/, "personal"],
  [/\b(tuition|fees?)\b/, "tuition"],
];

/** Every cost a line names: "Housing and food" is two. */
export const costsIn = (text: string): Kind[] => [...new Set(costs.filter(([r]) => r.test(text.toLowerCase())).map(([, k]) => k))];

/** Money that is not this year's offer: statistics, deposits, other years. */
const ASIDE = /\b(median|average|typical|graduation rate|(a|per|each) month|monthly|(last|prior|previous) year('s)?|over (two|three|four|2|3|4) years|four-year)\b/;
const SUMS = /\b(net (price|cost)|remaining|balance|unmet|out.of.pocket|(amount|total|still) due|due each|direct costs?|indirect costs?|(financial|demonstrated|initial|total) need|minus|less|(sub ?)?totals?|you('ll| will)? (pay|owe))\b|\bafter (all |any |your )?(gift |financial )?(aid|grants?|gifts?|scholarships?|loans?)\b/;

/** Names a line by its words. The heading above can make it doubtful, but can never make it free. */
export function label(text: string, under: Under = null): Label {
  const whole = text.replace(/[¹²³⁰-⁹*†‡]+/g, " ").toLowerCase().replace(/\s+/g, " ").trim(), tail = whole.replace(/^.*[:?]\s+(?=[a-z])/, "");
  // "Options to pay the net price: Student employment" is about what follows the colon.
  if (tail !== whole && tail) { const l = label(tail, under); if (l.kind !== "skip") return l; }
  // What stands in brackets explains the name and doesn't change it: "Institute Loan (5% after graduation)".
  const t = whole, bare = whole.replace(/\([^)]*\)/g, " ").replace(/\s+/g, " ").trim() || whole;
  if (ASIDE.test(t)) return { kind: "skip", sure: false };
  if (neither(bare)) return { kind: "ask", sure: false };
  if (/\b(aid index|sai|efc|expected family)\b/.test(t)) return { kind: "skip", sure: true };
  if (/\bcost of attendance\b|\bcoa\b|\btotal (\w+ )?(\w+ )?(costs?|expenses|budget)\b|^(your )?estimated (total )?costs?$/.test(bare) && !/\b(net|remaining|unmet|less|minus|direct|indirect|after)\b/.test(bare)) return { kind: "coa", sure: true };
  if (SUMS.test(bare)) return { kind: "total", sure: true };
  if (/\b(parent|student|family)('?s)? (contribution|share)\b/.test(t)) return { kind: "family", sure: true };
  if (/\bloan fees?\b/.test(t)) return { kind: "personal", sure: under === null || under === "cost" };
  const loan = LOAN.test(t), gift = GIFT.test(t), work = WORK.test(t);
  if (+loan + +gift + +work > 1) return { kind: "ask", sure: false };
  if (work) return { kind: "work", sure: under !== "grant" && under !== "loan" && under !== "cost" };
  if (/\bteach\b/.test(t) && gift) return { kind: "ask", sure: false };
  if (loan) {
    const which = (l: Loan, kind: Kind = "loan"): Label => ({ kind, loan: l, sure: l !== "other" && under !== "cost" });
    if (/\bplus\b/.test(t)) return /\bparent|direct|federal|loan\b/.test(t) ? which("plus", "parent") : { kind: "ask", sure: false };
    if (/\bparent/.test(t)) return which("other", "parent");
    if (/\bunsub/.test(t) || /\bnon-?subsidi/.test(t)) return which("unsub");
    if (/\bsub/.test(t)) return which("sub");
    return which("other");
  }
  // A gift under "Loans" or "Costs" may be a mistake on the letter, or in our reading of it.
  if (gift) return under === "loan" || under === "work" || under === "cost" ? { kind: "ask", sure: false } : { kind: "grant", sure: true };
  const named = costsIn(t), cost = named.includes("tuition") ? "tuition" : named[0];
  const help = HELP.test(bare.replace(/\bper credit\b|\bcredit hours?\b/g, " "));
  // A cost under an aid heading, or a cost word beside an aid word, may be either. A person says which.
  if (cost && help && under === "cost") return { kind: "ask", sure: false };
  if (cost && !help) return { kind: cost, sure: under === null || under === "cost" };
  // Under "Loans" a line is a loan until someone says otherwise: that can't make a price look too low.
  if (under === "loan") return { kind: "loan", loan: "other", sure: false };
  if (under === "work") return { kind: "work", sure: false };
  if (under === "cost") return { kind: "personal", sure: false };
  if (under === "grant" || under === "aid" || /\b(awards?|aid|assistance|fund|funds|honors?|scholars?|fellowship|stipend|benefits?|allowance|prize|opportunity|program|promise|exchange)\b/.test(t)) return { kind: "ask", sure: false };
  return { kind: "skip", sure: false };
}
