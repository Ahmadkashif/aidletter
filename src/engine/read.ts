import { COSTS, type Kind, type Doubt, doubtAbove, doubtOf, heading, label, neither, type Label, type Under, WHY } from "./kinds.ts";

/** A piece of text and where it is on the page. y grows downwards. */
export type Bit = { text: string; x: number; y: number; w: number; h: number; page: number };
export type Line = Label & { id: number; name: string; year: number; parts: number[]; how: "one" | "sum" | "total"; page: number; box: [number, number, number, number]; why?: string; columns?: Column[] };
type Cell = { text: string; x: number; r: number; y: number; h: number; page: number; money: number | null; minus?: boolean; plain?: boolean; seen: Seen[] };
/** Amounts under headings that aren't terms, such as "Living at home". Only a person can say which one is the student's. */
export type Column = { name: string; v: number };
/** One amount on the page. `used` once a line has taken it. */
type Seen = { v: number; words: string; used: boolean };
export type Loose = { id: number; words: string; amount: number };

const MONEY = /^[-−(]?\s*\$?\s*[-−]?\s*(\d{1,3}(?:,\d{3})+|\d+)?(\.\d{1,3})?\s*\)?$/;
/** "$5,730.00" gives 5730. "Year 2" and "2026" give null. A plain number needs a $ sign, a comma or cents. */
export function money(s: string): number | null {
  const t = s.trim().replace(/^[-−–]\s*(?=\$)/, "");
  if (!t || !MONEY.test(t) || !/\d/.test(t)) return null;
  if (!/[$,.]/.test(t) && !(t === "0")) return null;
  return Number(t.replace(/[^\d.]/g, ""));
}

/** "-$2,000", "$-2,000" and "($2,000)". */
const minus = (s: string) => money(s) !== null && (/^[-−–]/.test(s.trim()) || /^\$\s*[-−]/.test(s.trim()) || /^\(.*\)$/.test(s.trim()));

