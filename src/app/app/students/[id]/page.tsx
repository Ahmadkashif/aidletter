import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Do } from "@/client/account-forms";
import { Bar, widest } from "@/client/bar";
import { Message, StudentForm } from "@/client/student-forms";
import { compare, fourYears } from "@/engine/price";
import { ask, costWords, say, usd } from "@/engine/words";
import { askOwner, canDelete } from "@/product/finished";
import { advisersOf, LETTER, offersOf, STUDENT, studentOf } from "@/product/students";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Student" };
export default async function Page({ params }: PageProps<"/app/students/[id]">) {
  const ws = await pageWorkspace(), { id } = await params;
  const s = (() => { try { return studentOf(ws, id); } catch { return notFound(); } })(), offers = offersOf(ws, s), done = offers.filter((o) => o.price), open = offers.filter((o) => !o.price);
  const { order, lowest, apart } = compare(done.map((o) => ({ id: o.id, college: o.college, price: o.price! }))), most = widest(order.map((o) => o.price)), who = { year: s.year, independent: !!s.independent };
  return (
    <>
      <p className="up"><Link href="/app">Students</Link></p>
      <div className="head"><h1>{s.name}</h1><p className="choices"><Link className="button" href={`/app/students/${s.id}/letter`}>Add a letter</Link>{done.length > 0 && <Link className="button line" href={`/app/students/${s.id}/family`}>Page for the family</Link>}</p></div>
      {s.note && <p className="note">{s.note}</p>}
      {open.length > 0 && <section aria-labelledby="open"><h2 id="open">Letters to check</h2><ul className="open">{open.map((o) => <li key={o.id}><Link href={`/app/letters/${o.id}`}>{o.college}</Link> <span>No price until someone has checked the lines</span> {canDelete(ws, o) ? <Do path={`/api/offers/${o.id}`} method="DELETE" confirm={`Delete the letter from ${o.college}?`}>Delete</Do> : <span>{LETTER} {askOwner(ws)}</span>}</li>)}</ul></section>}
      {order.length > 0 && <section aria-labelledby="cmp"><h2 id="cmp">{order.length > 1 ? "What each college would cost for the year" : "What the year would cost"}</h2>
        {lowest ? <p>The lowest price is {usd(apart!)} a year under the highest. Price is only one part of the choice, and the choice is {s.name}&apos;s.</p> : order.length > 1 && order.some((o) => !o.price.whole) && <p>Some letters leave out costs or can&apos;t be priced yet, so these prices can&apos;t be ranked.</p>}
        <ul className="offers">{order.map(({ id: oid, college, price: p }) => {
          const years = fourYears(p, who), asks = p.notes.map(ask).filter(Boolean) as string[];
          return (
            <li key={oid} data-chosen={s.chosen_id === oid || undefined}>
              <div className="offer-head"><h3>{college}</h3>{p.price !== null ? <p className="price"><b>{usd(p.price)}</b> {p.whole ? "to pay or borrow for the year" : `for the year, ${p.unsaid ? "if that includes" : "without"} ${costWords(p.missing, "en")}`}</p> : <p className="price"><b>No price</b></p>}</div>
              <Bar price={p} most={most} />
              {p.notes.length > 0 && <ul className="notes">{p.notes.map((n) => <li key={JSON.stringify(n)}>{say(n)}</li>)}</ul>}
              {p.loans > 0 && years.years > 1 && <p className="quiet">If every year were like this one, {s.name} would owe about {usd(years.owed)} after {years.years} years, before interest.</p>}
              <div className="offer-do">
                <Link href={`/app/letters/${oid}`}>See or change the lines</Link>
                {s.chosen_id === oid ? <Do path={`/api/students/${s.id}`} method="PATCH" body={{ chosen_id: null }}>Undo the choice</Do> : <Do path={`/api/students/${s.id}`} method="PATCH" body={{ chosen_id: oid }}>{`${s.name} chose this`}</Do>}
                {ws.role === "owner" && <Do path={`/api/offers/${oid}`} method="DELETE" confirm={`Delete the letter from ${college}?`}>Delete</Do>}
              </div>
              {asks.length > 0 && <details><summary>Questions for the aid office ({asks.length})</summary><Message id={`m-${oid}`} text={`Hello,\n\nI'm helping a student read their ${college} aid offer. Could you help with ${asks.length === 1 ? "this question" : "these questions"}?\n\n${asks.map((a) => `- ${a}`).join("\n")}\n\nThank you,\n${ws.userName}\n${ws.name}`} /></details>}
            </li>
          );
        })}</ul></section>}
      {!offers.length && <p>No letters yet. Add the first one as a PDF, a screenshot or a photo.</p>}
      <details className="about"><summary>About {s.name}</summary><StudentForm student={s} advisers={ws.role === "owner" ? advisersOf(ws) : null} />{canDelete(ws, s) ? <Do path={`/api/students/${s.id}`} method="DELETE" confirm={`Delete ${s.name} and every letter? Their name and amounts are taken out of the history too. This can't be undone.`} then="/app">Delete student</Do> : <p>{STUDENT} {askOwner(ws)}</p>}</details>
    </>
  );
}
