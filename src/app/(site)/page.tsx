import type { Metadata } from "next";
import Link from "next/link";
import { Demo } from "@/client/demo";
import { FamilyPage } from "@/client/family";
import { type Item, price } from "@/engine/price";
import { usd } from "@/engine/words";
import { letters } from "@/product/seed";

export const metadata: Metadata = { alternates: { canonical: "/" } };
const student = { year: 1, independent: false } as const;
const items = (name: string): Item[] => letters[name].map(([n, kind, year, loan]) => ({ name: n, kind, year, loan }));
const april: [string, string][] = [["Letters to check", "The college calls it an award. You say if it is a grant."], ["Money or costs still missing", "The aid doesn't cover the year, or the letter doesn't say enough."], ["Ready to compare", "The year is covered at one college or more."], ["Has chosen", "And how much is still to find for that college."], ["Waiting for letters", "Nobody is forgotten because they didn't ask."]];

export default function Home() {
  const pair = ["Fenwick University", "Tilden Valley College"].map((college) => { const p = price(items(college), student); return { college, p, aid: p.grants + p.loans + p.parent + p.work }; }), most = Math.max(...pair.map((x) => x.p.cost)), [a, b] = pair;
  return (
    <main>
      <Demo />

      <section className="two" aria-labelledby="two">
        <h2 id="two">The bigger aid offer can cost you more</h2>
        <p>{a.college} offers {usd(a.aid)} of &ldquo;aid&rdquo;. {b.college} offers {usd(b.aid)}. Take out what must be paid back or worked for, and {a.college} costs at least {usd(a.p.price! - b.p.price!)} more a year. Both letters are made up. The sums are the ones the product does.</p>
        {pair.map(({ college, p }) => { const h = (n: number) => `${(24 * n) / most}rem`, loans = p.loans + p.parent; return (
          <div className="tower" key={college}>
            <div className="tower-in" aria-hidden="true"><i className="pen left" style={{ height: h(p.cost - p.grants - loans - p.work) }} />{p.work > 0 && <i className="pen job" style={{ height: h(p.work) }} />}<i className="pen repay" style={{ height: h(loans) }} /><i className="pen free" style={{ height: h(p.grants) }} /></div>
            <div><h3>{college}</h3><dl><dt>{p.missing.length ? "Price, without books, travel and personal costs" : "Price for the year"}</dt><dd>{usd(p.price!)}</dd>{p.work > 0 && <><dt><span className="pen job">Pay from a job</span></dt><dd>{usd(p.work)}</dd></>}<dt><span className="pen repay">Loans in the &ldquo;aid&rdquo;</span></dt><dd>{usd(loans)}</dd><dt><span className="pen free">Free money</span></dt><dd>{usd(p.grants)}</dd></dl></div>
          </div>
        ); })}
      </section>

      <section className="april" aria-labelledby="april">
        <h2 id="april">It is April and you have 140 seniors</h2>
        <p>Family tools compare one student&apos;s letters. Your list puts every student in one of five places, so you know who to call today.</p>
        <ol>{april.map(([t, d]) => <li key={t}><b>{t}</b><span>{d}</span></li>)}</ol>
      </section>

      <section className="kitchen" aria-labelledby="kitchen">
        <div className="kitchen-page" tabIndex={0} role="region" aria-label="A family page in Spanish, made from made-up letters"><FamilyPage lang="es" level={3} name="Maribel" program="Programa de ejemplo" adviser="su consejera" day="2027-04-08" student={student} offers={["Marlow Ridge State", "Tilden Valley College"].map((c) => ({ id: c, college: c, lines: items(c), price: price(items(c), student) }))} /></div>
        <div><h2 id="kitchen">A page for the kitchen table, in English or Spanish</h2><p>Parents get the price, what is free, what they would owe, and what the letter left out. Print it or save it as a PDF.</p><p>It never says which college to pick or how much to borrow. That is the family&apos;s choice.</p></div>
      </section>

      <section className="stays" aria-labelledby="stays">
        <h2 id="stays">The letter stays on your computer</h2>
        <p>PDFs and photos are read inside your browser. The file is never sent to us. We keep a first name, the college, and the lines you confirmed. No surname, no student number, no address.</p>
        <p>The reader makes mistakes, so it marks what it isn&apos;t sure of and lists what it couldn&apos;t place. No price appears until a person has dealt with each one. <Link href="/method">See how often it was wrong</Link></p>
      </section>

      <section className="end"><h2>Try it with ten students this week</h2><div><p>Free for 30 days, no card. Then $119 a month for a program, or $29 if you work alone.</p><p className="choices"><Link className="button" href="/sign-up">Create account</Link><Link href="/pricing">See the plans</Link></p></div></section>
    </main>
  );
}