/** Puts bits into rows, and joins bits that touch into cells. */
export function rows(bits: Bit[]): Cell[][] {
  const out: Cell[][] = [], all = bits.filter((b) => b.text.trim()).sort((a, b) => a.page - b.page || a.y - b.y || a.x - b.x);
  const lines: Bit[][] = [];
  for (const b of all) {
    const mid = b.y + b.h / 2, l = lines.findLast((r) => r[0].page === b.page && Math.abs(r[0].y + r[0].h / 2 - mid) < Math.max(2, Math.min(r[0].h, b.h) * 0.5));
    if (l) l.push(b); else lines.push([b]);
  }
  for (const l of lines) {
    const cells: Cell[] = [];
    for (const b of l.sort((a, c) => a.x - c.x)) {
      // Text, a wide run of spaces, then more text is two cells.
      const each = b.w / Math.max(1, b.text.length);
      let from = 0;
      for (const piece of b.text.split(/(\s{3,})/)) {
        const x = b.x + from * each; from += piece.length;
        if (!piece.trim()) continue;
        const r = x + piece.length * each, last = cells.at(-1), gap = last ? x - last.r : Infinity, text = piece.trim();
        const dollar = last && /^[-−]?\s*\$$/.test(last.text) && /^[\d,.(−-]/.test(text);
        const bothMoney = last && money(last.text) !== null && money(text) !== null;
        if (last && (dollar || (gap < b.h * 0.75 && !bothMoney && !(money(last.text) !== null && !/^[.,\d]/.test(text)) && !(money(text) !== null && gap > b.h * 0.3 && /[$]/.test(text))))) {
          last.text = last.text + (gap > b.h * 0.12 && !dollar ? " " : "") + text; last.r = r;
        } else cells.push({ text, x, r, y: b.y, h: b.h, page: b.page, money: null, seen: [] });
      }
    }
    // "Housing 11,283" in one cell: take the number off the end.
    const split = cells.flatMap((c) => {
      // "$1,200 Books": the amount can stand first.
      const f = /^(\$\s?[\d,]+(?:\.\d\d)?)\s+([A-Z][^.!?]{2,70})$/.exec(c.text);
      if (f && label(f[2]).kind !== "skip") { const at = c.x + (c.r - c.x) * (f[1].length / c.text.length); return [{ ...c, text: f[1], r: at }, { ...c, text: f[2], x: at }]; }
      const m = /^(.*[A-Za-z):*].*?)\s+([-−]?\$\s?[\d,]+(?:\.\d\d)?|[-−]?\d{1,3}(?:,\d{3})+(?:\.\d\d)?)$/.exec(c.text);
      if (!m) return [c];
      const at = c.x + (c.r - c.x) * (m[1].length / c.text.length);
      return [{ ...c, text: m[1], r: at }, { ...c, text: m[2], x: at }];
    });
    for (const c of split) { c.money = money(c.text); c.minus = minus(c.text); }
    out.push(split);
  }
  // A plain "1584" is money when it stands alone in line with a number that is surely money.
  const sure = out.flat().filter((c) => c.money !== null);
  // Three or more plain numbers in one column, each behind the name of a cost or an award, are money too. A person checks them.
  const bare = out.flatMap((row) => { const c = row.at(-1)!, n = row.findLast((x) => /[A-Za-z]{3}/.test(x.text)); return row.length > 1 && n && n !== c && /^\d{3,6}$/.test(c.text) && label(n.text).kind !== "skip" ? [c] : []; });
  for (const c of bare) if (bare.filter((o) => o.page === c.page && Math.abs(o.r - c.r) < 4).length > 2) { c.money = Number(c.text); c.plain = true; }
  for (const row of out) {
    let named = false;
    for (const c of row) {
      if (c.money === null && named && /^\d{1,5}$/.test(c.text) && sure.some((s) => s.page === c.page && Math.abs(s.r - c.r) < 4 && Math.abs(s.y - c.y) < 160)) c.money = Number(c.text);
      if (/[A-Za-z]{2}/.test(c.text)) named = true;
    }
    const words = row.map((c) => c.text).join(" "), number = (c: Cell) => c.money !== null || /^\d{3,6}$/.test(c.text), known = row.some((c) => /[A-Za-z]{3}/.test(c.text) && label(c.text).kind !== "skip");
    row.forEach((c, i) => {
      if (c.money !== null) c.seen = [{ v: c.money, words, used: false }];
      // A number of three to six digits alone in its place may be money too, unless it is a year or a code before a name.
      else if (/^\d{3,6}$/.test(c.text)) c.seen = (/^(19|20)\d\d$/.test(c.text) && !known) || (i === 0 && row.length > 2 && number(row.at(-1)!) && !number(row[1])) ? [] : [{ v: Number(c.text), words, used: false }];
      else c.seen = [...c.text.matchAll(/\$\s?\d[\d,]*(?:\.\d{1,3})?|\b\d{1,3}(?:,\d{3})+(?:\.\d\d)?\b/g)].map((m) => ({ v: Number(m[0].replace(/[$,\s]/g, "")), words: c.text, used: false }));
    });
  }
  return out;
}

