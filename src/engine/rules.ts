/** Federal numbers with the day each was checked. Change them here and nowhere else. */
export const RULES = {
  checked: "2026-12-31",
  aidYear: "2026-27",
  /** Direct Subsidized and Unsubsidized together, by year in school. 34 CFR 685.203. */
  direct: { dependent: [5500, 6500, 7500, 7500], independent: [9500, 10500, 12500, 12500], total: { dependent: 31000, independent: 57500 } },
  /** The part of the yearly amount that may be subsidized. */
  subsidized: [3500, 4500, 5500, 5500],
  /** All parents together, for each dependent student, from July 1, 2026. 34 CFR 685.203(f) and (g), Federal Register 2026-08556. */
  plus: { year: 20000, total: 65000 },
  pell: { least: 740, most: 7395 },
  sources: [
    { name: "Federal Register, May 1, 2026, document 2026-08556 (loan limits)", url: "https://www.govinfo.gov/content/pkg/FR-2026-05-01/html/2026-08556.htm" },
    { name: "Federal Student Aid Handbook, volume 8, chapter 4 (yearly loan amounts)", url: "https://fsapartners.ed.gov/knowledge-center/fsa-handbook" },
    { name: "Department of Education letter GEN-26-01, January 30, 2026 (Pell Grant)", url: "https://fsapartners.ed.gov/knowledge-center/library/dear-colleague-letters/2026-01-30/2026-27-federal-pell-grant-maximum-and-minimum-award-amounts" },
  ],
} as const;
