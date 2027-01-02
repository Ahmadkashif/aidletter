import { describe, expect, it } from "vitest";
import { compare, price, type Item, type Student } from "../../src/engine/price.ts";
import { read, type Bit } from "../../src/engine/read.ts";
import { ask, say } from "../../src/engine/words.ts";

/** Lays plain text out on a page: every character 6 wide, every line 14 high. */
const page = (text: string): Bit[] => text.split("\n").flatMap((l, n) => [...l.matchAll(/\S+(?: \S+)*/g)].map((m) => ({ text: m[0], x: m.index * 6, y: n * 14, w: m[0].length * 6, h: 10, page: 1 })));
const first: Student = { year: 1, independent: false };
const costs = `Alder Fen College
Costs
Tuition and fees                     $30,000
Housing and food                     $12,000
Books and supplies                   $1,000
Transportation                       $1,000
Personal costs                       $1,000
Your grants
Alder Grant                          $10,000`;
const at = (text: string) => read(page(text)), line = (text: string, name: string) => at(text).lines.find((l) => l.name.toLowerCase().includes(name.toLowerCase()))!;
/** As if a person pressed "That's right" on every marked line without a choice to make. */
const pressed = (text: string) => price(at(text).lines, first);

describe("only money that is certain for this one year is free", () => {
  const unsure = ["Merit Scholarship (declined)", "State Grant - not eligible", "State Grant, not awarded", "Merit Scholarship (cancelled)", "Fen Scholarship (withdrawn)", "Merit Scholarship - waitlisted", "State Grant (ineligible)", "Declined: Merit Scholarship",
    "Fen Scholarship, up to", "Housing Grant (if you live on campus)", "State Grant (pending verification)", "Conditional Merit Scholarship", "Merit Scholarship, subject to final transcript", "Possible State Grant", "Grant you may receive", "Fen Scholarship (on-campus students only)", "Tentative State Grant", "Merit Scholarship until May",
    "Merit Scholarship, 4-year value", "Merit Scholarship (renewable for 8 semesters)", "Fen Scholarship over your college career, total value", "Merit Scholarship, all four years", "Merit Scholarship 2027-2031", "Fen Scholarship (sophomore year)", "Merit Scholarship for 12 quarters"];
  for (const n of unsure) it(n, () => {
    const l = line(`${costs}\n${n.padEnd(70)}$6,000`, n.replace(/:.*/, "").slice(0, 12));
    expect(l, n).toMatchObject({ kind: "ask", sure: false }); expect(l.why).toMatch(/\w/);
    expect(pressed(`${costs}\n${n.padEnd(70)}$6,000`).price).toBeNull();
  });
  it("the word can stand in a column of its own, before or after the amount, or in the heading", () => {
    for (const t of [`${costs}\nMerit Scholarship        Declined      $6,000`, `${costs}\nMerit Scholarship                    $6,000     Declined`, `${costs}\n\nDeclined awards\nMerit Scholarship                    $6,000`, `${costs}\n\nScholarships you may be eligible for\nMerit Scholarship                    $6,000`, `${costs}\n\nPending\nMerit Scholarship                    $6,000`, `Your grants                          Declined\nMerit Scholarship                    $6,000`, `Your grants                          4-year total\nMerit Scholarship                    $6,000`])
      expect(line(t, "Merit Scholarship"), t).toMatchObject({ kind: "ask", sure: false });
  });
  it("the word can stand in a footnote, or just under the line", () => {
    expect(line(`${costs}\nMerit Scholarship*                   $6,000\n\n\n* Pending final transcript.`, "Merit")).toMatchObject({ kind: "ask", sure: false });
    expect(line(`${costs}\nMerit Scholarship                    $6,000\n  Pending final transcript`, "Merit")).toMatchObject({ kind: "ask", sure: false });
  });
  it("a declined loan or job waits for a person too, and a loan with a limit is marked", () => {
    expect(line(`${costs}\nDirect Subsidized Loan (declined)    $3,500`, "Direct")).toMatchObject({ kind: "ask", sure: false });
    expect(line(`${costs}\nFederal Work-Study - not eligible    $2,000`, "Work")).toMatchObject({ kind: "ask", sure: false });
    expect(line(`${costs}\nDirect Subsidized Loan, up to        $3,500`, "Direct")).toMatchObject({ kind: "loan", sure: false });
  });
  it("a cost that depends on something is marked", () => {
    expect(line(`${costs.replace("Your grants", "Parking (if you bring a car)         $300\nYour grants")}`, "Parking").sure).toBe(false);
    expect(line(`${costs.replace("Your grants", "Health insurance (waived)            $2,300\nYour grants")}`, "Health")).toMatchObject({ kind: "ask", sure: false });
  });
  it("words we don't know beside a gift mark it, and plain names stay clear", () => {
    for (const n of ["Merit Scholarship (code Q7 zeta)", "Alumni Grant - frobnicated", "State Grant awaits countersign"]) { const l = line(`${costs}\n${n.padEnd(50)}$6,000`, n.slice(0, 10)); expect(l, n).toMatchObject({ sure: false }); expect(l.why, n).toMatch(/\w/); }
    for (const n of ["Merit Scholarship", "Federal Pell Grant", "FSEOG", "Founders Scholarship (renewable)", "State Need-Based Grant", "Alder Grant, 2027-28", "Presidential Scholarship per year", "Merit Scholarship (fall and spring)", "First-Year Scholarship", "Dean's Scholarship for two semesters"]) expect([n, line(`${costs}\n${n.padEnd(50)}$6,000`, n.slice(0, 10))]).toMatchObject([n, { kind: "grant", sure: true }]);
  });
  it("boxes to tick and a sentence above the list change nothing", () => {
    for (const t of [`${costs}\nMerit Scholarship                    $6,000     Accept     Decline`, `${costs}\nMerit Scholarship                    $6,000     Accepted / Declined`, `${costs}\nAccept or decline your awards\nMerit Scholarship                    $6,000`, `Please return this if you decline.\n\n${costs}\nMerit Scholarship                    $6,000`]) expect(line(t, "Merit Scholarship"), t).toMatchObject({ kind: "grant", sure: true });
  });
  it("nothing to ask about when the amount is $0", () => expect(pressed(`${costs}\nMerit Scholarship                    $0         Declined`)).toMatchObject({ grants: 10000, price: 35000 }));
  it("letters that say nothing of the kind read as before", () => {
    for (const n of ["Fen Merit Scholarship", "State Tuition Grant", "Federal Supplemental Educational Opportunity Grant", "Scholarship for Nursing Students", "Federal Pell Grant 2027-28", "First-year only scholarship"]) expect([n, line(`${costs}\n${n.padEnd(60)}$6,000`, n.slice(0, 12)).sure]).toEqual([n, true]);
    for (const n of ["Campus job (Federal Work-Study)", "On-campus employment", "Parent PLUS Loan"]) expect([n, line(`${n.padEnd(60)}$6,000`, n.slice(0, 10)).sure]).toEqual([n, true]);
  });
  it("a line that a person took anyway says so beside the price, in both languages", () => {
    const p = price([{ name: "Cost of attendance", kind: "coa", year: 40000 }, { name: "Merit Scholarship (declined)", kind: "grant", year: 6000 }], first), n = p.notes.find((x) => x.is === "doubt")!;
    expect(say(n)).toContain("Merit Scholarship (declined)"); expect(say(n, "es")).toContain("dinero gratis"); expect(ask(n)).toMatch(/\?$/);
  });
});

