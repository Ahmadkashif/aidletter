import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LetterCheck } from "@/client/letter-check";
import { usd } from "@/engine/words";
import { confirmedBefore, type Line, offerOf, view } from "@/product/students";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Letter" };
export default async function Page({ params }: PageProps<"/app/letters/[id]">) {
  const ws = await pageWorkspace(), { id } = await params;
  const { offer, student: s } = (() => { try { return offerOf(ws, id); } catch { return notFound(); } })(), back = `/app/students/${s.id}`, before = confirmedBefore(ws, offer.id);
  return <><p className="up"><Link href={back}>{s.name}</Link></p><h1>{offer.college}</h1><LetterCheck student={{ year: s.year, independent: !!s.independent }} living={s.living} saveTo={{ offerId: offer.id }} back={back} saved={{ college: offer.college, lines: view(offer, s).lines }} />
    {before.length > 0 && <section aria-labelledby="before"><h2 id="before">Confirmed before</h2><p>Dates are in UTC.</p>{before.map((b) => <details key={b.id}><summary>{b.college}, confirmed by {b.checked_by} on {b.checked_at.slice(0, 10)}</summary><p>Changed by {b.changed_by} on {b.created_at.slice(0, 10)}.</p><ul>{(JSON.parse(b.lines) as Line[]).map((l, i) => <li key={i}>{l.name}: {usd(l.year)}</li>)}</ul></details>)}</section>}</>;
}
