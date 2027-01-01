import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { db } from "@/server/db";
import { join, type Person, signUp } from "./helpers";
import { lines, studentWithLetter } from "./isolation-cases";

const team = async () => { const o = await signUp(); return { o, m: await join(o) }; };
const nameOf = (p: Person) => p.email.split("@")[0];
/** A student of this member, with one letter. */
const given = async (m: Person, name: string, checked = true) => { const { student, offer } = await studentWithLetter(m, name, { checked }); return { student: `/api/students/${student.id}`, offer: `/api/offers/${offer.id}`, id: offer.id as string }; };
async function refused(m: Person, url: string, why: string) {
  const r = await m.call("DELETE", url);
  expect([r.status, (await r.json()).error]).toEqual([403, expect.stringMatching(new RegExp(`^${why} Only an owner can delete it\\. Ask person\\d+\\.$`))]);
}
const LETTER = "This letter was confirmed\\.", STUDENT = "A letter of this student was confirmed\\.";

test("an adviser can delete a letter nobody confirmed, and its student", async () => {
  const { m } = await team(), a = await given(m, "Ana", false);
  await m.ok("DELETE", a.offer); await m.ok("DELETE", a.student);
});
test("a confirmed letter and its student can only be deleted by an owner", async () => {
  const { o, m } = await team(), a = await given(m, "Bea");
  await refused(m, a.offer, LETTER); await refused(m, a.student, STUDENT);
  await o.ok("DELETE", a.offer);
  const h = db().prepare("select before from audit where workspace_id = ? and action = 'letter.deleted'").get(o.ws) as { before: string };
  expect(JSON.parse(h.before)).toMatchObject({ college: "SECRET-A College", checked_by: nameOf(m), lines });
});
test("opening a confirmed letter again doesn't get round it", async () => {
  const { m } = await team(), a = await given(m, "Cal", false);
  await m.ok("PATCH", a.offer, { checked: true }); await m.ok("PATCH", a.offer, { checked: false });
  await refused(m, a.offer, LETTER); await refused(m, a.student, STUDENT);
});
test("changing a confirmed letter keeps it as it was confirmed, with who and when", async () => {
  const { o, m } = await team(), a = await given(m, "Dee"), was = db().prepare("select checked_at from offer where id = ?").get(a.id) as { checked_at: string };
  await o.ok("PATCH", a.offer, { lines: [{ ...lines[0], year: 1 }], checked: true });
  const kept = db().prepare("select college, lines, checked_at, checked_by, changed_by from confirmed_offer where offer_id = ?").all(a.id) as { lines: string }[];
  expect(kept.map((k) => ({ ...k, lines: JSON.parse(k.lines) }))).toEqual([{ college: "SECRET-A College", lines, checked_at: was.checked_at, checked_by: nameOf(m), changed_by: nameOf(o) }]);
  await o.ok("PATCH", a.offer, { checked: true });
  expect(db().prepare("select count(*) n from confirmed_offer where offer_id = ?").get(a.id)).toEqual({ n: 1 });
});
test("when an owner deletes a student, the log keeps only who did it and when", async () => {
  const { o, m } = await team(), a = await given(m, "Quentin");
  await m.ok("PATCH", a.offer, { lines: [{ ...lines[0], year: 77123 }], checked: true }); await o.ok("DELETE", a.student);
  const all = ["audit", "offer", "student", "confirmed_offer"].map((t) => db().prepare(`select * from ${t} where workspace_id = ?`).all(o.ws)), text = JSON.stringify(all);
  for (const w of ["Quentin", "SECRET-A", "77123", "30000"]) expect(text).not.toContain(w);
  const line = db().prepare("select user_name, subject, before, after, at from audit where workspace_id = ? and action = 'student.deleted'").all(o.ws);
  expect(line).toEqual([{ user_name: nameOf(o), subject: "a deleted student", before: null, after: null, at: expect.stringMatching(/^\d{4}-/) }]);
});
test("letters confirmed before this change get the mark too", async () => {
  const { m } = await team(), done = await given(m, "Eve"), free = await given(m, "Fay", false), d = db();
  for (const t of ["offer_checked", "offer_added"]) d.exec(`drop trigger ${t}`);
  d.exec("drop table confirmed_offer; alter table offer drop column finished_at; alter table student drop column finished_at");
  d.exec(readFileSync("migrations/0101_finished.sql", "utf8"));
  await refused(m, done.offer, LETTER); await refused(m, done.student, STUDENT); await m.ok("DELETE", free.student);
});
