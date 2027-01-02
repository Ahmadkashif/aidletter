import { expect, test } from "vitest";
import { offersOf, standing, type Student } from "@/product/students";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { lines, studentWithLetter } from "./isolation-cases";
import { join, signUp } from "./helpers";

test("no price until every marked line is confirmed, whatever the browser sends", async () => {
  const p = await signUp(), { students: [s] } = await p.ok("POST", "/api/students", { names: ["Maya"] }), marked = [{ ...lines[0], open: true }, ...lines.slice(1)];
  const no = await p.post("/api/offers", { student_id: s.id, college: "Elm", lines: marked, checked: true });
  expect([no.status, (await no.json()).error]).toEqual([400, "1 marked line is still to be confirmed. Look at each one first."]);
  const { offer } = await p.ok("POST", "/api/offers", { student_id: s.id, college: "Elm", lines: marked });
  expect(offer).toMatchObject({ price: null, checked_at: null });
  expect((await p.call("PATCH", `/api/offers/${offer.id}`, { checked: true })).status).toBe(400);
  expect((await p.ok("GET", `/api/students/${s.id}`)).offers[0].price).toBeNull();
  // The spreadsheet has no price for it either.
  const csv = await (await p.get("/api/caseload")).text();
  expect(csv).toContain("Maya,1 letter to check,Elm,no,"); expect(csv).not.toMatch(/30000|18000/);
  // Even a row that was marked as checked by hand in the database gets no price.
  db().prepare("update offer set checked_at = '2026-01-01' where id = ?").run(offer.id);
  expect((await p.ok("GET", `/api/students/${s.id}`)).offers[0].price).toMatchObject({ price: null, whole: false });
  const done = await p.ok("PATCH", `/api/offers/${offer.id}`, { lines, checked: true });
  expect(done.offer.price).toMatchObject({ cost: 30000, grants: 12000, price: 18000, loans: 3500, left: 14500, whole: false });
});

test("a line that could be a gift or a loan can't be confirmed", async () => {
  const p = await signUp(), { student } = await studentWithLetter(p);
  const res = await p.post("/api/offers", { student_id: student.id, college: "Elm", lines: [...lines, { name: "Elm Award", kind: "ask", year: 5000 }], checked: true });
  expect([res.status, (await res.json()).error]).toEqual([400, 'Say what "Elm Award" is before you confirm: free money, a loan or something else.']);
});

test("changing a line takes the price away until it is confirmed again", async () => {
  const p = await signUp(), { offer } = await studentWithLetter(p);
  expect(offer.price.price).toBe(18000);
  expect((await p.ok("PATCH", `/api/offers/${offer.id}`, { lines: lines.slice(0, 2) })).offer).toMatchObject({ price: null, checked_at: null });
});

test("an adviser sees and changes only their own students", async () => {
  const o = await signUp(), a = await join(o), b = await join(o), { student, offer } = await studentWithLetter(a, "Ann");
  expect((await b.ok("GET", "/api/students")).students).toEqual([]);
  expect((await b.get(`/api/students/${student.id}`)).status).toBe(404);
  for (const m of ["PATCH", "DELETE"]) { expect((await b.call(m, `/api/students/${student.id}`, { name: "x" })).status).toBe(404); expect((await b.call(m, `/api/offers/${offer.id}`, { college: "x" })).status).toBe(404); }
  expect((await b.post("/api/offers", { student_id: student.id, college: "x", lines: [] })).status).toBe(404);
  expect(await (await b.get("/api/caseload")).text()).not.toContain("Ann");
  expect((await o.ok("GET", "/api/students")).students).toHaveLength(1);
  // An owner hands the student over. An adviser can't.
  await a.ok("PATCH", `/api/students/${student.id}`, { adviser_id: b.userId });
  expect((await a.ok("GET", "/api/students")).students).toHaveLength(1);
  await o.ok("PATCH", `/api/students/${student.id}`, { adviser_id: b.userId });
  expect([(await a.ok("GET", "/api/students")).students.length, (await b.ok("GET", "/api/students")).students.length]).toEqual([0, 1]);
  const stranger = await signUp();
  expect((await o.call("PATCH", `/api/students/${student.id}`, { adviser_id: stranger.userId })).status).toBe(400);
});

test("a chosen college must be one of the student's own letters, and goes with its letter", async () => {
  const p = await signUp(), one = await studentWithLetter(p, "One"), two = await studentWithLetter(p, "Two");
  expect((await p.call("PATCH", `/api/students/${one.student.id}`, { chosen_id: two.offer.id })).status).toBe(404);
  await p.ok("PATCH", `/api/students/${one.student.id}`, { chosen_id: one.offer.id });
  await p.ok("DELETE", `/api/offers/${one.offer.id}`);
  expect((await p.ok("GET", `/api/students/${one.student.id}`)).student.chosen_id).toBeNull();
});

