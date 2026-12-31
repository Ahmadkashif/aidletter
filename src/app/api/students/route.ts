import { addStudents, NewStudents, studentsOf } from "@/product/students";
import { api } from "@/server/api";

export const GET = api(({ ws }) => ({ students: studentsOf(ws) }));
export const POST = api(async ({ ws, body }) => ({ students: addStudents(ws, await body(NewStudents)) }));