/** A heading that names one kind of line. "Honors Award" can also be half of a name. */
const names = (text: string) => { const is = heading(text); return is !== null && is !== "aid"; };
/** The name of the college or of the letter itself, above the first amount, is no heading: "Pell Marsh College", "Aid offer, 2027-28". "University aid" is one. */
const title = (t: string) => /\b(offer|letter|notice|notification|summary|plan)\b/i.test(t) || (/\b(college|university|institute|school|academy)\b/i.test(t) && !/\b(aid|assistance|awards?|grants?|scholarships?|loans?|costs?|funding|benefits)\b/i.test(t));
/** Joins a name that runs over several lines, using the space between lines: a wrapped name is set tighter than the rows of its table. */
function unwrap(all: Cell[][]): Cell[][] {
  const mid = (c: Cell) => c.y + c.h / 2, isText = (r?: Cell[]) => !!r && r.length === 1 && r[0].money === null && /[A-Za-z]/.test(r[0].text) && r[0].text.length < 60 && !/[$]|[.:]$/.test(r[0].text);
  const priced = all.filter((r) => r.some((c) => c.money !== null)), steps = priced.slice(1).map((r, i) => (r[0].page === priced[i][0].page ? mid(r[0]) - mid(priced[i][0]) : 0)).filter((s) => s > 0).sort((a, b) => a - b), step = steps[Math.floor(steps.length / 2)] ?? 0;
  const gone = new Set<Cell[]>();
  all.forEach((row, i) => {
    const amount = row.find((c) => c.money !== null);
    if (!amount) return;
    const orphan = row[0].money !== null, name = orphan ? null : row[0], left = name?.x ?? null, near = (r: Cell[] | undefined, from: Cell, most: number, x: number | null) => isText(r) && !gone.has(r!) && r![0].page === from.page && Math.abs(mid(r![0]) - mid(from)) <= from.h * most && (x === null ? r![0].r <= amount.x + 2 : Math.abs(r![0].x - x) < 4);
    const up: Cell[] = [], down: Cell[] = [];
    if (orphan) {
      // An amount set halfway between the two lines of its name.
      if (!near(all[i - 1], amount, 1.05, null) || !near(all[i + 1], amount, 1.05, all[i - 1][0].x)) return;
      up.push(all[i - 1][0]); down.push(all[i + 1][0]);
    } else if (step < row[0].h * 1.6) return;
    const x = left ?? up[0].x, tight = Math.min(1.45, (step / row[0].h) * 0.8);
    for (let j = i - 1 - up.length, from = up[0] ?? name!; up.length < 3 && near(all[j], from, tight, x) && !names(all[j][0].text); j--) { up.unshift(all[j][0]); from = all[j][0]; }
    for (let j = i + 1 + down.length, from = down.at(-1) ?? name!; down.length < 3 && near(all[j], from, tight, x) && !(names(all[j][0].text) && near(all[j + 1], all[j][0], 9, x)); j++) { down.push(all[j][0]); from = all[j][0]; }
    if (!up.length && !down.length) return;
    const parts = [...up, ...(name ? [name] : []), ...down];
    for (const r of [...all.slice(Math.max(0, i - 4), i), ...all.slice(i + 1, i + 5)]) if (parts.includes(r[0]) && r !== row) gone.add(r);
    const whole: Cell = { ...parts[0], text: parts.map((p) => p.text).join(" "), r: Math.max(...parts.map((p) => p.r)), seen: parts.flatMap((p) => p.seen), y: parts[0].y, h: parts.at(-1)!.y + parts.at(-1)!.h - parts[0].y };
    if (orphan) row.unshift(whole); else row[0] = whole;
  });
  return all.filter((r) => !gone.has(r));
}

