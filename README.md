# aidletter

For advisers who help high school seniors choose a college. Drop in a college's aid letter as a PDF or a photo. aidletter marks what is free, what is a loan and what has to be worked for. You confirm the lines, and it shows the year's price for each college side by side and makes a page for the family, in English or Spanish.

It explains a letter. It never says which college to pick or how much to borrow.

![Checking a made-up letter](docs/screenshots/check.png)

## Run it
Needs Node 24 or newer.

```sh
npm ci
npm run dev          # http://127.0.0.1:5205
```

The database is made on first start. "Open the sample caseload" on the home page opens nine made-up students without an account. `npm run seed` makes a sample account you can sign in to.

For production: copy `.env.example` to `.env`, fill in what you need, then run `npm run build && npm start`, or `docker compose up --build`. `GET /api/health` answers 200 when the app and database work.

| Without this | What happens |
|---|---|
| `SMTP_URL` | Messages stay in an outbox: `npm run outbox` |
| Stripe keys | Everyone is on the free trial, and no payment page is shown |
| `CONTACT_EMAIL` | Messages from the contact page go to the outbox |

## Where the letter goes
Nowhere. PDFs and photos are read in the browser with pdf.js and Tesseract, served from the app's own address. Only a first name, the college and the lines are saved. A browser test watches every request.

## How often is it right?
In the second test, one of the three prices it gave was wrong: $34,600 where the answer was $27,500. Since then no price appears until a person has confirmed every line the reader marked. Later the reviewer uploaded six more made-up letters, 52 lines. One line was wrong and marked as sure, a payment plan counted as tuition, and it was fixed afterwards. On January 2, 2027 four more letters showed that declined grants were counted as free, a reduction was added, and a total of billed costs passed for the whole cost. That is fixed too. **10 of 10 letters should still be checked by a person.**

| | First ten letters | Second ten letters |
|---|---|---|
| Money lines | 92 | 87 |
| Right kind and amount | 69 | 70 |
| Marked for a person to look at | 6 | 4 |
| Listed as not placed | 0 | 12 |
| Missing without a word | 15 | 1 |
| Wrong and marked as sure | 2 | 0 |
| Prices given, and wrong | 3, none wrong | 3, one wrong |

The letters were made up by someone who hadn't seen the reader. **The colleges and amounts are invented**, in the tests, the practice letters and the sample. The first run used the same letters with two college names and one department name changed since. The fixes made after the second score have not been scored on new letters. A plain number without a $ sign or comma, or text inside a picture, can still be missed. Details: `study/README.md`.

## Tests
```sh
npm run typecheck
npm test                       # reader, prices, API, isolation between programs
npx playwright install chromium
npm run test:e2e               # laptop and phone, with accessibility checks. PW_CHANNEL=chrome uses installed Chrome
```

## Where things are
| Folder | What |
|---|---|
| `src/engine` | The reader, the kinds of money, the price, the words in two languages, the federal limits. Plain TypeScript, no framework |
| `src/product`, `src/client`, `src/app` | Screens and API |
| `src/server` | Accounts, workspaces, plans, mail |
| `migrations` | Database changes, run on start |
| `study` | Practice letters, test letters and both scores |
| `tools` | Copies the PDF and photo readers into `public/reader`, and makes the sample letters |
| `brand` | Logo and colours |

Federal loan and Pell amounts change. They are in `src/engine/rules.ts` with the day they were checked. Look at them every spring.

## Backup and restore
`npm run backup` copies the database, files and secret to `backups/<time>`. It is safe while the app runs. To restore, stop the app, put those files in `DATA_DIR`, and start it again. Test a restore before you have customers.

See `STATUS.md` for what is proven and what isn't, `docs/PRODUCT.md`, `docs/MARKET.md` and `DATA_LICENSES.md`.

## Licence

Copyright (c) 2026 Ahmad Kashif. AGPL-3.0, see `LICENSE`: if you host a changed version for others, you must share your changes. Fonts, data and packages by others keep their own licences, listed in `DATA_LICENSES.md`.
