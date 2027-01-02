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
/** Why money on a line isn't certain for this one year. "gone": it was taken back or never given. "if": something has to happen first. "years": it may be for more than one year, or another one. "words": we don't know what the line adds. */
export type Doubt = "gone" | "if" | "years" | "words";
/** `minus`: the words say that this line takes money off. `why`: what a person has to look at. */
export type Label = { kind: Kind; loan?: Loan; sure: boolean; doubt?: Doubt; minus?: boolean; why?: string };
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

const GONE = /\b(declined|not (currently |yet |been )*(eligible|qualified|qualifying|awarded|offered|approved|accepted|selected|available|received|granted|included|funded|given|met)|ineligible|disqualified|cancel\w*|withdrawn|withdrew|denied|rejected|refused|expired|forfeit\w*|revoked|rescinded|removed|returned|void(ed)?|unavailable|unfunded|no longer|lost|terminated|suspended|wait ?-?list\w*)\b|\b(isn't|aren't|wasn't|weren't|won't|don't|doesn't|didn't)\b/;
const IF = /\b(if|when|unless|until|provided|assuming|depend\w*|up to|as much as|at most|max(imum)?|minimum|between|range|may(?! \d)|might|could|would|can|should|must|potential(ly)?|possibl[ey]|possibility|likely|maybe|eligible|eligibility|pending|tentative(ly)?|provisional(ly)?|prelim\w*|condition\w*|contingent|subject to|await\w*|waiting|projected|anticipated|expected|propos\w*|(under|in) review|tbd|to be (determined|confirmed|decided|announced|verified)|unconfirmed|unverified|verif\w*|incomplete|on hold|requir\w*|need to|needs to|not yet|apply|application|appeal|optional|alternate|only|on.campus|off.campus)\b/;
/** Two semesters, or three quarters, are one year. */
const PART: Record<string, number> = { y: 1, s: 2, t: 3, q: 3 }, NUMBER: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12 };
const YEARS = /\b(years|multi-?year|(total|cumulative|lifetime|full) (award |scholarship |grant )?value|lifetime|until graduation|(college|undergraduate) career|(second|third|fourth|fifth|2nd|3rd|4th|5th|next|following|future|last|prior|previous|sophomore|junior|senior) (academic )?year|year (2|3|4|5|two|three|four|five))\b/;
function manyYears(t: string) {
  for (const m of t.matchAll(/\b(\d{1,2}|one|two|three|four|five|six|seven|eight|nine|ten|twelve)[- ]?(academic |consecutive |full |total )*(years?|yrs?|semesters?|terms?|quarters?)\b/g)) if ((NUMBER[m[1]] ?? Number(m[1])) > PART[m[3][0]]) return true;
  // "2027-28" is one year, "2027-2031" is four.
  for (const m of t.matchAll(/\b20(\d\d) ?(?:-|–|\/|to|through) ?(?:20)?(\d\d)\b/g)) if (Number(m[2]) - Number(m[1]) > 1) return true;
  return YEARS.test(t.replace(/\b(one|1|first|this|per|each|a|every|the|full|academic|award|aid)[- ]years?\b/g, " "));
}
/** What the words say against counting a line in full for this one year, or null. */
export function doubtOf(text: string): Doubt | null {
  const t = text.toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, " ").replace(/\b(first|one|freshman)[- ]year only\b/g, "first-year")
    // "Accepted / declined" is a box to tick and says nothing yet.
    .replace(/\baccept(ed)?\b[^a-z]*(or|and)?[^a-z]*\bdeclined?\b|\bdeclined?\b[^a-z]*(or|and)?[^a-z]*\baccept(ed)?\b/g, " ");
  return GONE.test(t) ? "gone" : IF.test(t) ? "if" : manyYears(t) ? "years" : null;
}
/** A heading, such as "Declined awards". "Eligibility" and "requirements" stand in the title of many letters. */
export const doubtAbove = (text: string) => { const d = doubtOf(text.toLowerCase().replace(/\b(eligibility|expected|estimated|projected|requirements?|provided|verification|application|(on|off).campus)\b/g, " ")); return d === "years" && /\bper year\b/i.test(text) ? null : d; };
export const WHY: Record<Doubt, string> = {
  gone: "These words say this money may not be given. Ask the college, or choose \"Not a price or aid\".",
  if: "This money isn't certain yet. Something has to be true or settled first. Choose what it is only if you know.",
  years: "This may be money for more than one year, or for another year. Type the amount for this year, then choose what it is.",
  words: "We don't know what the words beside this name mean. Read them on the letter.",
};

