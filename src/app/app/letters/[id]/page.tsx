import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LetterCheck } from "@/client/letter-check";
import { offerOf, view } from "@/product/students";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Letter" };
export default async function Page({ params }: PageProps<"/app/letters/[id]">) {
  const ws = await pageWorkspace(), { id } = await params;
  const { offer, student: s } = (() => { try { return offerOf(ws, id); } catch { return notFound(); } })(), back = `/app/students/${s.id}`;
  return <><p className="up"><Link href={back}>{s.name}</Link></p><h1>{offer.college}</h1><LetterCheck student={{ year: s.year, independent: !!s.independent }} living={s.living} saveTo={{ offerId: offer.id }} back={back} saved={{ college: offer.college, lines: view(offer, s).lines }} /></>;
}