test("deleting a student takes their name and amounts out of the history", async () => {
  const p = await signUp(), { student } = await studentWithLetter(p, "Quentin");
  await p.ok("PATCH", `/api/students/${student.id}`, { name: "Quincy" });
  await p.ok("DELETE", `/api/students/${student.id}`);
  const left = JSON.stringify([db().prepare("select * from audit where workspace_id = ?").all(p.ws), db().prepare("select * from offer where workspace_id = ?").all(p.ws), db().prepare("select * from student where workspace_id = ?").all(p.ws)]);
  for (const w of ["Quentin", "Quincy", "SECRET-A", "30000"]) expect(left).not.toContain(w);
});

test("the spreadsheet can't run a formula, and bad amounts are refused", async () => {
  const p = await signUp(), { student } = await studentWithLetter(p, "=HYPERLINK(1)");
  expect(await (await p.get("/api/caseload")).text()).toContain("'=HYPERLINK(1)");
  for (const year of [-1e9, 1e9, "ten", null]) expect((await p.post("/api/offers", { student_id: student.id, college: "x", lines: [{ name: "Grant", kind: "grant", year }] })).status).toBe(400);
  expect((await p.post("/api/offers", { student_id: student.id, college: "x", lines: [{ name: "Grant", kind: "gift", year: 1 }] })).status).toBe(400);
});

test("the list never calls a gap the smallest while a letter leaves out costs", async () => {
  const p = await signUp(), { student } = await studentWithLetter(p, "Lee"), whole = [...lines, ...["housing", "food", "books", "travel", "personal"].map((kind) => ({ name: kind, kind, year: 1000 }))];
  const say = () => { const s = scoped(p.ws), row = s.find<Student>("student", student.id)!; return standing(row, offersOf({ data: s }, row)); };
  expect(say()).toEqual({ stand: "gap", words: "Every letter leaves out costs" });
  await p.ok("POST", "/api/offers", { student_id: student.id, college: "Elm", lines: whole, checked: true });
  expect(say()).toEqual({ stand: "gap", words: "$19,500 a year to find at Elm. One letter leaves out costs" });
});

test("money that was taken back counts against the free money, and never below nothing", async () => {
  const p = await signUp(), { student } = await studentWithLetter(p), gift = { name: "Elm Grant", kind: "grant", year: 10000 }, back = { name: "Less: reduction of grant", kind: "grant", year: -2000 }, tuition = { name: "Tuition", kind: "tuition", year: 30000 };
  const save = (all: object[], checked = true) => p.post("/api/offers", { student_id: student.id, college: "Elm", lines: all, checked });
  const { offer } = await (await save([tuition, gift, back])).json();
  expect(offer.price).toMatchObject({ cost: 30000, grants: 8000, price: 22000 });
  expect(offer.price.notes).toContainEqual({ is: "minus", name: "Less: reduction of grant", year: 2000, what: "grant" });
  const no = await save([tuition, back]); expect([no.status, (await no.json()).error]).toEqual([400, "The free money can't add up to less than nothing. Check the lines with a minus."]);
  expect((await save([{ name: "Net price", kind: "total", year: -5 }, tuition], false)).status).toBe(400);
});

test("a letter with one amount for the costs isn't whole, on the list and in the spreadsheet", async () => {
  const p = await signUp(), { students: [s] } = await p.ok("POST", "/api/students", { names: ["Cleo"] });
  const { offer } = await p.ok("POST", "/api/offers", { student_id: s.id, college: "Cedar", lines: [{ name: "Total cost", kind: "coa", year: 34000 }, { name: "Cedar Grant", kind: "grant", year: 10000 }], checked: true });
  expect(offer.price).toMatchObject({ price: 24000, whole: false, unsaid: true });
  const csv = await (await p.get("/api/caseload")).text(); expect(csv).toContain("Every letter leaves out costs"); expect(csv).toContain("not said: housing, food, books, travel, personal");
});

test("a letter that was confirmed with a declined grant in it now says so", async () => {
  const p = await signUp(), { student } = await studentWithLetter(p);
  const { offer } = await p.ok("POST", "/api/offers", { student_id: student.id, college: "Elm", lines: [{ name: "Cost of attendance", kind: "coa", year: 30000 }, { name: "Merit Scholarship (declined)", kind: "grant", year: 6000 }], checked: true });
  expect(offer.price.notes).toEqual([{ is: "doubt", name: "Merit Scholarship (declined)", year: 6000, why: "gone" }]);
});
