import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FamilyPage } from "@/client/family";
import { PrintButton } from "@/client/student-forms";
import { offersOf, studentOf } from "@/product/students";
import { pageWorkspace } from "@/server/page";
import { today } from "@/server/zone";

export const metadata: Metadata = { title: "Family page" };
export default async function Page({ params, searchParams }: PageProps<"/app/students/[id]/family">) {
  const ws = await pageWorkspace(), { id } = await params, asked = (await searchParams).lang;
  const s = (() => { try { return studentOf(ws, id); } catch { return notFound(); } })(), lang = asked === "en" || asked === "es" ? asked : s.lang, all = offersOf(ws, s), done = all.filter((o) => o.price);
  return (
    <>
      <div className="no-print"><p className="up"><Link href={`/app/students/${s.id}`}>{s.name}</Link></p>
        <p className="choices"><PrintButton>Print or save as PDF</PrintButton><Link href="?lang=en" aria-current={lang === "en" || undefined}>English</Link><Link href="?lang=es" aria-current={lang === "es" || undefined} lang="es">Español</Link></p>
        {all.length > done.length && <p>{all.length - done.length === 1 ? "One letter isn't" : `${all.length - done.length} letters aren't`} checked yet, so {all.length - done.length === 1 ? "it isn't" : "they aren't"} on this page.</p>}</div>
      {done.length ? <FamilyPage lang={lang} name={s.name} program={ws.name} adviser={ws.userName} student={{ year: s.year, independent: !!s.independent }} offers={done.map((o) => ({ id: o.id, college: o.college, lines: o.lines, price: o.price! }))} day={today(ws)} /> : <p>Check at least one letter first.</p>}
    </>
  );
}
