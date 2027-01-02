import { z } from "zod";
import { COSTS, KINDS, type Kind } from "../engine/kinds.ts";
import { type Item, type Living, price, type Price } from "../engine/price.ts";
import { db } from "../server/db.ts";
import { notFound, Oops } from "../server/errors.ts";
import { assertRoom } from "../server/plans.ts";
import type { Workspace } from "../server/workspace.ts";
import { assertCanDelete } from "./finished.ts";

export type Student = { id: string; name: string; note: string; adviser_id: string | null; year: 1 | 2 | 3 | 4; independent: number; living: Living; lang: "en" | "es"; chosen_id: string | null; finished_at: string | null; created_at: string };
/** `added`: the adviser put this line in, it is not on the letter. */
export type Line = Item & { added?: boolean; columns?: { name: string; v: number }[] };
export type OfferRow = { id: string; student_id: string; college: string; lines: string; checked_at: string | null; checked_by: string | null; finished_at: string | null; created_at: string };
/** A letter as somebody confirmed it, before it was changed. */
export type ConfirmedRow = { id: string; offer_id: string; college: string; lines: string; checked_at: string; checked_by: string; changed_by: string; created_at: string };
/** Why only an owner can delete a letter or a student. */
export const LETTER = "This letter was confirmed.", STUDENT = "A letter of this student was confirmed.";
export type OfferView = Omit<OfferRow, "lines"> & { lines: Line[]; price: Price | null };

const Name = z.string().trim().min(1, "Type a first name or nickname").max(60);
export const StudentChange = z.object({ name: Name, note: z.string().trim().max(500), adviser_id: z.string().max(60).nullable(), year: z.number().int().min(1).max(4), independent: z.boolean(), living: z.enum(["campus", "home"]), lang: z.enum(["en", "es"]), chosen_id: z.string().max(60).nullable() }).partial();
export const NewStudents = z.object({ names: z.array(Name).min(1, "Type at least one name").max(500, "Add at most 500 at a time"), adviser_id: z.string().max(60).nullish() });
const OneLine = z.object({
  name: z.string().trim().min(1, "Every line needs a name").max(120), kind: z.enum(Object.keys(KINDS) as [Kind, ...Kind[]]),
  loan: z.enum(["sub", "unsub", "plus", "other"]).nullish(), /** Under 0 for a line that takes money off. */ year: z.number("Type an amount").min(-500_000, "That amount is too big").max(500_000, "That amount is too big"), added: z.boolean().optional(),
  /** Marked to look at and not confirmed. Kept in a draft, refused when a letter is confirmed. */
  open: z.boolean().optional(), columns: z.array(z.object({ name: z.string().max(60), v: z.number().min(-500_000).max(500_000) })).max(8).optional(),
}).refine((l) => l.year >= 0 || ["ask", "grant", "loan", "parent", "work", ...COSTS].includes(l.kind), "Only a cost or aid can have a minus");
const Lines = z.array(OneLine).max(80, "That is too many lines for one letter");
const College = z.string().trim().min(1, "Type the college's name").max(100);
export const NewOffer = z.object({ student_id: z.string(), college: College, lines: Lines, checked: z.boolean().default(false) });
export const OfferChange = z.object({ college: College, lines: Lines, checked: z.boolean() }).partial();

/** Owners see every student. Advisers see only the students given to them. */
const canSee = (ws: Workspace, s: Student) => ws.role === "owner" || s.adviser_id === ws.userId;
export function studentOf(ws: Workspace, id: string): Student {
  const s = ws.data.find<Student>("student", id);
  if (!s || !canSee(ws, s)) throw notFound("That student");
  return s;
}
export const studentsOf = (ws: Workspace) => ws.data.list<Student>("student", { order: "name", limit: 5000 }).filter((s) => canSee(ws, s)).sort((a, b) => a.name.localeCompare(b.name));
export function offerOf(ws: Workspace, id: string) {
  const offer = ws.data.find<OfferRow>("offer", id);
  if (!offer) throw notFound("That offer");
  return { offer, student: studentOf(ws, offer.student_id) };
}
/** Nothing has a price until a person has checked the letter. */
export function view(o: OfferRow, s: Student): OfferView {
  const lines = JSON.parse(o.lines) as Line[];
  return { ...o, lines, price: o.checked_at ? price(lines, { year: s.year, independent: !!s.independent }, s.living) : null };
}
export const offersOf = (ws: Pick<Workspace, "data">, s: Student) => ws.data.list<OfferRow>("offer", { where: { student_id: s.id }, order: "created_at" }).map((o) => view(o, s));

