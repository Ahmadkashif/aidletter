import { changeStudent, offersOf, removeStudent, StudentChange, studentOf } from "@/product/students";
import { api } from "@/server/api";

export const GET = api(({ ws, params }) => { const student = studentOf(ws, params.id); return { student, offers: offersOf(ws, student) }; });
export const PATCH = api(async ({ ws, params, body }) => ({ student: changeStudent(ws, params.id, await body(StudentChange)) }));
export const DELETE = api(({ ws, params }) => { removeStudent(ws, params.id); return { ok: true }; });
