import type { Metadata } from "next";
import Link from "next/link";
import { AddStudents, Find } from "@/client/student-forms";
import { advisersOf, offersOf, type Stand, standing, studentsOf } from "@/product/students";
import { pageWorkspace } from "@/server/page";

export const metadata: Metadata = { title: "Students" };
const groups: [Stand, string][] = [["check", "Letters to check"], ["gap", "Money or costs still missing"], ["ready", "Ready to compare"], ["chosen", "Has chosen"], ["none", "Waiting for letters"]];

export default async function Page() {
  const ws = await pageWorkspace(), owner = ws.role === "owner", advisers = owner ? advisersOf(ws) : null, who = new Map(advisers?.map((a) => [a.id, a.name]));
  const all = studentsOf(ws).map((s) => { const offers = offersOf(ws, s); return { s, offers, ...standing(s, offers) }; });
  return (
    <>
      <div className="head"><h1>{all.length ? `${all.length} ${all.length === 1 ? "student" : "students"}` : "Add your first students"}</h1>{all.length > 0 && <p><a href="/api/caseload" download>Download this list for a spreadsheet</a></p>}</div>
      <div className="caseload">
        <div>
          {all.length > 8 && <Find />}
          {groups.map(([g, title]) => { const here = all.filter((x) => x.stand === g); return here.length > 0 && (
            <section key={g} data-group={g} aria-labelledby={`g-${g}`}><h2 id={`g-${g}`}>{title}, {here.length}</h2>
              <ul>{here.map(({ s, offers, words }) => <li key={s.id} data-student={s.name.toLowerCase()}><Link href={`/app/students/${s.id}`}>{s.name}</Link><span>{words}</span><small>{offers.length === 1 ? "1 letter" : `${offers.length} letters`}{owner && advisers!.length > 1 ? `, ${s.adviser_id ? who.get(s.adviser_id) ?? "nobody yet" : "nobody yet"}` : ""}</small></li>)}</ul>
            </section>
          ); })}
          {!all.length && <p>Type their first names, then add a letter for each college that made an offer.</p>}
        </div>
        <section aria-labelledby="add" className="side"><h2 id="add">Add students</h2><AddStudents advisers={advisers} me={ws.userId} /><p className="quiet">A first name or nickname is enough. Please don&apos;t type a surname, a birth date or a student number.</p></section>
      </div>
    </>
  );
}
