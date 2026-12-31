import { describe, expect, it } from "vitest";
import { label } from "../../src/engine/kinds.ts";
import { price } from "../../src/engine/price.ts";
import { read, type Bit } from "../../src/engine/read.ts";
import { bitsOf } from "../../study/pdf.ts";
/** A made-up letter: each row is [words, amount], ["", ""] is a gap, and a third value moves the words to the right. "---" starts a page. */
type Row = [string, string?, number?];
const letter = (rows: Row[]) => {
  let page = 1, y = 60; const out: Bit[] = [], put = (text: string, x: number) => out.push({ text, x, y, w: text.length * 5.5, h: 11, page });
  for (const [words, amount, x] of rows) { if (words === "---") { page++; y = 60; continue; } if (words) put(words, x ?? 72); if (amount) amount.split("|").forEach((a, i) => put(a, 360 + i * 70)); y += 20; }
  return read(out).lines;
};
const get = (rows: Row[], name: string) => { const l = letter(rows).find((x) => x.name.startsWith(name) && x.year === 1200); expect(l, name).toBeDefined(); return l!; };
const costs: Row[] = [["Costs"], ["Tuition", "$20,000"], ["Housing", "$8,000"]];

describe("a cost word under an aid heading is never clear", () => {
  for (const h of ["Financial Assistance", "Financial Aid", "Your awards", "Your aid package", "University aid", "Grants", "Scholarships and grants", "Grants and loans", "Loans", "Work-Study"])
    for (const n of ["Tuition", "Tuition Plus", "Housing", "Book Money", "Meal Plan"]) it(`${n} under ${h}`, () => {
      expect(get([["Alder Fen College"], ...costs, [h], ["Alder Grant", "$5,000"], [n, "$1,200"]], n).sure).toBe(false);
      expect(get([["Alder Fen College"], [h], [n, "$1,200"], ["Alder Grant", "$5,000"]], n).sure).toBe(false);
    });
  const aid: Row[] = [...costs, ["Financial Assistance"]];
  it("also below a smaller heading", () => expect(get([...aid, ["Alder Grant", "$5,000"], ["From the college"], ["Tuition Plus", "$1,200"]], "Tuition Plus").sure).toBe(false));
  it("also in a table with terms", () => expect(get([...aid, ["Name", "Fall|Spring|Total"], ["Tuition Plus", "$600|$600|$1,200"]], "Tuition Plus").sure).toBe(false));
  it("also on the next page", () => expect(get([...aid, ["Alder Grant", "$5,000"], ["---"], ["Tuition Plus", "$1,200"]], "Tuition Plus").sure).toBe(false));
  it("also when the heading is in the middle of the page", () => expect(get([["Costs", "", 260], ...costs.slice(1), ["Financial Assistance", "", 260], ["Tuition Plus", "$1,200"]], "Tuition Plus").sure).toBe(false));
  it("also with no heading, below a line of aid", () => expect(get([["Tuition", "$20,000"], ["Alder Grant", "$5,000"], ["Tuition Plus", "$1,200"]], "Tuition Plus").sure).toBe(false));
  it("and plain costs under their own heading stay clear", () => { const l = letter([["Alder Fen College"], ["Aid offer, 2027-28"], ...costs, ["Financial Assistance"], ["Alder Grant", "$5,000"]]); expect(l.map((x) => [x.kind, x.sure])).toEqual([["tuition", true], ["housing", true], ["grant", true]]); });
});

describe("an aid word under a cost heading is never clear", () => {
  for (const h of ["Costs", "Direct costs", "Estimated expenses", "Charges"])
    for (const n of ["Alder Grant", "Federal Pell Grant", "Merit Scholarship", "Direct Subsidized Loan", "Parent PLUS Loan", "Federal Work-Study", "Tuition Assistance", "Housing Award", "Tuition Credit", "Food Stipend"])
      it(`${n} under ${h}`, () => expect(get([[h], ["Tuition", "$20,000"], [n, "$1,200"]], n).sure).toBe(false));
});

describe("neither a cost nor aid until a person says so", () => {
  const names = ["Tuition Payment Plan", "Payment plan", "Housing Deposit", "Enrollment deposit", "First installment", "Tuition instalments", "Tuition Waiver", "Fee waivers", "Insurance refund", "Tuition Refund", "Amount due", "Balance due", "Tuition due now", "Prepaid Tuition", "Tuition payment"];
  for (const n of names) it(n, () => {
    for (const under of [null, "aid", "after", "grant", "loan", "work", "cost"] as const) expect([under, label(n, under)]).toEqual([under, { kind: "ask", sure: false }]);
    for (const h of ["Costs", "Financial Assistance"]) {
      const lines = letter([...costs, [h], [n, "$1,200"]]), l = lines.find((x) => x.year === 1200);
      expect(l).toMatchObject({ kind: "ask", sure: false });
      expect(price(lines.map((x) => ({ ...x, open: !x.sure })), { year: 1, independent: false }).price).toBeNull();
    }
  });
  it("takes a waiver as free money once a person has said so", () => {
    const said = letter([...costs, ["Financial Assistance"], ["Tuition Waiver", "$1,200"]]).map((l) => ({ ...l, kind: l.kind === "ask" ? "grant" as const : l.kind }));
    expect(price(said, { year: 1, independent: false }).price).toBe(26800);
  });
  it("the reviewer's letter gives $37,000 and never $38,200", async () => {
    const { lines, loose } = read(await bitsOf(new URL("../../study/look/payment-plan.pdf", import.meta.url).pathname)), first = { year: 1, independent: false } as const;
    expect(loose).toEqual([]);
    expect(lines.find((l) => l.name === "Tuition Payment Plan")).toMatchObject({ kind: "ask", sure: false, year: 1200, why: expect.stringContaining("not a cost or aid") });
    expect(price(lines.map((l) => ({ ...l, open: l.kind === "ask" && /Plan/.test(l.name) })), first).price).toBeNull();
    const said = lines.map((l) => ({ ...l, open: false, kind: /Payment Plan/.test(l.name) ? "skip" as const : /Opportunity/.test(l.name) ? "grant" as const : l.kind }));
    expect(price(said, first).price).toBe(37000);
  });
});
