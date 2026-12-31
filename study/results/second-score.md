# Second score, December 31, 2026

One of the three prices the reader gave was wrong. For letter 13 it said $34,600, and the answer is $27,500. The letter had one column for living on campus and one for living at home, and the reader added them.

Ten new made-up letters in ten new layouts, written by the same person as the first ten. No real college letter was tested. The reader was frozen first (second list in `../frozen.txt`) and run once. The writer scored the output (`test2.json`).

| 87 money lines | |
|---|---|
| Right kind and right amount for the year | 70 |
| Wrong, and marked as sure | 0 |
| Undecided or wrong, and marked for a person to look at | 4 |
| Not placed, and listed for a person | 12 |
| Missing | **1** (the list had its words with an award code as the amount) |

Prices: eight letters have one. The reader gave three, two right and one wrong, and asked first on five. On the two letters where it had to ask, it asked.

## What changed after this score

- No price is shown until a person has confirmed every marked line.
- Amounts are added only under headings that are terms, such as fall and spring. Under any other headings a person picks the column.
- A plain number from 1900 to 2099 beside the name of a cost or an award counts as an amount.
- "Each year" beats "over four years" in the same sentence.
- A picture on a PDF page that also has text is read the way a photo is, and then every line on the letter is marked.

These fixes have not been scored on new letters. A plain number without a $ sign or a comma, or text inside a picture, can still be missed.