/** Amounts written inside sentences. A person has to check every one of them. */
function sentences(all: Cell[][], seen: Line[], id: number): Line[] {
  const out: Line[] = [], paras: Cell[] = [];
  for (const row of all) {
    // A long sentence may come in several pieces.
    const long = row.length > 1 && row[0].text.length > 50 && row.every((x) => x.money === null || x !== row[0]) && !row.slice(1).some((x) => x.seen.some((y) => y.used));
    const [c, ...rest] = long ? [{ ...row[0], text: row.map((x) => x.text).join(" "), r: row.at(-1)!.r, seen: row.flatMap((x) => x.seen) }] : row;
    if (!c || rest.length || c.money !== null) continue;
    const last = paras.at(-1);
    if (last && last.page === c.page && Math.abs(last.x - c.x) < 4 && c.y - (last.y + last.h) < c.h * 0.8 && !/[.!?:]$/.test(last.text)) { last.text += ` ${c.text}`; last.h = c.y + c.h - last.y; last.r = Math.max(last.r, c.r); last.seen = [...last.seen, ...c.seen]; } else paras.push(Object.assign({}, c));
  }
  const YEARS = /\b(over|for|across|in) (all )?(two|three|four|five|2|3|4|5) years\b/i;
  for (const p of paras) for (const s of p.text.split(/(?<=[.!?])\s+(?=[A-Z])/)) {
    const m = [...s.matchAll(/\$\s?(\d[\d,]*(?:\.\d\d)?)/g)], many = m.length > 1;
    const each = /\b(per|each|a|every) (semester|term)\b/i.test(s) ? 2 : /\b(per|each|a|every) quarter\b/i.test(s) ? 3 : 1;
    m.forEach((a, i) => {
      // With several amounts in one sentence, each takes the words before it.
      const from = i ? m[i - 1].index + m[i - 1][0].length : 0, before = s.slice(from, a.index), after = s.slice(a.index, m[i + 1]?.index ?? s.length), v = Number(a[1].replace(/,/g, ""));
      const plain = (t: string) => t.replace(YEARS, " ").replace(/[()]/g, " ");
      let words = many ? before : s, l = label(plain(words));
      if (many && l.kind === "skip") { words = before + after; l = label(plain(words)); }
      // "$40,000 over four years ($10,000 each year)": the second is the year's amount, and the first is no line at all.
      const whole = after.search(YEARS), yearly = after.search(/\b(each|per|a|every) year\b/i);
      if (many && l.kind === "skip" && yearly > -1) { words = s; l = label(plain(s)); }
      if (((whole > -1 && whole < 24) || (!many && YEARS.test(s))) && (yearly < 0 || yearly > whole)) l = { kind: "skip", sure: false };
      const spot = p.seen.find((x) => x.v === v && !x.used);
      if (spot) spot.words = s;
      if (l.kind === "skip" || !spot) return;
      spot.used = true;
      // The same money is already in a table.
      if (seen.some((x) => x.year === v * each && x.kind === l.kind)) return;
      // "Up to" and "if" are not a promise.
      if (l.kind === "grant" && doubtOf(plain(words))) l.kind = "ask";
      // "Your grant has been reduced by $2,000."
      const off = ["grant", "ask", "loan", "parent", "work"].includes(l.kind) && /\b(reduced|lowered|decreased|cut|reduction|less)\b/i.test(words);
      if (off) l = { kind: "ask", sure: false, why: "This sentence takes money off. Check what it is taken from." };
      const name = words.trim().replace(/^(and|,|for|the)\s+/i, "").replace(/\s+(is|are|of|was)$/i, "");
      out.push({ ...l, sure: false, id: id++, name: name.length > 90 ? `${name.slice(0, 87)}...` : name, year: v * each * (off ? -1 : 1), parts: [v], how: each > 1 ? "sum" : "one", page: p.page, box: [p.x, p.y, p.r, p.y + p.h], why: l.why ?? "This amount is inside a sentence." });
    });
  }
  return out;
}

const TERM = /\b(fall|spring|winter|summer|autumn|semester|quarter|term)\b/i, WHOLE = /\b(total|annual|year|yearly|full.year|amount)\b/i;
type Head = { x: number; r: number; is: "term" | "total" | "other"; name: string; doubt: Doubt | null }[];
type Found = Line & { term: string; neg?: boolean };
const close = (a: number, b: number) => Math.abs(a - b) <= Math.max(3, b * 0.002);
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0);

/** The amount for the year out of the numbers on one line. */
export function yearly(parts: { v: number; is: "term" | "total" | "other" | null }[]): { year: number; how: Line["how"]; sure: boolean; choose?: boolean } {
  const v = parts.map((p) => p.v), n = v.length;
  if (n === 1) return { year: v[0], how: "one", sure: !(parts[0].is === "term") };
  const last = v[n - 1], rest = sum(v.slice(0, -1));
  // Under headings that aren't terms, a person says which column counts. Two of the same amount are the same either way.
  if (parts.some((p) => p.is === "other")) return v.every((x) => x === v[0]) ? { year: v[0], how: "one", sure: false, choose: true } : { year: 0, how: "one", sure: false, choose: true };
  if (n > 2 && close(last, rest)) return { year: last, how: "total", sure: true };
  if (n > 2 && close(v[0], sum(v.slice(1)))) return { year: v[0], how: "total", sure: true };
  const whole = parts.find((p) => p.is === "total");
  if (whole) return { year: whole.v, how: "total", sure: n === 2 && parts.some((p) => p.is === "term") ? close(whole.v, sum(parts.filter((p) => p.is === "term").map((p) => p.v))) : false };
  // Two numbers: one term and the year, or two terms.
  const terms = parts.filter((p) => p.is === "term").length;
  if (n === 2 && last === v[0] && terms < 2) return { year: last, how: "total", sure: false };
  // Amounts are added only when every heading is a term.
  return terms === n ? { year: sum(v), how: "sum", sure: true } : { year: 0, how: "one", sure: false, choose: true };
}

