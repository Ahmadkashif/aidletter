import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LetterCheck } from "@/client/letter-check";
import { samples } from "@/client/samples";
import { studentOf } from "@/product/students";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Add a letter" };
export default async function Page({ params }: PageProps<"/app/students/[id]/letter">) {
  const ws = await pageWorkspace(), { id } = await params;
  const s = (() => { try { return studentOf(ws, id); } catch { return notFound(); } })(), back = `/app/students/${s.id}`;
  return <><p className="up"><Link href={back}>{s.name}</Link></p><h1>A letter for {s.name}</h1><LetterCheck student={{ year: s.year, independent: !!s.independent }} living={s.living} saveTo={{ studentId: s.id }} back={back} samples={ws.sample ? samples : undefined} /></>;
}
