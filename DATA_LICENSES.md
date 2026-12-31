# Data, fonts and code we use

| What | Where | Licence | Notes |
|---|---|---|---|
| Yearly federal loan limits and Pell Grant amounts | `src/engine/rules.ts` | Facts from US government pages, linked there | Two of the pages were read through search results only. See `STATUS.md` |
| Bricolage Grotesque font | `public/fonts/` | SIL Open Font License 1.1 | Full text in `public/fonts/OFL.txt` |
| pdf.js worker | Copied from its package into `public/reader/` on build | Apache License 2.0 | Licence copied beside it as `LICENSE-pdfjs.txt` |
| Tesseract.js, its core, and the English reading data | Copied into `public/reader/` on build | Apache License 2.0 | Licence copied beside them as `LICENSE-tesseract.txt` |
| Letters, colleges, students and amounts in samples, tests, study and pictures | `public/samples/`, `study/`, `src/product/seed.ts`, `tests/` | Made up for this product | Any likeness to a real college is by chance |

No letter, logo or text from a real college is in this repository.

**Code packages.** Production packages are listed with their licences in `package-lock.json`: MIT, MIT-0, 0BSD, ISC, BSD-2-Clause, BSD-3-Clause, Apache-2.0, MPL-2.0 (lightningcss), LGPL-3.0-or-later (the libvips library inside sharp, used unchanged), OFL-1.1 (the font) and CC-BY-4.0 (caniuse-lite data). No package is limited to non-commercial use.
