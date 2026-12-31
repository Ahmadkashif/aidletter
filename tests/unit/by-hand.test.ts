import { describe, expect, it } from "vitest";
import { label } from "../../src/engine/kinds.ts";
import { compare, price, type Item, type Student } from "../../src/engine/price.ts";
import { read, yearly, type Bit } from "../../src/engine/read.ts";
import { ask, say } from "../../src/engine/words.ts";

const first: Student = { year: 1, independent: false };
/** Lays plain text out on a page: every character 6 wide, every line 14 high. */
export const page = (text: string): Bit[] => text.split("\n").flatMap((l, n) => [...l.matchAll(/\S+(?: \S+)*/g)].map((m) => ({ text: m[0], x: m.index * 6, y: n * 14, w: m[0].length * 6, h: 10, page: 1 })));
const items = (text: string, answers: Record<string, Item["kind"]> = {}): Item[] => read(page(text)).lines.map((l) => ({ ...l, kind: answers[l.name] ?? l.kind }));

// The three letters in study/by-hand.md. The numbers were worked out there first.
const ridge = `Marlow Ridge College
                                     Fall      Spring    Year
Tuition and fees                     $15,200   $15,200   $30,400
Housing and food                     $6,100    $6,100    $12,200
Books, transportation and personal   $1,700    $1,700    $3,400

Awards                               Fall      Spring    Year
Ridge Merit Scholarship              $7,000    $7,000    $14,000
Direct Unsubsidized Award            $1,000    $1,000    $2,000
Marlow Future Award                  $1,500    $1,500    $3,000
Total awards                         $9,500    $9,500    $19,000`;
const tilden = `Tilden State University
Cost of attendance         $27,900
Your financial aid
Federal Pell Grant         $5,200
Tilden Access Grant        $4,300
Direct Subsidized Loan     $3,500
Federal Work-Study         $2,400
Total financial aid        $15,400
Remaining cost             $12,500`;
const harrow = `Harrow Bay University
Tuition                    $21,600
Mandatory fees             $1,400
Bay Scholars Grant         $11,000
State Opportunity Grant    $2,500
Your balance               $9,500`;

describe("the three letters worked out by hand", () => {
  it("1: a loan called an award is not free, and an unclear award stops the price", () => {
    const open = price(items(ridge), first);
    expect(open).toMatchObject({ cost: 46000, grants: 14000, loans: 2000, price: null, left: null, whole: false });
    expect(open.notes.map((n) => say(n)).join(" ")).toContain('doesn\'t say what "Marlow Future Award" is');
    expect(ask(open.notes[0])).toBe('Is "Marlow Future Award" a grant or scholarship, or does it have to be repaid?');
    const gift = price(items(ridge, { "Marlow Future Award": "grant" }), first), loan = price(items(ridge, { "Marlow Future Award": "loan" }), first);
    expect(gift).toMatchObject({ grants: 17000, price: 29000, loans: 2000, left: 27000 });
    expect(loan).toMatchObject({ grants: 14000, price: 32000, loans: 5000, left: 27000 });
    expect(gift.notes).toContainEqual({ is: "lumped", name: "Total awards", total: 19000, repay: 2000, work: 0 });
    expect(loan.notes).toContainEqual({ is: "lumped", name: "Total awards", total: 19000, repay: 5000, work: 0 });
  });
  it("2: work-study inside the total is not taken off the price", () => {
    const p = price(items(tilden), first);
    expect(p).toMatchObject({ cost: 27900, costFrom: "total", grants: 9500, price: 18400, loans: 3500, work: 2400, left: 12500, missing: [], whole: true });
    expect(p.notes).toEqual([{ is: "lumped", name: "Total financial aid", total: 15400, repay: 3500, work: 2400 }]);
  });
  it("3: a letter without housing and food never looks cheaper", () => {
    const p = price(items(harrow), first), t = price(items(tilden), first);
    expect(p).toMatchObject({ cost: 23000, grants: 13500, price: 9500, missing: ["housing", "food", "books", "travel", "personal"], whole: false });
    expect(price(items(harrow), first, "home").missing).toEqual(["books", "travel", "personal"]);
    const c = compare([{ id: "harrow", college: "Harrow Bay", price: p }, { id: "tilden", college: "Tilden State", price: t }]);
    expect(c.order.map((o) => o.id)).toEqual(["tilden", "harrow"]);
    expect(c.lowest).toBeNull();
  });
});