/** Words that change nothing about a gift or a cost when they stand behind its name or in brackets. */
const KNOWN = new Set(`a an the of for from by to in at on with and or per each this your our you & + i ii iii iv
program programs fund funds award awards awarded grant grants scholarship scholarships aid assistance gift gifts waiver waivers remission money benefit benefits total amount offered offer accepted accept approved confirmed renewable renewed renews annual annually yearly year years first-year one-time academic
merit need need-based merit-based non-need based federal state institutional institution private outside external local county city national endowed memorial named university college school institute department office
student students undergraduate undergraduates graduate freshman freshmen first incoming entering new transfer resident residents nonresident non-resident in-state out-of-state full part full-time part-time half half-time recipient recipients honors honor achievement excellence opportunity promise access leadership community service success
pell seog fseog supplemental educational education tuition fee fees housing food meal meals room board books supplies cost costs standard double single triple shared suite plan personal transportation travel health insurance parking mandatory required technology activity residence hall dining unlimited
credit credits hours usd campus on-campus off-campus off out
fall spring winter summer autumn semester semesters term terms quarter quarters two one three 1 2 renewal dean's president's provost's trustee trustees founders alumni presidential`.split(/\s+/));
/** The words behind the name of a gift, and those in brackets, that we don't know. */
function strange(t: string, gift: boolean) {
  const last = gift ? [...t.matchAll(new RegExp(GIFT.source, "g"))].at(-1) : null, inside = [...t.matchAll(/\(([^)]*)\)?/g)].map((m) => m[1]), after = last ? t.slice(last.index + last[0].length).replace(/\([^)]*\)?/g, " ") : t.split(/\s[-–—]\s|;/).slice(1).join(" ");
  // "Scholarship for Nursing" names the gift. Only what follows "for" in a name may be new to us.
  const words = [...inside, gift ? after.replace(/^ (for|of|in) ((the|a) )?[\w'.-]+( (students?|majors?|studies|residents))?$/, " ") : after].join(" ").split(/[\s,:;/.()]+/).filter((w) => /[a-z0-9]/.test(w));
  return words.some((w) => !KNOWN.has(w) && !/^(19|20)?\d\d([-–](19|20)?\d\d)?$/.test(w));
}
/** Words that make a line take money off what was given: "Reduction of grant". A "tuition reduction scholarship" is a gift. */
const OFF = "(reductions?|reversals?|decreases?|claw-?backs?|displacements?|over-?awards?)", TAKES = new RegExp(`\\b${OFF} (of|in|to)\\b|\\b(grants?|scholarships?|loans?|aid|awards?|waivers?|work.?study|pell|f?seog)\\b.*\\b${OFF}\\b`), EITHER = /\b(adjust\w*|corrections?|corrected|revisions?|revised|changes?|changed|reduced|lowered|decreased|replaced|offset)\b/;

/** Names a line by its words, and says when they don't make this year's money certain. */
export function label(text: string, under: Under = null): Label {
  const l = name(text, under), t = text.replace(/[¹²³⁰-⁹*†‡§]+/g, " ").toLowerCase().replace(/[’]/g, "'").replace(/\s+/g, " ").trim(), aid = ["grant", "loan", "parent", "work"].includes(l.kind), cost = COSTS.includes(l.kind);
  // "Fen Scholarship, total value" is no total of the letter's lines.
  if (l.kind === "total" && GIFT.test(t) && doubtOf(t) === "years") return { kind: "ask", sure: false, doubt: "years", why: WHY.years };
  if (!aid && !cost && l.kind !== "ask" && l.kind !== "coa") return l;
  if (aid && TAKES.test(t)) return { ...l, sure: false, minus: true, why: "These words say that money is taken off. We take it off." };
  const d = doubtOf(cost || l.kind === "coa" ? t.replace(/\b(estimated|expected|projected|anticipated|provided|required|requirements?|(on|off).campus)\b/g, " ") : l.kind === "work" ? t.replace(/\b(on|off).campus\b/g, " ") : t) ?? (cost && /\bwaived\b/.test(t) ? "gone" : null), unsure = (x: Doubt, kind: Kind = "ask"): Label => ({ ...(kind === "ask" ? { kind } : { ...l, kind }), sure: false, doubt: x, why: WHY[x] });
  if (d === "gone") return unsure(d);
  if (d) return unsure(d, l.kind === "grant" || (d === "years" && l.kind === "coa") ? "ask" : l.kind);
  if (l.kind === "grant" && EITHER.test(t)) return { kind: "ask", sure: false, doubt: "words", why: "This may add money or take it off. Read it on the letter." };
  if (l.kind === "grant" && (/\bestimate[sd]?\b|\best\b/.test(t) || strange(t, true))) return unsure("words", "grant");
  return cost && strange(t, false) ? unsure("words", l.kind) : l;
}

/** The heading above can make a line doubtful, but can never make it free. */
function name(text: string, under: Under = null): Label {
  const whole = text.replace(/[¹²³⁰-⁹*†‡]+/g, " ").toLowerCase().replace(/\s+/g, " ").trim(), tail = whole.replace(/^.*[:?]\s+(?=[a-z])/, "");
  // "Options to pay the net price: Student employment" is about what follows the colon.
  if (tail !== whole && tail) { const l = name(tail, under); if (l.kind !== "skip") return l; }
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

/** A cost of attendance includes every cost by law. "Total cost" may hold only what the college bills. */
export const fullCost = (text: string) => /\bcost of attendance\b|\bcoa\b/i.test(text) ? !/\b(billed|billable|direct|indirect|partial|only|excluding|excludes|without|before|not includ\w*)\b/i.test(text) : !/\b(costs?|expenses|budget|charges)\b/i.test(text);
