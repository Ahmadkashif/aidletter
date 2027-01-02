import { COSTS, costsIn, type Doubt, doubtOf, fullCost, type Kind, type Loan } from "./kinds.ts";
import { RULES } from "./rules.ts";

/** `year` is under 0 for a line that takes money off, such as a grant that was reduced. */
export type Item = { name: string; kind: Kind; loan?: Loan | null; year: number;
  /** Marked to look at, and nobody has confirmed it yet. */
  open?: boolean };
export type Living = "campus" | "home";
/** `open`: how many amounts on the letter nobody has placed yet. */
export type Student = { year: 1 | 2 | 3 | 4; independent: boolean };
export type Note =
  | { is: "missing"; costs: Kind[] }
  | { is: "unsaid"; name: string; costs: Kind[] }
  | { is: "minus"; name: string; year: number; what: "grant" | "loan" | "work" | "cost" }
  | { is: "doubt"; name: string; year: number; why: Exclude<Doubt, "words"> }
  | { is: "unclear"; names: string[] }
  | { is: "loose"; count: number }
  | { is: "unsure"; count: number }
  | { is: "teach"; year: number }
  | { is: "no-cost" }
  | { is: "lumped"; name: string; total: number; repay: number; work: number }
  | { is: "sum"; what: "grant" | "loan" | "cost"; letter: number; lines: number }
  | { is: "direct-over"; year: number; limit: number }
  | { is: "sub-over"; year: number; limit: number }
  | { is: "plus-over"; year: number; limit: number }
  | { is: "plus-runs-out"; year: number; total: number; inYear: number }
  | { is: "plus-independent" }
  | { is: "pell-over"; year: number; limit: number }
  | { is: "once"; name: string; year: number }
  | { is: "other-loan"; name: string }
  | { is: "more-than-cost"; by: number };

export type Price = { cost: number; costFrom: "lines" | "total" | "none"; grants: number; price: number | null; loans: number; parent: number; work: number; left: number | null; missing: Kind[];
  /** The letter gives one total and doesn't say if the missing costs are in it. */
  unsaid: boolean; whole: boolean; notes: Note[] };

const add = (items: Item[], kind: Kind) => Math.round(items.filter((i) => i.kind === kind).reduce((s, i) => s + i.year, 0));
const near = (a: number, b: number) => Math.abs(a - b) <= Math.max(5, b * 0.002);
/** A line called "Housing and food" covers both. */
export const covers = (i: Item): Kind[] => [...new Set<Kind>([i.kind, ...costsIn(i.name)])];

