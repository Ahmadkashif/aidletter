import { COSTS, heading, label, neither, type Label, type Under } from "./kinds.ts";

/** A piece of text and where it is on the page. y grows downwards. */
export type Bit = { text: string; x: number; y: number; w: number; h: number; page: number };
export type Line = Label & { id: number; name: string; year: number; parts: number[]; how: "one" | "sum" | "total"; page: number; box: [number, number, number, number]; why?: string; columns?: Column[] };
type Cell = { text: string; x: number; r: number; y: number; h: number; page: number; money: number | null; plain?: boolean; seen: Seen[] };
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
    for (const c of split) c.money = money(c.text);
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
      if (l.kind === "grant" && /\b(if|up to|maximum|may|might|could|between|minimum)\b/i.test(words)) l.kind = "ask";
      const name = words.trim().replace(/^(and|,|for|the)\s+/i, "").replace(/\s+(is|are|of|was)$/i, "");
      out.push({ ...l, sure: false, id: id++, name: name.length > 90 ? `${name.slice(0, 87)}...` : name, year: v * each, parts: [v], how: each > 1 ? "sum" : "one", page: p.page, box: [p.x, p.y, p.r, p.y + p.h], why: "This amount is inside a sentence." });
    });
  }
  return out;
}

const TERM = /\b(fall|spring|winter|summer|autumn|semester|quarter|term)\b/i, WHOLE = /\b(total|annual|year|yearly|full.year|amount)\b/i;
type Head = { x: number; r: number; is: "term" | "total" | "other"; name: string }[];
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
export function settle(lines: (Line & { term: string })[]): Line[] {
  const out: (Line & { term: string })[] = [];
  for (const l of lines) {
    const same = l.kind === "total" || l.kind === "coa" ? undefined : out.find((o) => o.name.toLowerCase() === l.name.toLowerCase() && o.kind === l.kind && (o.year === l.year || (o.term && l.term && o.term !== l.term)));
    if (!same) { out.push({ ...l }); continue; }
    same.sure = false;
    if (same.term && l.term && !same.term.includes(l.term)) { same.year += l.year; same.parts = [...same.parts, ...l.parts]; same.how = "sum"; same.term += ` ${l.term}`; same.why = "Listed once for each term. We added them."; }
    else same.why = "This line is on the letter more than once. We counted it once.";
  }
  for (const l of out) {
    if (!["grant", "loan", "ask"].includes(l.kind) || !SUMMARY.test(l.name)) continue;
    const others = out.filter((o) => o !== l && !SUMMARY.test(o.name) && (l.kind === "ask" ? ["grant", "loan", "parent", "work", "ask"].includes(o.kind) : l.kind === "loan" ? o.kind === "loan" || o.kind === "parent" : o.kind === l.kind));
    if (!others.length) { l.sure = false; l.why = "One amount for the whole group. Check what is in it."; }
    else if (close(l.year, sum(others.map((o) => o.year)))) { l.kind = "total"; delete l.loan; l.sure = true; }
    else { l.kind = "ask"; delete l.loan; l.sure = false; l.why = "This looks like a sum, but it doesn't match the lines we found."; }
  }
  return out.map(({ term: _, ...l }) => l);
}

