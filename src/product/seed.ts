import type { Kind, Loan } from "../engine/kinds.ts";
import type { Scoped } from "../server/scoped.ts";

type L = [string, Kind, number, Loan?];
/** Colleges and students that don't exist. */
export const letters: Record<string, L[]> = {
  "Tilden Valley College": [["Tuition and fees", "tuition", 41250], ["Housing", "housing", 8900], ["Food", "food", 6100], ["Books and supplies", "books", 1100], ["Transportation", "travel", 850], ["Personal expenses", "personal", 1800], ["Tilden Valley Scholarship", "grant", 24000], ["Federal Pell Grant", "grant", 5400], ["Direct Subsidized Loan", "loan", 3500, "sub"], ["Direct Unsubsidized Loan", "loan", 2000, "unsub"], ["Federal Work-Study", "work", 2400], ["Total financial aid", "total", 37300]],
  "Marlow Ridge State": [["In-state tuition", "tuition", 11400], ["Student fees", "tuition", 1650], ["Housing and food", "housing", 13200], ["Books", "books", 1000], ["Travel", "travel", 1300], ["Personal", "personal", 2100], ["Federal Pell Grant", "grant", 5400], ["State Opportunity Grant", "grant", 3200], ["Direct Subsidized Loan", "loan", 3500, "sub"]],
  "Fenwick University": [["Tuition and fees", "tuition", 56800], ["Room and board", "housing", 16400], ["Fenwick Grant", "grant", 31000], ["Federal Pell Grant", "grant", 5400], ["Direct Subsidized Loan", "loan", 3500, "sub"], ["Direct Unsubsidized Loan", "loan", 2000, "unsub"], ["Parent PLUS Loan", "parent", 24000, "plus"]],
  "Quarry Hill Community College": [["Tuition and fees", "tuition", 5200], ["Books and supplies", "books", 1200], ["Transportation", "travel", 1900], ["Personal costs", "personal", 1700], ["Federal Pell Grant", "grant", 7395], ["Quarry Promise Scholarship", "grant", 3000]],
  "Larkmoor College": [["Tuition", "tuition", 38400], ["Fees", "tuition", 1200], ["Housing", "housing", 7700], ["Food", "food", 5600], ["Books", "books", 1000], ["Transportation", "travel", 900], ["Personal", "personal", 1500], ["Larkmoor Award", "ask", 12000], ["Presidential Scholarship", "grant", 9000]],
};
const people: { name: string; note?: string; lang?: "es"; living?: "home"; adviser?: 1; offers: string[]; draft?: string[]; chosen?: string }[] = [
  { name: "Maribel", note: "Mother prefers Spanish. Meeting on Thursday at 4.", lang: "es", offers: ["Tilden Valley College", "Marlow Ridge State", "Fenwick University"] },
  { name: "Deshawn", offers: ["Marlow Ridge State"], draft: ["Larkmoor College"] },
  { name: "Priya", offers: ["Tilden Valley College", "Marlow Ridge State"], chosen: "Marlow Ridge State" },
  { name: "Tomás", lang: "es", living: "home", offers: ["Quarry Hill Community College"] },
  { name: "Ava", offers: ["Tilden Valley College"] }, { name: "Kofi", offers: [], note: "Waiting for two letters." }, { name: "Linh", offers: ["Fenwick University"] },
  { name: "Jonah", offers: [] }, { name: "Samira", living: "home", offers: ["Quarry Hill Community College", "Marlow Ridge State"] },
];
/** Fills a sample workspace. Used by "try it with sample data" and by `npm run seed`. Keep every name made up. */
export function seedSample({ data }: { id: string; data: Scoped }) {
  for (const p of people) {
    const s = data.insert<{ id: string }>("student", { name: p.name, note: p.note ?? "", lang: p.lang ?? "en", living: p.living ?? "campus" });
    for (const [college, done] of [...p.offers.map((c) => [c, true] as const), ...(p.draft ?? []).map((c) => [c, false] as const)]) {
      const o = data.insert<{ id: string }>("offer", { student_id: s.id, college, lines: JSON.stringify(letters[college].map(([name, kind, year, loan]) => ({ name, kind, year, loan: loan ?? null }))), checked_at: done ? new Date().toISOString() : null, checked_by: done ? "Sample adviser" : null });
      if (p.chosen === college) data.update("student", s.id, { chosen_id: o.id });
    }
  }
}
