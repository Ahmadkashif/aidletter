import { existsSync, readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { price } from "../../src/engine/price.ts";
import { read } from "../../src/engine/read.ts";
import { bitsOf } from "../../study/pdf.ts";
const dir = new URL("../../study/practice/", import.meta.url).pathname;
const letters: { id: string; rows: [string, string, number][]; answer: { cost: number; free: number; price: number | "ask"; missing: string[] } }[] = JSON.parse(readFileSync(`${dir}answers.json`, "utf8"));
const root = new URL("../../study/", import.meta.url).pathname, files = ["practice", "test", "test2", "look"].flatMap((d) => (existsSync(`${root}${d}`) ? readdirSync(`${root}${d}`).filter((f) => f.endsWith(".pdf")).map((f) => `${d}/${f}`) : []));
describe("no amount goes missing without a word", () => {
  for (const f of files) it(f, async () => {
    const bits = await bitsOf(root + f), { lines, loose } = read(bits), known = new Set([...lines.flatMap((l) => l.parts), ...loose.map((l) => l.amount)]);
    const page = bits.map((b) => b.text).join("  "), amounts = [...page.matchAll(/\$\s?(\d[\d,]*(?:\.\d+)?)|\b(\d{1,3}(?:,\d{3})+(?:\.\d+)?)\b/g)].map((m) => Number((m[1] ?? m[2]).replace(/,/g, ""))).filter((v) => v > 0);
    // The same money told twice, once in a table and once in a sentence, counts as known.
    expect(amounts.filter((v) => !known.has(v))).toEqual([]);
  });
});
describe("the practice letters", () => {
  for (const w of letters) it(w.id, async () => {
    const bits = await bitsOf(`${dir}${w.id}.pdf`), { lines } = read(bits), p = price(lines, { year: 1, independent: false });
    for (const [name, kind, year] of w.rows) expect(lines.some((l) => l.name.toLowerCase().includes(name.toLowerCase()) && l.kind === kind && l.year === year), `${name} ${kind} ${year}`).toBe(true);
    expect({ cost: p.cost, free: p.grants, price: p.price ?? "ask", missing: p.missing }).toEqual(w.answer);
  });
  it("asks about a deposit in a sentence", async () => {
    const bits = await bitsOf(`${dir}07-sentences.pdf`);
    const { lines, loose } = read(bits);
    expect(loose).toEqual([]);
    expect(lines.find((l) => l.year === 300)).toMatchObject({ kind: "ask", sure: false });
    expect(price(lines, { year: 1, independent: false })).toMatchObject({ price: null, whole: false });
    expect(price(lines.map((l) => (l.year === 300 ? { ...l, kind: "skip" as const } : l)), { year: 1, independent: false }).price).toBe(16400);
  });
});

describe("nothing has a price until a person has confirmed every marked line", () => {
  const first = { year: 1, independent: false } as const, letter = async (f: string) => read(await bitsOf(`${root}${f}`));
  it("asks which column is the student's when the headings aren't terms", async () => {
    const { lines } = await letter("test2/letter-13.pdf"), food = lines.find((l) => l.name === "Housing and food")!;
    expect(food).toMatchObject({ sure: false, year: 0, columns: [{ name: "Living on campus", v: 13800 }, { name: "Living at home", v: 5200 }] });
    const marked = lines.map((l) => ({ ...l, open: !l.sure }));
    expect(price(marked, first)).toMatchObject({ price: null, whole: false, left: null });
    // One line left is enough to hold the price back.
    const pick = (n: number) => marked.map((l) => ({ ...l, year: l.columns?.[n].v ?? l.year, open: false }));
    expect(price([...pick(0).slice(1), { ...pick(0)[0], open: true }], first).price).toBeNull();
    expect(price(pick(0), first).price).toBe(27500);
    expect(price(pick(1), first).price).toBe(20100);
  });
  it("lists 2000 as money and not as a year, and leaves the award code out", async () => {
    const { lines, loose } = await letter("test2/letter-15.pdf"), all = [...lines.map((l) => l.year), ...loose.map((l) => l.amount)];
    expect(all).toContain(2000); expect(all).not.toContain(4460); expect(lines.every((l) => !l.sure)).toBe(true);
  });
  it("takes the year's amount and not the four-year one", async () => {
    const { lines, loose } = await letter("test2/letter-17.pdf");
    expect(lines.find((l) => /Chancellor/.test(l.name))).toMatchObject({ kind: "grant", year: 10000, sure: false });
    expect(loose.map((l) => l.amount)).toEqual([40000]);
  });
  for (const f of files) it(`no sure price from ${f} while a line is marked`, async () => {
    const { lines, loose } = await letter(f), p = price(lines.map((l) => ({ ...l, open: !l.sure })), first, "campus", loose.length);
    if (loose.length || lines.some((l) => !l.sure)) expect(p.price).toBeNull();
  });
});