const SUMMARY = /^(your |all |estimated |annual |total )*(gift aid|grants?|scholarships?|loans?|student loans?|federal loans?|awards?|financial aid|aid|costs?|expenses)((,| and| &| or|\/)+ ?(grants?|scholarships?|waivers?|awards?|gift aid|loans?))*( amount| offered)?$/i;
/** Takes care of money that is on the letter twice: a sum beside its parts, a line repeated, and one line for each term. */
export function settle(lines: Found[]): Line[] {
  const out: Found[] = [];
  for (const l of lines) {
    const same = l.kind === "total" || l.kind === "coa" ? undefined : out.find((o) => o.name.toLowerCase() === l.name.toLowerCase() && o.kind === l.kind && (o.year === l.year || (o.term && l.term && o.term !== l.term)));
    if (!same) { out.push({ ...l }); continue; }
    same.sure = false;
    if (same.term && l.term && !same.term.includes(l.term)) { same.year += l.year; same.parts = [...same.parts, ...l.parts]; same.how = "sum"; same.term += ` ${l.term}`; same.why = "Listed once for each term. We added them."; }
    // Once as given and once with a minus: taken back, or taken off the costs.
    else if (!!same.neg !== !!l.neg) Object.assign(same, { kind: "ask", loan: undefined, neg: false, why: "This line is on the letter twice, once with a minus. It may have been taken back. Choose what it is only if it is still offered." });
    else same.why = "This line is on the letter more than once. We counted it once.";
  }
  // A letter can take its grants off the costs, so a minus alone says little. Beside others of its kind without one, it takes money off.
  const kin: Kind[][] = [["grant", "ask"], ["loan", "parent"], ["work"], COSTS];
  for (const l of out) {
    if (l.minus) { l.year = -Math.abs(l.year); continue; }
    const like = l.neg && kin.find((k) => k.includes(l.kind));
    if (like && out.some((o) => o !== l && !o.neg && !o.minus && o.year > 0 && like.includes(o.kind) && !neither(o.name.toLowerCase()) && !SUMMARY.test(o.name))) Object.assign(l, { year: -l.year, sure: false, why: "This has a minus and the lines like it don't, so we take it off. Check it on the letter." });
  }
  for (const l of out) {
    if (!["grant", "loan", "ask"].includes(l.kind) || !SUMMARY.test(l.name)) continue;
    const others = out.filter((o) => o !== l && !SUMMARY.test(o.name) && (l.kind === "ask" ? ["grant", "loan", "parent", "work", "ask"].includes(o.kind) : l.kind === "loan" ? o.kind === "loan" || o.kind === "parent" : o.kind === l.kind));
    if (!others.length) { l.sure = false; l.why = "One amount for the whole group. Check what is in it."; }
    else if (close(l.year, sum(others.map((o) => o.year)))) { l.kind = "total"; delete l.loan; l.sure = true; }
    else { l.kind = "ask"; delete l.loan; l.sure = false; l.why = "This looks like a sum, but it doesn't match the lines we found."; }
  }
  return out.map(({ term: _, neg: __, ...l }) => l);
}