/** The price for the year. Loans and pay from a job are never taken off it. */
export function price(items: Item[], student: Student, living: Living = "campus", open = 0): Price {
  const notes: Note[] = [], unclear = items.filter((i) => i.kind === "ask" && i.year !== 0), costs = items.filter((i) => COSTS.includes(i.kind)), sum = Math.round(costs.reduce((s, i) => s + i.year, 0));
  if (unclear.length) notes.push({ is: "unclear", names: unclear.map((i) => i.name) });
  const unsure = items.filter((i) => i.open).length;
  if (unsure) notes.push({ is: "unsure", count: unsure });
  if (open) notes.push({ is: "loose", count: open });
  const most = items.filter((i) => i.kind === "coa").sort((a, b) => b.year - a.year)[0], coa = Math.round(Math.max(0, most?.year ?? 0));
  const byTotal = coa > 0 && (sum === 0 || (coa > sum && !near(coa, sum))), cost = byTotal ? coa : sum;
  if (coa > 0 && sum > 0 && !near(coa, sum)) notes.push({ is: "sum", what: "cost", letter: coa, lines: sum });
  const has = new Set(costs.flatMap(covers)), wanted = living === "home" ? COSTS.filter((k) => k !== "housing" && k !== "food") : COSTS;
  // A cost of attendance includes everything by law, so nothing is missing when the letter gives one. A "total cost" can be only what the college bills.
  const whole = coa > 0 && (byTotal || near(coa, sum)) && fullCost(most.name), missing = whole ? [] : wanted.filter((k) => !has.has(k) && !(byTotal && k === "tuition")), unsaid = byTotal && missing.length > 0;
  if (!cost) notes.push({ is: "no-cost" }); else if (unsaid) notes.push({ is: "unsaid", name: most.name, costs: missing }); else if (missing.length) notes.push({ is: "missing", costs: missing });

  const grants = add(items, "grant"), loans = add(items, "loan"), parent = add(items, "parent"), work = add(items, "work");
  for (const t of items.filter((i) => i.kind === "total")) {
    const n = t.name.toLowerCase();
    if (/after|net|remaining|balance|unmet|need|cost|expense/.test(n)) continue;
    const loan = /loan/.test(n), grant = /grant|scholar|gift|waiver/.test(n) && !/^grant total/.test(n);
    if (grant && !loan) { if (!near(t.year, grants)) notes.push({ is: "sum", what: "grant", letter: t.year, lines: grants }); }
    else if (loan && !grant) { if (!near(t.year, loans) && !near(t.year, loans + parent)) notes.push({ is: "sum", what: "loan", letter: t.year, lines: loans + parent }); }
    else if (loans + parent + work > 0 && t.year > grants + 5 && !notes.some((x) => x.is === "lumped")) notes.push({ is: "lumped", name: t.name, total: t.year, repay: Math.min(loans + parent, Math.round(t.year - grants)), work: near(t.year, grants + loans + parent + work) || near(t.year, grants + loans + work) ? work : 0 });
  }

  const direct = items.filter((i) => i.kind === "loan" && (i.loan === "sub" || i.loan === "unsub")).reduce((s, i) => s + i.year, 0), sub = items.filter((i) => i.loan === "sub").reduce((s, i) => s + i.year, 0);
  const limit = RULES.direct[student.independent ? "independent" : "dependent"][student.year - 1], subLimit = RULES.subsidized[student.year - 1];
  if (direct > limit + 5) notes.push({ is: "direct-over", year: direct, limit });
  else if (sub > subLimit + 5) notes.push({ is: "sub-over", year: sub, limit: subLimit });
  const plus = items.filter((i) => i.kind === "parent" && i.loan === "plus").reduce((s, i) => s + i.year, 0);
  if (plus && student.independent) notes.push({ is: "plus-independent" });
  else if (plus > RULES.plus.year + 5) notes.push({ is: "plus-over", year: plus, limit: RULES.plus.year });
  else if (plus * (5 - student.year) > RULES.plus.total) notes.push({ is: "plus-runs-out", year: plus, total: RULES.plus.total, inYear: Math.floor(RULES.plus.total / plus) + student.year });
  const pell = items.filter((i) => i.kind === "grant" && /\bpell\b/i.test(i.name)).reduce((s, i) => s + i.year, 0);
  if (pell > RULES.pell.most + 5) notes.push({ is: "pell-over", year: pell, limit: RULES.pell.most });
  for (const i of items) {
    const what = COSTS.includes(i.kind) ? "cost" : i.kind === "parent" ? "loan" : i.kind === "grant" || i.kind === "loan" || i.kind === "work" ? i.kind : null, why = doubtOf(i.name);
    if (i.year < 0 && what) notes.push({ is: "minus", name: i.name, year: -i.year, what });
    // A person has counted it. The page still says what the letter's own words are.
    else if (i.kind === "grant" && !i.open && i.year > 0 && why && why !== "words") notes.push({ is: "doubt", name: i.name, year: i.year, why });
    if (i.kind === "grant" && /\bteach\b/i.test(i.name)) notes.push({ is: "teach", year: i.year });
    if (i.kind === "grant" && /one.?time|first.?year|freshman|non.?renew|one.?year/i.test(i.name)) notes.push({ is: "once", name: i.name, year: i.year });
    if ((i.kind === "loan" || i.kind === "parent") && (!i.loan || i.loan === "other") && i.year > 0) notes.push({ is: "other-loan", name: i.name });
  }
  // No price while a marked line is unconfirmed, while a line may be a gift or a loan, or while an amount has no place.
  const p = cost && !open && !unsure && !unclear.length && !missing.includes("tuition") ? cost - grants : null;
  if (p !== null && p < 0 && !missing.length) notes.push({ is: "more-than-cost", by: -p });
  return { cost, costFrom: !cost ? "none" : byTotal ? "total" : "lines", grants, price: p, loans, parent, work, left: p === null ? null : p - loans - work, missing, unsaid, whole: p !== null && !missing.length, notes };
}

export type Offer = { id: string; college: string; price: Price };
/** Lowest price first. Offers with costs left out come after, and never count as the lowest. */
export function compare(offers: Offer[]): { order: Offer[]; lowest: string | null; apart: number | null } {
  const whole = offers.filter((o) => o.price.whole).sort((a, b) => a.price.price! - b.price.price!), part = offers.filter((o) => !o.price.whole).sort((a, b) => (a.price.price ?? Infinity) - (b.price.price ?? Infinity) || 0);
  return { order: [...whole, ...part], lowest: whole.length > 1 && !part.length && whole[0].price.price! < whole[1].price.price! ? whole[0].id : null, apart: whole.length > 1 ? whole.at(-1)!.price.price! - whole[0].price.price! : null };
}

/** What the student would owe after four years like this one, before interest. */
export const fourYears = (p: Price, student: Student) => {
  const left = 5 - student.year, year = RULES.direct[student.independent ? "independent" : "dependent"];
  return { years: left, price: p.price === null ? null : p.price * left, owed: Math.min(p.loans * left, Math.max(p.loans, RULES.direct.total[student.independent ? "independent" : "dependent"])), most: year.slice(student.year - 1).reduce((a, b) => a + b, 0) };
};
