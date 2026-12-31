/** Reads every letter in a folder once and writes what the reader says, before anyone has checked a line.
 *  Run: node study/run.ts <folder with PDFs> <output.json> */
import { readdirSync, writeFileSync } from "node:fs";
import { price } from "../src/engine/price.ts";
import { read } from "../src/engine/read.ts";
import { bitsOf } from "./pdf.ts";
const [dir, to] = process.argv.slice(2), out = [];
for (const f of readdirSync(dir).filter((x) => x.toLowerCase().endsWith(".pdf")).sort()) {
  const { lines, loose } = read(await bitsOf(`${dir}/${f}`)), first = { year: 1, independent: false } as const, p = price(lines.map((l) => ({ ...l, open: !l.sure })), first, "campus", loose.length), none = price(lines, first);
  out.push({ letter: f, lines: lines.map((l) => ({ words: l.name, kind: l.kind, loan: l.loan ?? null, year: l.year, sure: l.sure, amounts: l.parts })), cost: p.cost, free: p.grants, loans: p.loans, parentLoans: p.parent, work: p.work, ask: lines.filter((l) => l.kind === "ask").map((l) => l.name), price: p.price ?? "ask first", priceIfAllConfirmed: none.price ?? "ask first", unplaced: loose.map((l) => ({ words: l.words, amount: l.amount })), missing: p.missing, notes: p.notes });
}
writeFileSync(to, JSON.stringify(out, null, 1));
