/** Compares a run on the practice letters with their answers. Run: node study/score.ts <output.json> */
import { readFileSync } from "node:fs";
type Out = { letter: string; lines: { words: string; kind: string; year: number; sure: boolean }[]; cost: number; free: number; price: number | string; priceIfAllConfirmed: number | string; unplaced: { words: string; amount: number }[]; missing: string[] };
const got: Out[] = JSON.parse(readFileSync(process.argv[2], "utf8")), want = JSON.parse(readFileSync(new URL("./practice/answers.json", import.meta.url), "utf8")) as { id: string; rows: [string, string, number][]; answer: { cost: number; free: number; price: number | "ask"; missing: string[] } }[];
let right = 0, all = 0, sureWrong = 0, whole = 0;
for (const w of want) {
  const g = got.find((x) => x.letter === `${w.id}.pdf`)!, used = new Set<number>(), bad: string[] = [];
  for (const [n, k, y] of w.rows) { all++; const i = g.lines.findIndex((l, j) => !used.has(j) && l.words.toLowerCase().includes(n.toLowerCase()) && l.year === y); if (i >= 0) used.add(i); if (i >= 0 && g.lines[i].kind === k) right++; else bad.push(`${n} ${k} ${y}`); }
  g.lines.forEach((l, i) => { if (!used.has(i) && l.kind !== "skip") bad.push(`extra ${l.words} ${l.kind} ${l.year} ${l.sure ? "SURE" : ""}`); if (l.sure && l.kind !== "skip" && !w.rows.some(([n, k, y]) => l.words.toLowerCase().includes(n.toLowerCase()) && k === l.kind && y === l.year)) sureWrong++; });
  const ok = g.cost === w.answer.cost && g.free === w.answer.free && (w.answer.price === "ask" ? typeof g.priceIfAllConfirmed === "string" : g.priceIfAllConfirmed === w.answer.price) && JSON.stringify(g.missing) === JSON.stringify(w.answer.missing);
  if (ok) whole++;
  console.log(w.id, ok ? "answer right" : `ANSWER WRONG cost ${g.cost} free ${g.free} price ${g.price} missing ${g.missing}`, bad.length ? bad : "", g.unplaced.length ? `unplaced: ${g.unplaced.map((u) => `${u.amount} <${u.words.slice(0, 50)}>`).join(" | ")}` : "");
}
console.log(`lines ${right} of ${all}, sure but wrong ${sureWrong}, whole letters ${whole} of ${want.length}`);
