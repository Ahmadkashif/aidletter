"use client";
import Link from "next/link";
import { useState } from "react";
import { label, type Kind } from "../engine/kinds.ts";
import { price } from "../engine/price.ts";
import { usd } from "../engine/words.ts";
import { pen } from "./bar.tsx";
import { TrySample } from "./try-sample.tsx";

const costs: [string, string][] = [["Tuition and fees", "38,400"], ["Housing and food", "14,900"], ["Books, travel, personal", "3,700"]];
const aid: [string, string][] = [["Marlow Ridge Award", "12,000"], ["Federal Pell Grant", "5,400"], ["Achievement Scholarship", "9,000"], ["Fed Dir Unsub Stafford", "5,500"], ["Student employment", "2,600"]];

/** A letter to write on. The same reader that checks real letters marks every line as you type. */
export function Demo() {
  const [lines, setLines] = useState(() => [...costs, ...aid].map(([name, amount]) => ({ name, amount }))), [said, setSaid] = useState<Record<string, Kind>>({});
  const read = lines.map((l, i) => { const found = label(l.name, i < costs.length ? "cost" : null), kind = found.kind === "ask" ? said[l.name] ?? "ask" : found.kind, year = Number(l.amount.replace(/[$,\s]/g, "").replace(/[−–]/g, "-")), ok = Number.isFinite(year) ? year : 0; return { ...l, kind: found.doubt ? said[l.name] ?? "ask" : kind, year: found.minus ? -Math.abs(ok) : ok, asked: found.kind === "ask" || !!found.doubt, doubt: found.doubt }; });
  const open = read.findIndex((l) => l.asked), p = price(read, { year: 1, independent: false }), total = read.slice(costs.length).reduce((s, l) => s + l.year, 0);
  const set = (i: number, c: Partial<{ name: string; amount: string }>) => setLines((x) => x.map((l, k) => (k === i ? { ...l, ...c } : l)));
  const row = (i: number) => { const l = read[i]; return <li key={i} className={`pen ${pen(l.kind)}`}><input aria-label={`Line ${i + 1} of the letter`} value={l.name} maxLength={60} onChange={(e) => set(i, { name: e.target.value })} /><input aria-label={`Amount of line ${i + 1}`} value={l.amount} maxLength={8} inputMode="numeric" onChange={(e) => set(i, { amount: e.target.value })} /></li>; };
  return (
    <section className="hero">
      <div className="hero-words">
        <h1>How much of this aid has to be paid back?</h1>
        <p>For advisers with a long list of seniors. aidletter reads each college&apos;s aid letter, marks what is free and what is a loan, and shows every student the real price.</p>
        <div className="choices"><TrySample /><Link href="/sign-up">Create account</Link></div>
        <div className="ask-box">
          {open >= 0 ? <><p><b>{read[open].name || "This line"}</b> {read[open].doubt === "words" ? "has words we don't know" : read[open].doubt ? "may not be money for this year" : "could be either. The letter doesn't say"}. Pick a pen:</p>
            <p className="choices">{([["grant", "It's free money"], ["loan", "It's a loan"]] as const).map(([k, t]) => <button key={k} type="button" className={`pen-pick pen ${pen(k)}`} aria-pressed={read[open].kind === k} onClick={() => setSaid({ ...said, [read[open].name]: k })}>{t}</button>)}{read[open].doubt && <button type="button" className="pen-pick" aria-pressed={read[open].kind === "skip"} onClick={() => setSaid({ ...said, [read[open].name]: "skip" })}>Don&apos;t count it</button>}</p></> : <p>Every line is clear. Change any of them to see what happens.</p>}
          <div role="status"><p className="tag">{p.price === null ? "No price until you know" : `${usd(p.price)} to pay or borrow`}</p>
            <p>{p.price === null ? `The letter says ${usd(total)} of aid. That isn't the same as ${usd(total)} off the bill.` : `${usd(p.cost)} of costs less ${usd(p.grants)} of free money. The letter calls ${usd(total)} "aid", and ${usd(p.loans + p.parent)} of that is loans.`}</p></div>
        </div>
      </div>
      <div className="sheet-letter" role="group" aria-label="A made-up letter. You can change every line">
        <p className="to">Marlow Ridge College</p><p>Dear student, congratulations! We are proud to offer you this aid for the coming year.</p>
        <h2>Estimated costs</h2><ul>{costs.map((_, i) => row(i))}</ul>
        <h2>Your financial aid</h2><ul>{aid.map((_, i) => row(i + costs.length))}</ul>
        <p><b>Total financial aid {usd(total)}</b></p>
        <p className="fine">A made-up letter. Click any line and type: try changing &ldquo;Scholarship&rdquo; to &ldquo;Loan&rdquo;.</p>
      </div>
    </section>
  );
}