export function advisersOf(ws: Workspace) {
  return db().prepare("select u.id, u.name from member m join user u on u.id = m.userId where m.organizationId = ? order by u.name").all(ws.id) as { id: string; name: string }[];
}
/** Only an owner may give a student to somebody. An adviser's new student is their own. */
export function adviserFor(ws: Workspace, given: string | null | undefined) {
  if (ws.role !== "owner") return ws.userId;
  if (!given) return null;
  if (!advisersOf(ws).some((t) => t.id === given)) throw new Oops(400, "That person is not in this program.");
  return given;
}
export function addStudents(ws: Workspace, given: z.infer<typeof NewStudents>) {
  const adviser_id = adviserFor(ws, given.adviser_id === undefined ? ws.userId : given.adviser_id);
  return db().transaction(() => given.names.map((name) => { assertRoom(ws.id, "students"); const s = ws.data.insert<Student>("student", { name, adviser_id }); ws.record("student.added", name); return s; }))();
}
export function changeStudent(ws: Workspace, id: string, given: z.infer<typeof StudentChange>) {
  const was = studentOf(ws, id), { independent, adviser_id, ...rest } = given, change: Record<string, unknown> = { ...rest };
  if (independent !== undefined) change.independent = independent ? 1 : 0;
  if (adviser_id !== undefined) change.adviser_id = adviserFor(ws, adviser_id);
  if (given.chosen_id) { const { offer } = offerOf(ws, given.chosen_id); if (offer.student_id !== id) throw notFound("That offer"); }
  const now = ws.data.update<Student>("student", id, change, "That student");
  ws.record("student.changed", now.name, was, now);
  return now;
}

