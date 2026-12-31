import { pdf, type Person, upload } from "./helpers";

export const lines = [{ name: "Tuition and fees", kind: "tuition", year: 30000 }, { name: "SECRET-A Grant", kind: "grant", year: 12000 }, { name: "Direct Subsidized Loan", kind: "loan", loan: "sub", year: 3500 }];
/** A student with one letter, for tests. */
export async function studentWithLetter(p: Person, name = "SECRET-A", more: Record<string, unknown> = {}) {
  const { students: [student] } = await p.ok("POST", "/api/students", { names: [name] });
  const { offer } = await p.ok("POST", "/api/offers", { student_id: student.id, college: "SECRET-A College", lines, checked: true, ...more });
  return { student, offer };
}

/**
 * One line for each address with an id in it. `make` creates the thing as its owner and returns its address.
 * The isolation test tries every method on it from another workspace. A route that is missing here fails the test.
 */
export const cases: Record<string, { make: (p: Person) => Promise<string>; change?: unknown }> = {
  "/api/files/[id]": { make: async (p) => `/api/files/${(await p.ok("POST", "/api/files", upload("secret.pdf", pdf))).file.id}` },
  "/api/students/[id]": { make: async (p) => `/api/students/${(await studentWithLetter(p)).student.id}`, change: { name: "stolen" } },
  "/api/offers/[id]": { make: async (p) => `/api/offers/${(await studentWithLetter(p)).offer.id}`, change: { college: "stolen" } },
};

/** Routes that do not need a workspace. Everything else must answer 401 to a stranger. */
export const open = ["/api/auth/[...all]", "/api/health", "/api/sample", "/api/billing/webhook", "/api/contact"];
