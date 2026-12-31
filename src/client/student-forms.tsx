"use client";
import { useState } from "react";
import { Form } from "./form";
import { send } from "./send";

export function AddStudents({ advisers, me }: { advisers: { id: string; name: string }[] | null; me: string }) {
  return (
    <Form button="Add students" className="add" action={async (v) => {
      const names = v.names.split("\n").map((x) => x.trim()).filter(Boolean), out = await send<{ students: { id: string }[] }>("/api/students", { names, ...(advisers ? { adviser_id: v.adviser || null } : {}) });
      window.location.assign(names.length === 1 ? `/app/students/${out.students[0].id}` : "/app");
    }}>
      <p data-part="field"><label htmlFor="names">First names or nicknames, one on each line</label><textarea id="names" name="names" rows={3} required /></p>
      {advisers && advisers.length > 1 && <p data-part="field"><label htmlFor="adviser">Adviser</label><select id="adviser" name="adviser" defaultValue={me}>{advisers.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}<option value="">Nobody yet</option></select></p>}
    </Form>
  );
}
type S = { id: string; name: string; note: string; adviser_id: string | null; year: number; independent: number; living: string; lang: string };
export function StudentForm({ student: s, advisers }: { student: S; advisers: { id: string; name: string }[] | null }) {
  return (
    <Form button="Save" className="settings" action={async (v) => {
      await send(`/api/students/${s.id}`, { name: v.name, note: v.note, year: Number(v.year), independent: v.independent === "yes", living: v.living, lang: v.lang, ...(advisers ? { adviser_id: v.adviser || null } : {}) }, "PATCH");
      window.location.reload();
    }}>
      <p data-part="field"><label htmlFor="name">Name</label><input id="name" name="name" defaultValue={s.name} required maxLength={60} /></p>
      <p data-part="field"><label htmlFor="year">These letters are for</label><select id="year" name="year" defaultValue={s.year}><option value="1">First year of college</option><option value="2">Second year</option><option value="3">Third year</option><option value="4">Fourth year</option></select></p>
      <p data-part="field"><label htmlFor="living">Will live</label><select id="living" name="living" defaultValue={s.living}><option value="campus">On campus or in a rental</option><option value="home">At home with family</option></select></p>
      <p data-part="field"><label htmlFor="independent">For federal aid, the student is</label><select id="independent" name="independent" defaultValue={s.independent ? "yes" : "no"}><option value="no">Dependent</option><option value="yes">Independent</option></select></p>
      <p data-part="field"><label htmlFor="lang">Family page in</label><select id="lang" name="lang" defaultValue={s.lang}><option value="en">English</option><option value="es">Spanish</option></select></p>
      {advisers && <p data-part="field"><label htmlFor="adviser">Adviser</label><select id="adviser" name="adviser" defaultValue={s.adviser_id ?? ""}><option value="">Nobody yet</option>{advisers.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></p>}
      <p data-part="field" className="wide"><label htmlFor="note">Your note</label><textarea id="note" name="note" rows={2} maxLength={500} defaultValue={s.note} /></p>
    </Form>
  );
}
/** A message to change and copy. Nothing is sent from here. */
export function Message({ id, text }: { id: string; text: string }) {
  const [value, setValue] = useState(text), [said, setSaid] = useState("");
  return (
    <div className="message">
      <label htmlFor={id}>Message to the aid office</label>
      <textarea id={id} rows={Math.min(16, text.split("\n").length + 4)} value={value} onChange={(e) => { setValue(e.target.value); setSaid(""); }} />
      <p><button type="button" className="line" onClick={async () => { try { await navigator.clipboard.writeText(value); setSaid("Copied. Paste it into your email."); } catch { document.querySelector<HTMLTextAreaElement>(`#${CSS.escape(id)}`)?.select(); setSaid("The text is selected. Copy it with Ctrl+C or Cmd+C."); } }}>Copy the message</button> <span role="status">{said}</span></p>
    </div>
  );
}
export function PrintButton({ children }: { children: string }) { return <button type="button" onClick={() => window.print()}>{children}</button>; }
/** Finds a student by name in a long list. */
export function Find() {
  const [none, setNone] = useState(false);
  return (
    <p data-part="field" className="find"><label htmlFor="find">Find a student</label><input id="find" type="search" autoComplete="off" onChange={(e) => {
      const q = e.target.value.trim().toLowerCase(); let seen = 0;
      for (const li of document.querySelectorAll<HTMLElement>("[data-student]")) { li.hidden = !!q && !li.dataset.student!.includes(q); if (!li.hidden) seen++; }
      for (const g of document.querySelectorAll<HTMLElement>("[data-group]")) g.hidden = !g.querySelector("[data-student]:not([hidden])");
      setNone(!!q && !seen);
    }} /><span role="status">{none ? "Nobody by that name" : ""}</span></p>
  );
}
