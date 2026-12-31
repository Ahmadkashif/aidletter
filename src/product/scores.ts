/** Two scores on letters written by somebody else. The files are in study/results. */
export const SCORES = [
  { name: "First ten letters", lines: 92, right: 69, asked: 6, listed: 0, gone: 15, wrong: 2, priced: 7, given: 3, givenWrong: 0, must: 3 },
  { name: "Second ten letters", lines: 87, right: 70, asked: 4, listed: 12, gone: 1, wrong: 0, priced: 8, given: 3, givenWrong: 1, must: 2 },
] as const;
/** Not a score like the two above: the reviewer of this product uploaded six letters of their own. The one mistake was fixed afterwards. */
export const LOOK = { letters: 6, lines: 52, wrong: 1 } as const;
