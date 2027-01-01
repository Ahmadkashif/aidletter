import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, expect, test, vi } from "vitest";
import { db } from "@/server/db";
import { scoped } from "@/server/scoped";
import { lines, studentWithLetter } from "./isolation-cases";
import { type Person, signUp } from "./helpers";

let reader: Person;
vi.mock("@/server/page", () => ({ pageWorkspace: async () => ({ id: reader.ws, name: "Workshop", role: "owner", userId: reader.userId, userName: "Lee", sample: false, data: scoped(reader.ws) }) }));
afterEach(() => { vi.useRealTimers(); });
const at = (now: string) => vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
type Load = () => Promise<{ default: (p: never) => Promise<ReactElement> }>;
/** What a page says, without its markup. */
const says = async (load: Load, params: object, lang = "en") => renderToStaticMarkup(await (await load()).default({ params: Promise.resolve(params), searchParams: Promise.resolve({ lang }) } as never)).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const family: Load = () => import("@/app/app/students/[id]/family/page"), letter: Load = () => import("@/app/app/letters/[id]/page"), past: Load = () => import("@/app/app/history/page");

// In the first two the day in UTC is one ahead, and in the last one it is one behind.
test.each([["America/New_York", "2027-01-15T01:00:00Z", "January 14, 2027", "14 de enero de 2027"], ["America/Los_Angeles", "2027-01-15T01:00:00Z", "January 14, 2027", "14 de enero de 2027"], ["Asia/Tokyo", "2027-01-14T20:00:00Z", "January 15, 2027", "15 de enero de 2027"]])("%s: the page for the family and the files carry the day there", async (zone, now, en, es) => {
  at(now); reader = await signUp(); await reader.ok("PUT", "/api/workspace/zone", { zone }); const { student } = await studentWithLetter(reader);
  expect(await says(family, { id: student.id })).toContain(en); expect(await says(family, { id: student.id }, "es")).toContain(es);
  const day = zone === "Asia/Tokyo" ? "2027-01-15" : "2027-01-14"; for (const url of ["/api/caseload", "/api/workspace/export"]) expect((await reader.get(url)).headers.get("content-disposition")).toContain(day);
});

test("the history and an earlier version show the program's own day and time", async () => {
  at("2027-01-15T01:05:00Z"); reader = await signUp(); await reader.ok("PUT", "/api/workspace/zone", { zone: "America/Los_Angeles" });
  const { offer } = await studentWithLetter(reader); await reader.ok("PATCH", `/api/offers/${offer.id}`, { lines: lines.slice(0, 2) });
  db().prepare("update audit set at = '2027-01-15T01:05:00.000Z' where workspace_id = ?").run(reader.ws); db().prepare("update confirmed_offer set created_at = '2027-01-15T01:05:00.000Z' where workspace_id = ?").run(reader.ws);
  const log = await says(past, {}); expect(log).toContain("2027-01-14"); expect(log).toContain("17:05"); expect(log).toContain("time zone changed"); expect(log).not.toContain("2027-01-15");
  const before = await says(letter, { id: offer.id }); expect(before).toContain("on 2027-01-14"); expect(before).not.toContain("2027-01-15");
});

test("a new zone leaves every saved day as it is", async () => {
  reader = await signUp(); const { offer } = await studentWithLetter(reader); await reader.ok("PATCH", `/api/offers/${offer.id}`, { lines: lines.slice(0, 2) });
  const saved = () => ["student", "offer", "confirmed_offer"].map((t) => db().prepare(`select * from ${t} where workspace_id = ?`).all(reader.ws)), before = saved();
  for (const zone of ["Pacific/Honolulu", "Pacific/Auckland"]) { await reader.ok("PUT", "/api/workspace/zone", { zone }); expect(saved()).toEqual(before); }
});