describe("a minus is taken off", () => {
  it("Less: reduction of grant", () => {
    const t = `${costs}\nLess: reduction of grant             -$2,000`, l = line(t, "reduction");
    expect(l).toMatchObject({ kind: "grant", year: -2000, sure: false }); expect(l.why).toMatch(/off/);
    expect(pressed(t)).toMatchObject({ cost: 45000, grants: 8000, price: 37000, whole: true });
    expect(pressed(t).notes.map((n) => say(n)).join(" ")).toContain("$2,000 off");
  });
  for (const [n, v] of [["Grant reduction", "$2,000"], ["Scholarship reversal", "($2,000)"], ["Alder Grant correction", "-$2,000"], ["State Grant", "-$2,000"], ["State Grant", "–$2,000"], ["State Grant", "−$2,000"]] as const)
    it(`${n} ${v}`, () => expect(pressed(`${costs}\n${n.padEnd(37)}${v}`)).toMatchObject({ grants: 8000, price: 37000 }));
  it("but grants that the letter takes off the costs are still grants", () => {
    expect(pressed(costs.replace("$10,000", "-$10,000"))).toMatchObject({ grants: 10000, price: 35000 });
    expect(pressed(`${costs.replace("$10,000", "-$10,000")}\nFederal Pell Grant                   -$5,000`)).toMatchObject({ grants: 15000, price: 30000 });
  });
  it("a cost or a loan with a minus beside others is taken off its own group", () => {
    expect(pressed(costs.replace("Your grants", "Housing credit adjustment            -$500\nYour grants")).cost === 44500 || line(costs.replace("Your grants", "Housing credit adjustment            -$500\nYour grants"), "Housing credit").kind === "ask").toBe(true);
    expect(pressed(`${costs}\nDirect Subsidized Loan               $3,500\nDirect Unsubsidized Loan             -$1,000`).loans).toBe(2500);
  });
  it("the same line once more with a minus needs an answer", () => expect(line(`${costs}\nState Grant                          $4,000\nState Grant                          -$4,000`, "State")).toMatchObject({ kind: "ask", sure: false }));
});

describe("a letter with costs missing is never whole", () => {
  const billed = `Cedar College
Tuition and fees                     $26,000
Housing                              $5,000
Food                                 $3,000
Total cost                           $34,000
Cedar Grant                          $10,000`;
  it("Total cost of billed costs only", () => {
    const p = pressed(billed);
    expect(p).toMatchObject({ price: 24000, whole: false, missing: ["books", "travel", "personal"] });
    expect(p.notes.map((n) => say(n)).join(" ")).toContain("books, transportation and personal costs");
    const c = compare([{ id: "a", college: "Cedar", price: p }, { id: "b", college: "Alder", price: pressed(costs) }]);
    expect(c.order.map((o) => o.id)).toEqual(["b", "a"]); expect(c.lowest).toBeNull();
  });
  for (const t of ["Total costs", "Estimated cost", "Total estimated expenses", "Total direct cost of attendance", "Total yearly cost"]) it(`${t}, alone`, () => {
    const p = price([{ name: t, kind: "coa", year: 34000 }, { name: "Cedar Grant", kind: "grant", year: 10000 }] as Item[], first);
    expect(p).toMatchObject({ price: 24000, whole: false }); expect(p.missing).toEqual(["housing", "food", "books", "travel", "personal"]);
    expect(p.notes.map((n) => say(n)).join(" ")).toContain(`"${t}"`); expect(p.notes.map(ask).join(" ")).toContain(t);
  });
  it("a total with every cost beside it, and a real cost of attendance, are whole", () => {
    expect(pressed(costs.replace("Your grants", "Total cost                           $45,000\nYour grants"))).toMatchObject({ whole: true, missing: [], price: 35000 });
    expect(pressed("Cost of attendance                   $40,000\nAlder Grant                          $10,000")).toMatchObject({ whole: true, price: 30000 });
  });
});
