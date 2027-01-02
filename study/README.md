# How the reader was tested

Every college, student, letter and amount here is made up. No real college letter was used.

| Folder | What |
|---|---|
| `by-hand.md` | Three letters worked out by hand before the reader was finished. The program must give these answers |
| `practice/` | 22 letters in 22 layouts that we built the reader on. `answers.json` has the right lines. A good result here proves little, because we saw them |
| `test/` | The first ten test letters, by someone who hadn't seen the reader. Two college names and one department name were changed after the first run |
| `test2/` | Ten more, by the same person |
| `frozen.txt` | Fingerprints of the reader's files before each run |
| `results/` | Both scores as the writer of the letters gave them, and the reader's output in the second run |

The first run used the same letters with two college names and one department name changed since. Its output isn't here, because it holds the earlier names. A run on the reissued letters is not the first score.

The reader changed after the second score, and those changes have not been scored on new letters.

Later the reviewer uploaded six made-up letters of their own through the app. This is a look, not a third score. Of 52 lines shown, 51 were right or marked, and 1 was wrong and marked as sure: a "Tuition Payment Plan" under "Financial Assistance" was counted as tuition. That was fixed afterwards. The letter is `look/payment-plan.pdf`, and it is a test now.

On January 2, 2027 a second look with four made-up letters found three more kinds of fault: declined grants counted as free, a reduction added, and a total of billed costs taken for the whole cost. They are fixed, and `tests/unit/certain.test.ts` holds them. The amounts read from all letters in this folder stayed the same. More lines are now marked for a person. There is no new score.

```sh
node study/run.ts study/test2 out.json           # reads the letters in study/test2
node study/run.ts study/practice out.json && node study/score.ts out.json
```
