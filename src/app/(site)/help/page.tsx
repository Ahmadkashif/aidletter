import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "Help", description: "Answers about letters, photos, prices, family pages and advisers in aidletter.", alternates: { canonical: "/help" } };
const Q: [string, [string, string][]][] = [
  ["Letters", [
    ["Which files can I use?", "PDFs, screenshots, and photos in JPEG, PNG or WebP. Up to 8 pages for one letter. If a phone saves HEIC and your browser can't open it, take a screenshot of the photo."],
    ["The photo gave wrong amounts.", "Put the letter flat in good light and take the photo straight from above. Then read every amount yourself, because all lines from a photo need your confirmation. Or choose Type it in instead."],
    ["What are the amounts you didn't place?", "Money on the letter that the reader couldn't name, such as last year's cost. Say what each one is. If it isn't part of this year's offer, choose Not a price or aid."],
    ["Why does it ask about a payment plan, a deposit or a waiver?", "These can look like a cost or like aid. A payment plan only spreads the bill, and a deposit usually counts toward it, so choose Not a price or aid. A tuition waiver may be free money. Ask the college if the letter doesn't say."],
    ["Why does it ask about a scholarship?", "Its words say the money isn't certain for this one year: declined, not eligible, pending, up to, if you live on campus, or for four years. Type the amount that is sure for this year and choose Free money, or choose Not a price or aid. If the reader doesn't know a word beside the name, it marks the line for you to read."],
    ["A line takes money off.", "It is kept with a minus, such as -2,000, and comes off the free money. If a letter takes its grants off the costs, a minus there is normal, and they still count as grants."],
    ["The letter has two columns, for living on campus and at home.", "Pick the student's column on one line and the others are filled in to match. Then confirm each line."],
    ["Can I see the letter again later?", "No. We never had it. The lines you saved are there, and the letter is still wherever you kept it."],
  ]],
  ["Prices", [
    ["Why is there no price?", "A marked line isn't confirmed, an amount has no place, a line could be free money or a loan, or the letter doesn't give the tuition. The page says which."],
    ["Why does it say that costs may be missing when the letter has a total?", "A cost of attendance has to include housing, food, books, transportation and personal costs. A line called Total cost can be only what the college bills. So the page names what the letter doesn't show, and that college is never called the cheapest. Ask the aid office. If they say that it is the full cost of attendance, give the line that name."],
    ["Why aren't loans taken off?", "Because someone has to pay them back. They are shown right after the price, with what a campus job would pay."],
    ["The letter shows amounts for one semester.", "The reader looks for that and doubles them, and marks each line for you to check. The amount you confirm must be for the whole year."],
    ["Does it say which college to choose?", "No. It shows what each would cost and what to ask. The student and the family decide."],
    ["Will the price be the same next year?", "Nobody knows that yet. Ask the college if each scholarship renews and what the student must do to keep it."],
  ]],
  ["Families and your team", [
    ["Can parents log in?", "No. You print the page or save it as a PDF from the print window, and give it to them yourself."],
    ["Who checked the Spanish?", "The words were written by us and have not been read by a certified translator. If something sounds wrong, please write to us."],
    ["Who sees which student?", "An adviser sees only their own students. An owner sees all, and can give a student to another adviser on the student's page."],
    ["An adviser leaves.", "Remove them on the Program page. They lose access at once. Their students stay, and the owner gives them to someone else."],
    ["Can I take everything out?", "Yes. The student list downloads as a spreadsheet. An owner can download the whole program from the Program page."],
  ]],
];
export default function Page() {
  return (
    <main className="help"><div className="help-head"><h1>Help</h1><p>Something else? <Link href="/contact">Write to us</Link>.</p><nav aria-label="Topics">{Q.map(([t], i) => <a key={t} href={`#h${i}`}>{t}</a>)}</nav></div>
      <div>{Q.map(([t, qs], i) => <section key={t} id={`h${i}`}><h2>{t}</h2>{qs.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>)}</div></main>
  );
}
