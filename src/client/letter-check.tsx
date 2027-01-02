"use client";
import { useEffect, useRef, useState } from "react";
import { COSTS, KINDS, type Kind, label, type Loan } from "../engine/kinds.ts";
import { type Living, price, type Student } from "../engine/price.ts";
import { type Column, read } from "../engine/read.ts";
import { say, usd } from "../engine/words.ts";
import { pen } from "./bar.tsx";
import { collegeIn, openLetter, type Sheet } from "./letter-file.ts";
import { send } from "./send";

type Box = [number, number, number, number];
type Row = { key: number; name: string; kind: Kind; loan?: Loan | null; amount: string; sure: boolean; why?: string; page?: number; box?: Box; loose?: boolean; added?: boolean; mine?: boolean; columns?: Column[] };
type Given = { name: string; kind: Kind; loan?: Loan | null; year: number; added?: boolean; open?: boolean; columns?: Column[] };
const groups: [string, Kind[]][] = [["Aid", ["grant", "loan", "parent", "work"]], ["Costs", COSTS], ["Other", ["coa", "total", "family", "skip"]]];
/** "-$2,000" and "($2,000)" take money off. */
const amountOf = (s: string) => Number(s.replace(/[$,\s]/g, "").replace(/[−–]/g, "-").replace(/^\((.+)\)$/, "-$1").replace(/^-+/, "-"));
const canBeLess = (k: Kind) => k === "ask" || ["grant", "loan", "parent", "work", ...COSTS].includes(k);
const start: [string, Kind, Loan?][] = [["Tuition and fees", "tuition"], ["Housing", "housing"], ["Food", "food"], ["Books and supplies", "books"], ["Transportation", "travel"], ["Personal costs", "personal"], ["Federal Pell Grant", "grant"], ["College grant or scholarship", "grant"], ["State grant", "grant"], ["Direct Subsidized Loan", "loan", "sub"], ["Direct Unsubsidized Loan", "loan", "unsub"], ["Work-study", "work"]];

/** The part of the page a line came from: its start and its end, so that the name and the amount both fit on a phone. */
function Strip({ sheet, box }: { sheet: Sheet; box: Box }) {
  const pad = 10, x = Math.max(0, box[0] - pad), y = Math.max(0, box[1] - pad), x2 = Math.min(sheet.w, box[2] + pad), h = Math.min(sheet.h, box[3] + pad) - y, k = 2.1 / Math.min(h, 60), rem = (n: number) => `${n * k}rem`;
  const img = (side: React.CSSProperties) => <span><img src={sheet.image} alt="" style={{ width: rem(sheet.w), height: rem(sheet.h), top: rem(-y), ...side }} /></span>;
  return <div className="strip" style={{ height: rem(h), maxWidth: rem(x2 - x) }}>{img({ left: rem(-x) })}{img({ right: rem(x2 - sheet.w) })}</div>;
}

