import { expect, test } from "vitest";
import { shareable } from "@/product/shares";
import { db } from "@/server/db";
import { signUp } from "./helpers";

test("nothing about a student can be opened by a link", async () => {
  expect(shareable).toEqual([]);
  const p = await signUp(), { students: [s] } = await p.ok("POST", "/api/students", { names: ["Maya"] });
  for (const kind of ["student", "offer"]) expect([kind, (await p.post("/api/shares", { kind, id: s.id, do: "make" })).status]).toEqual([kind, 400]);
  expect(db().prepare("select count(*) n from share").get()).toEqual({ n: 0 });
});