/** Marks a line for what the letter says about it somewhere else. Aid waits for an answer, a cost for a look. */
function doubtful(l: Label, d: Doubt) {
  const aid = ["grant", "loan", "parent", "work"].includes(l.kind);
  if (!aid && l.kind !== "ask" && !COSTS.includes(l.kind)) return;
  if (l.kind === "grant" || (aid && d === "gone")) { l.kind = "ask"; delete l.loan; }
  Object.assign(l, { sure: false, doubt: d, why: WHY[d] });
}
const manyYears = (c: Cell) => doubtAbove(c.text) === "years";
const MARK = /(\*+|[†‡§]|[¹²³⁴-⁹]|(?<=[a-z)]\s?)\d|\(\d\))$/i, same = (m: string) => m.replace(/[()]/g, "").replace(/[¹²³⁴-⁹]/g, (c) => String("⁰¹²³⁴⁵⁶⁷⁸⁹".indexOf(c)));
/** What stands behind "*" or "1" at the foot of the letter. */
function footnotes(all: Cell[][]) {
  const out = new Map<string, string>();
  for (const row of all) {
    if (row.some((c) => c.money !== null) || !/^(\*|[†‡§¹²³⁴-⁹]|\(?\d\)?[.)\s]\s*[A-Z])/.test(row[0].text + (row.length > 1 ? " A" : ""))) continue;
    const text = row.map((c) => c.text).join(" "), at = [...text.matchAll(/(?:^|(?<=[.;]\s))(\*+|[†‡§¹²³⁴-⁹]|\(?\d\)?\.?)(?=\s*[A-Za-z])/g)];
    at.forEach((m, i) => { const k = same(m[1].replace(".", "")); out.set(k, `${out.get(k) ?? ""} ${text.slice(m.index + m[0].length, at[i + 1]?.index ?? text.length)}`.trim()); });
  }
  return out;
}
/** Undefined when the name has no mark, and null when nothing on the letter explains the mark. */
function footnote(name: string, notes: Map<string, string>): string | null | undefined {
  const m = MARK.exec(name.trim());
  return m ? notes.get(same(m[1])) ?? (/\d/.test(m[1]) ? undefined : null) : undefined;
}