export function LetterCheck({ student, living, saveTo, back, saved, samples }: {
  student: Student; living: Living;
  /** Where the lines go: a new letter for a student, or one that is already saved. */
  saveTo: { studentId: string } | { offerId: string }; back: string;
  saved?: { college: string; lines: Given[] };
  samples?: { name: string; file: string }[];
}) {
  const next = useRef(0), key = () => next.current++;
  const [rows, setRows] = useState<Row[] | null>(() => saved ? saved.lines.map((l) => ({ ...l, key: key(), amount: l.columns && !l.year ? "" : String(l.year), sure: !l.open && l.kind !== "ask", why: l.open ? label(l.name).why : undefined })) : null);
  const [college, setCollege] = useState(saved?.college ?? ""), [sheets, setSheets] = useState<Sheet[]>([]), [photo, setPhoto] = useState(false);
  const [busy, setBusy] = useState(""), [error, setError] = useState(""), [on, setOn] = useState<number | null>(null), [over, setOver] = useState(false);
  const pages = useRef<HTMLDivElement>(null), urls = useRef<string[]>([]), top = useRef<HTMLHeadingElement>(null);
  useEffect(() => () => { for (const u of urls.current) URL.revokeObjectURL(u); }, []);
  const [began, setBegan] = useState(false);
  useEffect(() => { if (began) top.current?.focus(); }, [began]);
  // Leaving with unsaved lines asks first.
  const dirty = useRef(false);
  useEffect(() => { const f = (e: BeforeUnloadEvent) => { if (dirty.current) e.preventDefault(); }; window.addEventListener("beforeunload", f); return () => window.removeEventListener("beforeunload", f); }, []);

  async function take(files: File[]) {
    if (!files.length) return;
    setError(""); setBusy("Opening the letter");
    try {
      const got = await openLetter(files, setBusy), { lines, loose } = read(got.bits);
      for (const u of urls.current) URL.revokeObjectURL(u);
      urls.current = got.sheets.map((s) => s.image);
      if (!lines.length && !loose.length) throw new Error("No amounts were found in this file. Try a sharper photo, taken straight from above, or type the letter in.");
      const known: Row[] = lines.map((l) => ({ key: key(), name: l.name.slice(0, 120), kind: l.kind, loan: l.loan, amount: l.columns && !l.year ? "" : String(l.year), sure: l.sure && !got.photo, columns: l.columns, why: l.why ?? (l.how === "sum" ? `Added up from ${l.parts.map(usd).join(" and ")}` : undefined), page: l.page, box: l.box }));
      setRows([...loose.map((l): Row => ({ key: key(), name: l.words.slice(0, 120), kind: "ask", amount: String(l.amount), sure: false, loose: true })), ...known]);
      setSheets(got.sheets); setPhoto(got.photo); setCollege((c) => c || collegeIn(got.bits)); dirty.current = true; setBegan(true);
    } catch (e) { setError((e as Error).message || "This file could not be read. Try a photo, or type the letter in."); }
    setBusy("");
  }
  async function sample(file: string) {
    setBusy("Opening the letter");
    try { const r = await fetch(file); if (!r.ok) throw new Error(); await take([new File([await r.blob()], file)]); } catch { setBusy(""); setError("The made-up letter could not be loaded. Please try again."); }
  }
  const change = (k: number, c: Partial<Row>) => { dirty.current = true; setRows((r) => r!.map((x) => (x.key === k ? { ...x, ...c } : x))); };
  const setKind = (r: Row, kind: Kind) => change(r.key, { kind, loan: kind === "loan" ? label(r.name).loan ?? "other" : kind === "parent" ? (/\bplus\b/i.test(r.name) ? "plus" : "other") : null });

  if (!rows) return (
    <section aria-labelledby="pick" className="pick">
      <h2 id="pick">Add the letter</h2>
      <label className="drop" data-over={over || undefined} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void take([...e.dataTransfer.files]); }}>
        <b>Choose a PDF, screenshot or photo</b>
        <span>Or drop it here. Choose several photos for several pages.</span>
        <input type="file" multiple accept="application/pdf,image/*" disabled={!!busy} onChange={(e) => { void take([...(e.target.files ?? [])]); e.target.value = ""; }} />
      </label>
      <p role="status">{busy}</p><p role="alert">{error}</p>
      <p className="quiet">The letter is read on this device and is never sent to us. We save only the lines you confirm.</p>
      <p className="choices"><button type="button" className="line" disabled={!!busy} onClick={() => { setRows(start.map(([name, kind, loan]) => ({ key: key(), name, kind, loan, amount: "", sure: true, added: true }))); setBegan(true); }}>Type it in instead</button>{samples?.map((s) => <button type="button" className="line" key={s.file} disabled={!!busy} onClick={() => sample(s.file)}>{s.name}</button>)}</p>
    </section>
  );

  const todo = (r: Row) => !r.sure && !r.mine;
  const filled = rows.filter((r) => r.amount.trim() !== "" || todo(r)), bad = filled.find((r) => !Number.isFinite(amountOf(r.amount)) || (amountOf(r.amount) < 0 && !canBeLess(r.kind)));
  const items: Given[] = filled.map((r) => ({ name: r.name.trim(), kind: r.kind, loan: r.kind === "loan" || r.kind === "parent" ? r.loan ?? "other" : null, year: Number.isFinite(amountOf(r.amount)) ? amountOf(r.amount) : 0, ...(r.added ? { added: true } : {}), ...(todo(r) ? { open: true, ...(r.columns ? { columns: r.columns } : {}) } : {}) }));
  const p = price(items, student, living), left = rows.filter(todo).length;
  const loose = rows.filter((r) => r.loose), look = rows.filter((r) => !r.loose && !r.sure), rest = rows.filter((r) => !r.loose && r.sure);

  async function save(checked: boolean) {
    setError("");
    if (!college.trim()) return setError("Type the college's name first.");
    if (bad) return setError(`"${bad.amount}" isn't an amount we can use. Use numbers only. A minus works only for a cost or for aid.`);
    if (items.some((i) => !i.name)) return setError("Every line needs a name.");
    if (checked && left) { document.querySelector<HTMLElement>("[data-todo] select")?.focus(); return setError(`${left} marked ${left === 1 ? "line is" : "lines are"} still to be confirmed. Press "That's right" beside each one after you have looked at it.`); }
    setBusy("Saving");
    try {
      if ("studentId" in saveTo) await send("/api/offers", { student_id: saveTo.studentId, college, lines: items, checked });
      else await send(`/api/offers/${saveTo.offerId}`, { college, lines: items, checked }, "PATCH");
      dirty.current = false; window.location.assign(back);
    } catch (e) { setError((e as Error).message); setBusy(""); }
  }
  const confirm = (r: Row) => {
    setError("");
    if (r.kind === "ask") return setError(`Choose what "${r.name}" is first.`);
    if (r.amount.trim() === "" || !Number.isFinite(amountOf(r.amount))) return setError(`Choose the amount for "${r.name}" first.`);
    change(r.key, { mine: true });
  };
  // The student's column is the same for the whole letter, so one pick fills every line. Each line is still confirmed on its own.
  const pick = (c: Column, r: Row) => { dirty.current = true; setRows((all) => all!.map((x) => { const same = x.key === r.key ? c : /^Amount \d/.test(c.name) || x.mine ? undefined : x.columns?.find((y) => y.name === c.name); return same ? { ...x, amount: String(same.v) } : x; })); };
  const row = (r: Row) => {
    const sheet = r.page && r.box ? sheets[r.page - 1] : undefined;
    return (
      <li key={r.key} className="row" data-on={on === r.key || undefined} data-todo={todo(r) || undefined} id={`row-${r.key}`} onFocus={() => setOn(r.key)} onMouseEnter={() => setOn(r.key)}>
        {sheet && !r.sure && <Strip sheet={sheet} box={r.box!} />}
        <input aria-label="Line" value={r.name} maxLength={120} className="name" onChange={(e) => change(r.key, { name: e.target.value })} />
        <input aria-label={`Amount for the year, ${r.name || "new line"}`} value={r.amount} inputMode="decimal" className="amount" placeholder="0" onChange={(e) => change(r.key, { amount: e.target.value })} />
        <select aria-label={`What it is, ${r.name || "new line"}`} value={r.kind} className={`pen ${pen(r.kind)}`} onChange={(e) => setKind(r, e.target.value as Kind)}>
          {r.kind === "ask" && <option value="ask">Choose what it is</option>}
          {groups.map(([g, ks]) => <optgroup key={g} label={g}>{ks.map((k) => <option key={k} value={k}>{KINDS[k]}</option>)}</optgroup>)}
        </select>
        <button type="button" className="plain" aria-label={`Remove ${r.name || "this line"}`} onClick={() => { dirty.current = true; setRows((x) => x!.filter((y) => y.key !== r.key)); }}>Remove</button>
        {!r.sure && (r.mine ? <p className="ok">Confirmed</p> : <button type="button" className="line right" aria-label={`That's right, ${r.name || "this line"}`} onClick={() => confirm(r)}>That&apos;s right</button>)}
        {r.why && <small>{r.why}</small>}
        {r.columns && !r.mine && <div className="columns" role="group" aria-label={`Which amount for ${r.name}`}>{r.columns.map((c, i) => <button type="button" key={i} className="line" aria-pressed={r.amount === String(c.v)} onClick={() => pick(c, r)}>{c.name}: {usd(c.v)}</button>)}{r.columns.every((c) => /^Amount \d/.test(c.name)) && <button type="button" className="line" onClick={() => change(r.key, { amount: String(r.columns!.reduce((s, c) => s + c.v, 0)) })}>Add them up</button>}</div>}
      </li>
    );
  };
  const show = (r: Row) => { setOn(r.key); const el = document.getElementById(`row-${r.key}`); el?.scrollIntoView({ block: "center" }); el?.querySelector<HTMLElement>("select")?.focus({ preventScroll: true }); };
  return (
    <div className="check" data-sheets={sheets.length > 0 || undefined}>
      {sheets.length > 0 && <div className="sheets" ref={pages} role="region" aria-label="The letter" tabIndex={0}>{sheets.map((s, i) => (
        <div className="sheet" key={s.image}><img src={s.image} alt={`Page ${i + 1} of the letter`} width={s.w} height={s.h} />
          {rows.filter((r) => r.page === i + 1 && r.box).map((r) => { const [x, y, x2, y2] = r.box!; return <button type="button" tabIndex={-1} aria-hidden="true" key={r.key} data-on={on === r.key || undefined} className={`mark pen ${pen(r.kind)}`} onClick={() => show(r)} style={{ left: `${(100 * (x - 6)) / s.w}%`, top: `${(100 * (y - 3)) / s.h}%`, width: `${(100 * (x2 - x + 12)) / s.w}%`, height: `${(100 * (y2 - y + 13)) / s.h}%` }} />; })}
        </div>
      ))}</div>}
      <div className="lines">
        <h2 tabIndex={-1} ref={top}>{sheets.length ? "Check each line against the letter" : "The lines of the letter"}</h2>
        {photo && <p>This letter has a photo or picture in it, so read every amount yourself. A smudge can turn a 3 into an 8.</p>}
        {saved && !sheets.length && <p>We never kept the letter itself, so have it beside you.</p>}
        <p data-part="field"><label htmlFor="college">College</label><input id="college" value={college} maxLength={100} onChange={(e) => { dirty.current = true; setCollege(e.target.value); }} /></p>
        {loose.length > 0 && <section aria-labelledby="loose" className="loose"><h3 id="loose">Amounts we didn&apos;t place ({loose.filter(todo).length} left)</h3><p>These are on the letter, but we don&apos;t know what they are. Choose for each one. If it isn&apos;t part of this year&apos;s offer, choose &quot;{KINDS.skip}&quot;. Then press &quot;That&apos;s right&quot;.</p><ul>{loose.map(row)}</ul></section>}
        {look.length > 0 && <section aria-labelledby="look"><h3 id="look">Look at these first ({look.filter(todo).length} left)</h3><p>We weren&apos;t sure of these. There is no price until you have confirmed each one.</p><ul>{look.map(row)}</ul></section>}
        {rest.length > 0 && <section aria-labelledby="rest"><h3 id="rest">{sheets.length ? `These looked clear (${rest.length})` : "All lines"}</h3><ul>{rest.map(row)}</ul></section>}
        <p><button type="button" className="line" onClick={() => { dirty.current = true; setRows([...rows, { key: key(), name: "", kind: "tuition", amount: "", sure: true, added: true }]); }}>Add a line</button></p>
        <div className="sum">
          <p role="status">{p.price !== null ? <><b>{p.whole ? "Price for the year" : "Price so far"}: {usd(p.price)}</b> {usd(p.cost)} of costs less {usd(p.grants)} of free money</> : <b>No price yet{left > 0 ? `. ${left} ${left === 1 ? "line" : "lines"} left to confirm` : ""}</b>}</p>
          <ul className="notes">{left === 0 && p.notes.map((n) => <li key={JSON.stringify(n)}>{say(n)}</li>)}</ul>
          <p role="alert">{error}</p>
          <p className="choices"><button type="button" disabled={!!busy} onClick={() => save(true)}>These lines match the letter</button><button type="button" className="line" disabled={!!busy} onClick={() => save(false)}>Save and finish later</button><a href={back}>Cancel</a></p>
        </div>
      </div>
    </div>
  );
}
