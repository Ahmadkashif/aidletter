import { offersOf, standing, studentsOf } from "@/product/students";
import { api, download } from "@/server/api";
import { today } from "@/server/zone";

/** A cell that a spreadsheet will never run as a formula. */
const cell = (v: string | number | null) => { const s = v === null ? "" : typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export const GET = api(({ ws }) => {
  const rows: (string | number | null)[][] = [["Student", "Where they are", "College", "Checked", "Chosen", "Costs for the year", "Free money", "Price", "Student loans", "Parent loans", "Campus job", "Still to find", "Costs left out"]];
  for (const s of studentsOf(ws)) {
    const offers = offersOf(ws, s), { words } = standing(s, offers);
    if (!offers.length) rows.push([s.name, words, ...Array<null>(11).fill(null)]);
    for (const { price: p, ...o } of offers) rows.push([s.name, words, o.college, p ? "yes" : "no", s.chosen_id === o.id ? "yes" : "", p?.cost ?? null, p?.grants ?? null, p?.price ?? null, p?.loans ?? null, p?.parent ?? null, p?.work ?? null, p?.left ?? null, p ? `${p.unsaid ? "not said: " : ""}${p.missing.join(", ")}` : null]);
  }
  return download(`\uFEFF${rows.map((r) => r.map(cell).join(",")).join("\r\n")}\r\n`, `students-${today(ws)}.csv`, "text/csv; charset=utf-8");
}, { always: true });
