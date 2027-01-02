# Status

aidletter, first version. Checked January 2, 2027. Port 5205.

## Tests
- Unit and API: 362 passed, on January 2, 2027.
- Browser: 30 passed, 15 journeys on laptop and phone, against a production build.
- `npm audit`: 0 known problems.
- A backup was restored into an empty folder, and an account in it could sign in and see its student.
- The Docker image was built and run on one computer. The health check, the photo reader's files and the sample worked.

## What must be true
| # | Criterion (full text in `docs/PRODUCT.md`) | State | Proof |
|---|---|---|---|
| 1 | Every money line is read right or put in front of a person | **Not fully met** | Second score: 86 of 87 lines were right, marked or listed, and one was missing. One of three prices was wrong. `study/results/second-score.md`. Later fixes have no new score |
| 2 | No price until every marked line is confirmed | Met | The server refuses it (`tests/api/letters.test.ts`). A browser test saves a half-checked letter and finds no price in the app, the family page or the spreadsheet |
| 3 | Loans and work are never taken off the price. Only money that is certain for this one year is free | Met on made-up letters | `tests/unit/by-hand.test.ts`, `tests/unit/certain.test.ts`, browser test with a declined grant and a reduction |
| 4 | Fall and spring, three terms, totals first or last | Met on made-up letters | `tests/unit/practice.test.ts`, 22 layouts |
| 5 | A letter that leaves out a cost is never called cheaper | Met | Unit, API and browser tests, also for the student list and for a letter with only a "Total cost" |
| 6 | Federal limits by year in school, with source and date | Met, with a check for the owner | `src/engine/rules.ts`. Two of the three sources were read through search results only |
| 7 | The file is never sent | Met | Browser tests watch every request for a PDF and check what is sent for a photo |
| 8 | Nothing counts until a person has confirmed the letter | Met | API and browser tests |
| 9 | Family page in English and Spanish, screen and paper | Met | Browser test. The text of a printed PDF in each language was read back. The Spanish was not read by a translator |
| 10 | An adviser sees their own students, programs never see each other | Met | `tests/api/isolation.test.ts`, `letters.test.ts`, browser test with an invited adviser |
| 11 | Export, deletion, plan limits, no payment without keys | Met | `tests/api/accounts.test.ts`, `plans.test.ts` |
| 12 | 360 px and laptop, keyboard, no accessibility faults | Met | axe WCAG 2.1 AA on every page, sideways scroll check, a letter typed in and confirmed by keyboard |

## Not proven
- **No real college letter was tested.** Every letter, college and amount here is made up.
- The fixes after the second score, and after the later looks, have not been scored on new letters. In that look the reviewer uploaded six made-up letters: of 52 lines, 1 was wrong and marked as sure (a payment plan counted as tuition). It is fixed and tested.
- The reader finds "declined", "pending", "up to", "for four years" and words like them in a line, beside or just under it, in the heading above and in its footnote. A condition in a paragraph somewhere else isn't seen. Words it has never met are marked only behind the name of a gift or in brackets, not in front of the name.
- A letter that was confirmed before January 2, 2027 keeps its lines. If a grant in it says declined, conditional or several years, the page now says so beside the price.
- A cost word right under the title of an aid letter, with no heading between, is still taken as a cost.
- A plain number without a $ sign or a comma, or text inside a picture, can still be missed. A person who confirms a wrong line gets a wrong price. Lines the reader was sure of are shown but don't need their own confirmation.
- Photos: tested on one made-up photo. A real phone was not used, and only Chrome was tested.
- No adviser and no family has used it.
- Stripe: tests use a stand-in. No real payment was made.
- Mail: messages go to the outbox. No mail server was tried.

## Needs a lawyer
`src/app/(site)/privacy/page.tsx` and `src/app/(site)/terms/page.tsx` are drafts and say so in the code. First names and aid amounts of students may fall under FERPA and state student privacy laws. A school district may want a signed agreement.

## The owner must supply
Web address, hosting, mail server, contact address, Stripe keys and three prices ($29, $119 and $349 a month), a lawyer's review, a Spanish reader, a look at the two federal pages named in `docs/MARKET.md`, and two or three programs willing to try it.

## Speed
Lighthouse on the production build, on one busy computer. Accessibility, best practices and search: 100 on home, how it works and pricing. Performance: home 90 on mobile and 100 on desktop, how it works 97 and 100, pricing 96 and 100. The home page sends 231 KB on a phone and 249 KB on a laptop. The photo reader's files (about 7 MB, before packing) load only when someone opens a photo or a letter with a picture in it.

## Choices in the code
- No links for people without an account. The adviser hands the family page over. `src/product/shares.ts` is empty on purpose.
- Letters are not stored, so a saved letter can't be shown again.
- Deleting a student also takes their name and amounts out of the history.
- `tests/api/isolation.test.ts` uses this product's own students table.