/** Reads every money line, and lists every amount it could not place, so that nothing goes missing without a word. */
export function read(bits: Bit[]): { lines: Line[]; loose: Loose[] } {
  const cells = rows(bits), spots = cells.flat(2).flatMap((c) => c.seen), all = unwrap(cells), out: (Line & { term: string })[] = [];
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
  let section = "", page = 0, head: Head = [], under: { x: number; is: Under; alone: boolean; used: boolean }[] = [], id = 0;
  // Where an aid part ends without a heading we know, a cost is still doubtful. A cost part just ends.
  const end = (u: (typeof under)[number]) => (u.is === "cost" || u.is === null ? [] : [{ ...u, is: "after" as Under }]);
  for (const row of all) {
    if (!row.length) continue;
    if (row[0].page !== page) { page = row[0].page; head = []; under = under.flatMap(end); }
    const amounts = row.filter((c) => c.money !== null);
    if (!amounts.length) {
      if (row.length === 1 && row[0].text.length < 40) { const t = /\b(fall|autumn|winter|spring|summer)\b/i.exec(row[0].text); if (t) section = t[1].toLowerCase(); }
      const heads = row.flatMap((c): Head => c.text.length > 40 ? [] : [{ x: c.x, r: c.r, name: c.text, is: TERM.test(c.text) && c.text.length < 26 ? "term" : WHOLE.test(c.text) && c.text.length < 18 ? "total" : "other" }]), h = heads.filter((x) => x.is !== "other");
      // A new table starts, so headings that already had lines no longer count.
      if (h.length > 1) under = under.flatMap((u) => (u.used ? end(u) : [u]));
      if (h.length > 1 || (h.length === 1 && head.length === 0) || row.length > 1) head = heads;
      // A new heading we don't know ends the one before it.
      if (row.length === 1 && row[0].text.length < 50 && !heading(row[0].text) && !/[.!?]$/.test(row[0].text)) under = under.flatMap((u) => (Math.abs(u.x - row[0].x) > 60 ? [u] : end(u)));
      for (const c of row) { const is = c.text.length < 70 && (out.length || !title(c.text)) ? heading(c.text) : null; if (is) under = [...under.filter((u) => Math.abs(u.x - c.x) > 60), { x: c.x, is, alone: row.length === 1, used: false }]; }
      continue;
    }
    // Columns side by side: each name takes the numbers that follow it.
    let name: (Cell & { joined?: boolean }) | null = null, nums: Cell[] = [];
    const above = (c: Cell) => head.find((h) => c.x < h.r + 14 && c.r > h.x - 14);
    const done = () => {
      if (name && nums.length && /[A-Za-z]{2}/.test(name.text) && name.text.length < 90) {
        const parts = nums.map((c) => ({ v: c.money!, is: above(c)?.is ?? null })), y = yearly(parts);
        // The letter says its amounts are for one term, and this one has nothing to say otherwise.
        const times = each > 1 && parts.length === 1 && parts[0].is !== "total" && !/year|annual/i.test(name.text) ? each : 1;
        // A heading in the middle of the page counts for the lines below it too.
        const by = under.filter((u) => Math.abs(u.x - name!.x) < 130).at(-1) ?? under.filter((u) => u.alone).at(-1), over = by?.is ?? null, l = label(name.text, over);
        if (/[.!?]\s+[A-Z]|\b(you|your|we)\b.*\b(is|are|may|can|will)\b/.test(name.text)) l.sure = false;
        if (name.joined) l.sure = false;
        const doubt = l.kind === "ask" && neither(name.text.toLowerCase()) ? "This may be a way to pay, or money that comes back, and not a cost or aid." : COSTS.includes(l.kind) && !l.sure && over && over !== "cost" ? "This looks like a cost, but it stands with the aid." : over === "cost" && !l.sure && !COSTS.includes(l.kind) ? "This looks like aid, but it stands with the costs." : null;
        if (by) by.used = true;
        if (l.kind === "total") under = under.flatMap((u) => (Math.abs(u.x - name!.x) >= 130 ? [u] : end(u)));
        if (l.kind === "skip" && !l.sure) { name = null; nums = []; return; }
        for (const c of nums) for (const x of c.seen) x.used = true;
        if (l.kind === "skip") { name = null; nums = []; return; }
        // With no heading at all, a cost word below a line of aid is doubtful too.
        if (!by && ["grant", "loan", "parent", "work"].includes(l.kind)) under.push({ x: name.x, is: "after", alone: false, used: true });
        out.push({ ...l, term: parts.length === 1 ? section : "", sure: l.sure && y.sure && times === 1 && !nums.some((c) => c.plain), id: id++, name: name.text.replace(/[\s:*.]+$/, "").replace(/\s+/g, " "), year: Math.round(y.year * times * 100) / 100, parts: parts.map((p) => p.v), how: y.how, page: name.page, box: [name.x, Math.min(name.y, nums[0].y), nums.at(-1)!.r, Math.max(name.y + name.h, nums[0].y + nums[0].h)], ...(y.choose ? { columns: nums.map((c, i) => ({ name: above(c)?.name ?? `Amount ${i + 1}`, v: c.money! })), why: "Which of these is this student's?" } : l.sure && (!y.sure || times > 1) ? { why: "Check the amount for the whole year." } : doubt ? { why: doubt } : {}) });
      }
      name = null; nums = [];
    };
    // The amount can stand before its words.
    const text = row.filter((c) => c.money === null && /[A-Za-z]/.test(c.text));
    if (row[0].money !== null && text.length === amounts.length && row.every((c, i) => (c.money !== null) === (i % 2 === 0))) for (let i = 0; i < row.length; i += 2) [row[i], row[i + 1]] = [row[i + 1], row[i]];
    for (const c of row) {
      if (/^(charges?|credits?|debits?)$/i.test(c.text)) continue;
      if (c.money !== null) { if (name) nums.push(c); }
      else if (/[A-Za-z]/.test(c.text) && !(nums.length && c.text.length < 8 && !/[a-z]{3}/.test(c.text))) { if (nums.length || !name) { done(); name = c; } else name = { ...(name as Cell & { joined?: boolean }), text: `${name.text} ${c.text}`, r: c.r, joined: name.joined || label(c.text).kind !== "skip" }; }
    }
    done();
  }
  const lines = settle(out);
  const whole = [...lines, ...sentences(all, lines, id)];
  return { lines: whole, loose: spots.filter((x) => !x.used && x.v > 0).map((x, i) => ({ id: i, words: x.words.length > 140 ? `${x.words.slice(0, 137)}...` : x.words, amount: x.v })) };
}
