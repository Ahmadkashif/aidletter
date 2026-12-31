import type { Metadata } from "next";
import Link from "next/link";
export const metadata: Metadata = { title: "How it works", description: "From a pile of aid letters to prices a family can read, in five steps.", alternates: { canonical: "/how-it-works" } };
const steps: [string, string, string, string][] = [
  ["Add your students", "Paste first names, one on each line. The list groups them by who needs you next.", "list", "A caseload of made-up students in groups: letters to check, money still missing, ready to compare"],
  ["Drop in a letter", "A PDF, a screenshot or a photo. It is read in your browser and not sent anywhere. You can type a letter in too.", "check", "A made-up letter with its lines marked in green, pink and yellow, beside the list of lines"],
  ["Check what it marked", "Lines it isn't sure of come first, with the piece of the letter they came from. Amounts it couldn't place are listed too. Confirm each one, and the price appears.", "lines", "Marked lines, each with a strip of the letter above it and a button to confirm"],
  ["Put the colleges side by side", "Same scale, same rules. If a letter leaves out housing or books, it says so and doesn't call that college cheaper. Questions for the aid office are drafted for you.", "compare", "Three made-up colleges compared: free money, loans, pay from a job and what is still to find"],
  ["Give the family a page", "Every college on the same scale, in English or Spanish. Print it, or save it as a PDF and send it yourself.", "family", "The page for a family in Spanish, with prices for three made-up colleges"],
];
export default function Page() {
  return <main className="steps"><h1>From a pile of letters to clear prices</h1><ol>{steps.map(([t, d, img, alt]) => <li key={img}><div><h2>{t}</h2><p>{d}</p></div>{/* eslint-disable-next-line @next/next/no-img-element */}<img src={`/shots/${img}.webp`} width={1200} height={750} loading="lazy" alt={alt} /></li>)}</ol><p className="choices"><Link className="button" href="/sign-up">Create account</Link><Link href="/method">How often the reader is right</Link></p></main>;
}