/** Reads every money line, and lists every amount it could not place, so that nothing goes missing without a word. */
export function read(bits: Bit[]): { lines: Line[]; loose: Loose[] } {
  const cells = rows(bits), spots = cells.flat(2).flatMap((c) => c.seen), all = unwrap(cells), out: Found[] = [], notes = footnotes(all);
  // An amount alone on its line belongs to the words just under it, or just over it.
  const words = (r?: Cell[]) => (r?.length === 1 && r[0].money === null && /[A-Za-z]{3}/.test(r[0].text) && r[0].text.length < 60 ? r[0] : null);
  all.forEach((row, i) => {
    if (row.length !== 1 || row[0].money === null) return;
    const a = row[0], fits = (c: Cell | null) => c && c.page === a.page && Math.abs(c.y - a.y) < 3 * a.h && Math.min(c.r, a.r) > Math.max(c.x, a.x) - 4 && label(c.text).kind !== "skip";
    const by = [words(all[i + 1]), words(all[i - 1])].find(fits);
    if (by) { row.unshift({ ...by }); all[all.findIndex((r) => r[0] === by)] = []; }
  });
  // A row of amounts under, or over, a row of names.
  all.forEach((row, i) => {
    if (row.length < 2 || row.some((c) => c.money === null)) return;
    const fits = (r?: Cell[]) => r?.length === row.length && r[0].page === row[0].page && Math.abs(r[0].y - row[0].y) < 4 * row[0].h && r.every((c, k) => c.money === null && Math.min(c.r, row[k].r) > Math.max(c.x, row[k].x) - 4 && label(c.text).kind !== "skip");
    const by = [all[i - 1], all[i + 1]].find(fits);
    if (by) { all[i] = row.flatMap((c, k) => [by[k], c]); all[all.indexOf(by)] = []; }
  });
  const text = all.flat().map((c) => c.text).join(" "), each = /\b(per|each|one|a single) (semester|term)\b/i.test(text) ? 2 : /\b(per|each|one) quarter\b/i.test(text) ? 3 : 1;
  let section = "", page = 0, head: Head = [], under: { x: number; is: Under; alone: boolean; used: boolean; doubt?: Doubt | null }[] = [], id = 0;
  // Where an aid part ends without a heading we know, a cost is still doubtful. A cost part just ends.
  const end = (u: (typeof under)[number]) => (u.is === "cost" || u.is === null ? [] : [{ ...u, is: "after" as Under, doubt: null }]);
  for (const row of all) {
    if (!row.length) continue;
    if (row[0].page !== page) { page = row[0].page; head = []; under = under.flatMap((u) => end(u).map((e) => ({ ...e, doubt: u.doubt }))); }
    const amounts = row.filter((c) => c.money !== null);
    if (!amounts.length) {
      // "Pending final transcript", set just under the line it is about.
      const over = out.at(-1), d = row.length === 1 && over && over.page === row[0].page && over.kind !== "total" && row[0].text.length < 70 && !/^(you|we|your|please|our|the|this|these|all)\b/i.test(row[0].text) && Math.abs(row[0].x - over.box[0]) < 40 && row[0].y - over.box[3] < row[0].h * 0.9 && !heading(row[0].text) ? doubtOf(row[0].text) : null;
      if (d && over) { doubtful(over, d); continue; }
      if (row.length === 1 && row[0].text.length < 40) { const t = /\b(fall|autumn|winter|spring|summer)\b/i.exec(row[0].text); if (t) section = t[1].toLowerCase(); }
      const heads = row.flatMap((c): Head => c.text.length > 40 ? [] : [{ x: c.x, r: c.r, name: c.text, doubt: doubtAbove(c.text), is: manyYears(c) ? "other" : TERM.test(c.text) && c.text.length < 26 ? "term" : WHOLE.test(c.text) && c.text.length < 18 ? "total" : "other" }]), h = heads.filter((x) => x.is !== "other");
      // A new table starts, so headings that already had lines no longer count.
      if (h.length > 1) under = under.flatMap((u) => (u.used ? end(u) : [u]));
      if (h.length > 1 || (h.length === 1 && head.length === 0) || row.length > 1) head = heads;
      // A new heading we don't know ends the one before it.
      if (row.length === 1 && row[0].text.length < 50 && !heading(row[0].text) && !/[.!?]$/.test(row[0].text)) under = under.flatMap((u) => (Math.abs(u.x - row[0].x) > 60 ? [u] : end(u)));
      for (const c of row) {
        const is = c.text.length < 70 && (out.length || !title(c.text)) ? heading(c.text) : null, doubt = c.text.length < 70 && is !== "cost" ? doubtAbove(c.text) : null;
        // "Pending" can be a whole heading.
        if (is || (doubt && row.length === 1 && c.text.length < 40 && !/[.!?]$|^(please|you|we|if|to)\b/i.test(c.text))) under = [...under.filter((u) => Math.abs(u.x - c.x) > 60), { x: c.x, is: is ?? "aid", alone: row.length === 1, used: false, doubt }];
      }
      continue;
    }
    // Columns side by side: each name takes the numbers that follow it.
    let name: (Cell & { joined?: boolean }) | null = null, nums: Cell[] = [], remark = "";
    const above = (c: Cell) => head.find((h) => c.x < h.r + 14 && c.r > h.x - 14);
    const done = () => {
      if (name && nums.length && /[A-Za-z]{2}/.test(name.text) && name.text.length < 90) {
        // Amounts are compared with their signs only when the signs differ: "$7,000, -$1,000, $6,000".
        const neg = nums.every((c) => c.minus), signed = (c: Cell) => (c.minus && !neg ? -c.money! : c.money!), one = nums.filter((c) => above(c)?.doubt !== "years");
        const calc = one.length ? one : nums, parts = nums.map((c) => ({ v: signed(c), is: above(c)?.is ?? null })), found = yearly(calc.map((c) => ({ v: signed(c), is: above(c)?.is ?? null }))), y = calc.length < nums.length ? { ...found, sure: false } : found;
        // The letter says its amounts are for one term, and this one has nothing to say otherwise.
        const times = each > 1 && parts.length === 1 && parts[0].is !== "total" && !/year|annual/i.test(name.text) ? each : 1;
        // A heading in the middle of the page counts for the lines below it too.
        const by = under.filter((u) => Math.abs(u.x - name!.x) < 130).at(-1) ?? under.filter((u) => u.alone).at(-1), over = by?.is ?? null, l = label(remark ? `${name.text}, ${remark}` : name.text, over);
        const note = l.kind === "total" ? undefined : footnote(name.text, notes), said = by?.doubt ?? (calc.length === 1 ? above(calc[0])?.doubt : null) ?? (note ? doubtOf(note) : null);
        // "Grant correction" can go either way. With a minus it can't.
        if (neg && l.kind === "ask" && l.doubt === "words") l.kind = "grant";
        if (said) doubtful(l, said);
        else if (l.kind === "grant" && l.sure && note === null) Object.assign(l, { sure: false, doubt: "words", why: "The letter has a mark beside this name. Find what it says." });
        if (/[.!?]\s+[A-Z]|\b(you|your|we)\b.*\b(is|are|may|can|will)\b/.test(name.text)) l.sure = false;
        if (name.joined) l.sure = false;
        const doubt = l.kind === "ask" && neither(name.text.toLowerCase()) ? "This may be a way to pay, or money that comes back, and not a cost or aid." : COSTS.includes(l.kind) && !l.sure && over && over !== "cost" ? "This looks like a cost, but it stands with the aid." : over === "cost" && !l.sure && !COSTS.includes(l.kind) ? "This looks like aid, but it stands with the costs." : null, known = l.why;
        if (by) by.used = true;
        if (l.kind === "total") under = under.flatMap((u) => (Math.abs(u.x - name!.x) >= 130 ? [u] : end(u)));
        if (l.kind === "skip" && !l.sure) { name = null; nums = []; remark = ""; return; }
        for (const c of nums) for (const x of c.seen) x.used = true;
        if (l.kind === "skip") { name = null; nums = []; remark = ""; return; }
        // "$0, declined" has nothing to ask about.
        if (l.doubt && nums.every((c) => c.money === 0)) { l.kind = "skip"; l.sure = true; }
        // With no heading at all, a cost word below a line of aid is doubtful too.
        if (!by && ["grant", "loan", "parent", "work"].includes(l.kind)) under.push({ x: name.x, is: "after", alone: false, used: true });
        out.push({ ...l, term: parts.length === 1 ? section : "", sure: l.sure && y.sure && times === 1 && !nums.some((c) => c.plain), id: id++, name: `${name.text.replace(/[\s:*.]+$/, "")}${remark ? `, ${remark}` : ""}`.replace(/\s+/g, " "), neg, year: Math.round(y.year * times * 100) / 100, parts: nums.map((c) => c.money!), how: y.how, page: name.page, box: [name.x, Math.min(name.y, nums[0].y), nums.at(-1)!.r, Math.max(name.y + name.h, nums[0].y + nums[0].h)], ...(y.choose ? { columns: nums.map((c, i) => ({ name: above(c)?.name ?? `Amount ${i + 1}`, v: signed(c) })), why: known ?? "Which of these is this student's?" } : known ? { why: known } : l.sure && (!y.sure || times > 1) ? { why: "Check the amount for the whole year." } : doubt ? { why: doubt } : {}) });
      }
      name = null; nums = []; remark = "";
    };
    // The amount can stand before its words.
    const text = row.filter((c) => c.money === null && /[A-Za-z]/.test(c.text));
    if (row[0].money !== null && text.length === amounts.length && row.every((c, i) => (c.money !== null) === (i % 2 === 0))) for (let i = 0; i < row.length; i += 2) [row[i], row[i + 1]] = [row[i + 1], row[i]];
    const end_ = row.findLastIndex((c) => c.money !== null);
    for (const [i, c] of row.entries()) {
      if (/^(charges?|credits?|debits?)$/i.test(c.text)) continue;
      // "$6,000 Declined": what stands behind the last amount can be about the line.
      if (i > end_ && nums.length && c.x - row[end_].r < 200 && c.text.length < 60 && doubtOf(c.text)) { remark = `${remark} ${c.text}`.trim(); continue; }
      if (c.money !== null) { if (name) nums.push(c); }
      else if (/[A-Za-z]/.test(c.text) && !(nums.length && c.text.length < 8 && !/[a-z]{3}/.test(c.text))) { if (nums.length || !name) { done(); name = c; } else name = { ...(name as Cell & { joined?: boolean }), text: `${name.text} ${c.text}`, r: c.r, joined: name.joined || label(c.text).kind !== "skip" }; }
    }
    done();
  }
  const lines = settle(out);
  const whole = [...lines, ...sentences(all, lines, id)];
  return { lines: whole, loose: spots.filter((x) => !x.used && x.v > 0).map((x, i) => ({ id: i, words: x.words.length > 140 ? `${x.words.slice(0, 137)}...` : x.words, amount: x.v })) };
}