describe("a loan is never counted as a gift", () => {
  const names = ["Direct Unsubsidized Award", "Federal Direct Subsidized", "Unsub Stafford Award", "Parent PLUS Award", "Federal PLUS Assistance", "Family Education Financing", "Campus Lending Program", "Loan Replacement Grant", "Scholarship Loan", "Grant/Loan", "Future Award", "Opportunity Fund", "Dean's Honors", "College Plus Scholarship", "Student Aid", "Credit Union Award", "Tuition Assistance"];
  for (const under of [null, "grant", "loan", "work", "cost"] as const)
    it(`under ${under ?? "no"} heading`, () => { for (const n of names) expect([n, label(n, under).kind]).not.toEqual([n, "grant"]); });
  it("still knows plain gifts", () => { for (const n of ["Federal Pell Grant", "FSEOG", "Merit Scholarship", "Tuition Remission", "State Need-Based Grant"]) expect([n, label(n)]).toEqual([n, { kind: "grant", sure: true }]); });
  it("warns that a TEACH Grant can turn into a loan", () => { expect(label("Federal TEACH Grant").kind).toBe("ask"); expect(price([{ name: "Federal TEACH Grant", kind: "grant", year: 4000 }], first).notes.some((n) => n.is === "teach")).toBe(true); });
});

describe("amounts for the year", () => {
  it("adds terms, and doesn't add a total to them", () => {
    const t = (v: number, is: "term" | "total" | null = null) => ({ v, is });
    expect(yearly([t(500, "term"), t(500, "term")])).toMatchObject({ year: 1000, sure: true });
    expect(yearly([t(400), t(300), t(300), t(1000)])).toMatchObject({ year: 1000, sure: true });
    expect(yearly([t(1000), t(500), t(500)])).toMatchObject({ year: 1000, sure: true });
    expect(yearly([t(500, "term")]).sure).toBe(false);
    expect(yearly([t(700), t(500)]).sure).toBe(false);
  });
});

describe("federal limits", () => {
  const loan = (name: string, year: number): Item => ({ name, year, ...label(name) }), base: Item[] = [{ name: "Cost of attendance", kind: "coa", year: 60000 }];
  const has = (i: Item[], s = first) => price([...base, ...i], s).notes.map((n) => n.is);
  it("allows the limit and warns above it, for each year and kind of student", () => {
    for (const [independent, limits] of [[false, [5500, 6500, 7500, 7500]], [true, [9500, 10500, 12500, 12500]]] as const)
      limits.forEach((l, i) => { const s = { year: (i + 1) as 1, independent }; expect(has([loan("Direct Unsubsidized Loan", l)], s)).toEqual([]); expect(has([loan("Direct Unsubsidized Loan", l + 100)], s)).toEqual(["direct-over"]); });
    [3500, 4500, 5500, 5500].forEach((l, i) => { const s = { year: (i + 1) as 1, independent: true }; expect(has([loan("Direct Subsidized Loan", l)], s)).toEqual([]); expect(has([loan("Direct Subsidized Loan", l + 100)], s)).toEqual(["sub-over"]); });
  });
  it("knows both parent loan limits", () => {
    expect(has([loan("Parent PLUS Loan", 16250)])).toEqual([]);
    const n = price([...base, loan("Parent PLUS Loan", 20000)], first).notes;
    expect(n).toEqual([{ is: "plus-runs-out", year: 20000, total: 65000, inYear: 4 }]);
    expect(has([loan("Parent PLUS Loan", 31000)])).toEqual(["plus-over"]);
    expect(has([loan("Parent PLUS Loan", 20000)], { year: 2, independent: false })).toEqual([]);
    expect(has([loan("Parent PLUS Loan", 5000)], { year: 1, independent: true })).toEqual(["plus-independent"]);
  });
});