function ready(lines: Line[]) {
  const open = lines.filter((l) => l.kind === "ask");
  if (open.length) throw new Oops(400, `Say what "${open[0].name}" is before you confirm: free money, a loan or something else.`);
  const look = lines.filter((l) => l.open).length;
  if (look) throw new Oops(400, `${look} marked ${look === 1 ? "line is" : "lines are"} still to be confirmed. Look at each one first.`);
  if (!lines.some((l) => l.year > 0 && l.kind !== "skip" && l.kind !== "total")) throw new Oops(400, "There is nothing to confirm yet. Add at least one line with an amount.");
  for (const [kinds, words] of [[["grant"], "The free money"], [["loan", "parent"], "The loans"], [["work"], "The pay from a job"], [COSTS, "The costs"]] as [Kind[], string][]) if (lines.filter((l) => kinds.includes(l.kind)).reduce((s, l) => s + l.year, 0) < 0) throw new Oops(400, `${words} can't add up to less than nothing. Check the lines with a minus.`);
}
const stamp = (ws: Workspace, checked: boolean) => ({ checked_at: checked ? new Date().toISOString() : null, checked_by: checked ? ws.userName : null });
export function addOffer(ws: Workspace, given: z.infer<typeof NewOffer>) {
  const student = studentOf(ws, given.student_id);
  if (ws.data.list("offer", { where: { student_id: student.id } }).length >= 20) throw new Oops(400, "A student can have 20 letters at most.");
  if (given.checked) ready(given.lines);
  const o = ws.data.insert<OfferRow>("offer", { student_id: student.id, college: given.college, lines: JSON.stringify(given.lines), ...stamp(ws, given.checked) });
  ws.record("letter.added", `${student.name}, ${given.college}`, undefined, { lines: given.lines, checked: given.checked });
  return view(o, student);
}
/** This letter as it was confirmed before, newest first. */
export const confirmedBefore = (ws: Workspace, offer: string) => ws.data.list<ConfirmedRow>("confirmed_offer", { where: { offer_id: offer }, desc: true });
export function changeOffer(ws: Workspace, id: string, given: z.infer<typeof OfferChange>) {
  const { offer, student } = offerOf(ws, id), lines = given.lines ?? (JSON.parse(offer.lines) as Line[]);
  // Changing a line opens the letter again, unless it is confirmed in the same step.
  const checked = given.checked ?? (given.lines ? false : !!offer.checked_at);
  if (checked) ready(lines);
  const before = { college: offer.college, lines: JSON.parse(offer.lines), ...(offer.checked_at && { checked_by: offer.checked_by, checked_at: offer.checked_at }) };
  return db().transaction(() => {
    if (offer.checked_at && (!checked || JSON.stringify(lines) !== offer.lines || (given.college ?? offer.college) !== offer.college)) ws.data.insert("confirmed_offer", { offer_id: id, college: offer.college, lines: offer.lines, checked_at: offer.checked_at, checked_by: offer.checked_by ?? "", changed_by: ws.userName });
    const o = ws.data.update<OfferRow>("offer", id, { ...(given.college ? { college: given.college } : {}), lines: JSON.stringify(lines), ...(checked && !given.lines && offer.checked_at ? {} : stamp(ws, checked)) }, "That offer");
    ws.record(checked ? "letter.checked" : "letter.changed", `${student.name}, ${o.college}`, before, { college: o.college, lines });
    return view(o, student);
  })();
}
export function removeOffer(ws: Workspace, id: string) {
  const { offer, student } = offerOf(ws, id);
  assertCanDelete(ws, offer, LETTER);
  db().transaction(() => {
    if (student.chosen_id === id) ws.data.update("student", student.id, { chosen_id: null });
    ws.data.remove("offer", id);
    ws.record("letter.deleted", `${student.name}, ${offer.college}`, { college: offer.college, lines: JSON.parse(offer.lines), checked_by: offer.checked_by, checked_at: offer.checked_at });
  })();
}
/** Deletes a student, and takes their name and amounts out of the history. Names shared with another student are left alone. */
export function removeStudent(ws: Workspace, id: string) {
  const student = studentOf(ws, id);
  assertCanDelete(ws, student, STUDENT);
  db().transaction(() => {
    const names = new Set([student.name]), renamed = db().prepare("select before, after from audit where workspace_id = ? and action = 'student.changed' and before is not null order by id desc").all(ws.id) as { before: string; after: string }[];
    for (const r of renamed) { const was = JSON.parse(r.before) as Student, now = JSON.parse(r.after) as Student; if (now.id === id) names.add(was.name).add(now.name); }
    ws.data.remove("student", id);
    for (const other of ws.data.list<Student>("student", { limit: 5000 })) names.delete(other.name);
    const clean = db().prepare("update audit set subject = 'a deleted student', before = null, after = null where workspace_id = ? and (subject = ? or substr(subject, 1, length(?) + 2) = ? || ', ')");
    for (const n of names) clean.run(ws.id, n, n, n);
    ws.record("student.deleted", "a deleted student");
  })();
}

export type Stand = "none" | "check" | "gap" | "ready" | "chosen";
/** Where a student is, and who to see first. */
export function standing(s: Student, offers: OfferView[]): { stand: Stand; words: string } {
  const money = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`, chosen = offers.find((o) => o.id === s.chosen_id);
  if (!offers.length) return { stand: "none", words: "No letters yet" };
  const open = offers.filter((o) => !o.price).length;
  if (open) return { stand: "check", words: `${open} ${open === 1 ? "letter" : "letters"} to check` };
  if (chosen?.price) return { stand: "chosen", words: chosen.price.left !== null && chosen.price.whole ? `Chose ${chosen.college}. ${chosen.price.left > 0 ? `${money(chosen.price.left)} a year still to find` : "The year is covered"}` : `Chose ${chosen.college}. The letter leaves out costs` };
  const known = offers.filter((o) => o.price!.whole).sort((a, b) => a.price!.left! - b.price!.left!), least = known[0]?.price!.left ?? 0, part = offers.length - known.length;
  if (!known.length) return { stand: "gap", words: "Every letter leaves out costs" };
  // A letter with costs left out may turn out lower or higher, so nothing is said about the least of all.
  if (least > 0) return { stand: "gap", words: `${money(least)} a year to find at ${known[0].college}${part ? `. ${part === 1 ? "One letter leaves" : `${part} letters leave`} out costs` : known.length > 1 ? ", the smallest gap" : ""}` };
  return { stand: "ready", words: offers.length === 1 ? "One letter, and the year is covered" : `Covered at ${known.filter((o) => o.price!.left! <= 0).length} of ${offers.length}` };
}
