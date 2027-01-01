import type { Metadata } from "next";
import Link from "next/link";
/* DRAFT. A lawyer must read this page before launch, with FERPA and state student privacy laws in mind. */
export const metadata: Metadata = { title: "Privacy", description: "What aidletter keeps about students and advisers, who sees it, and how to delete it.", alternates: { canonical: "/privacy" } };
export default function Page() {
  return (
    <main className="words page">
      <h1>Privacy</h1>
      <p>An aid letter says a lot about a family&apos;s money, so we keep as little of it as we can.</p>
      <h2>The letter itself</h2><p>It is opened and read inside your browser. The file, its picture and the words we don&apos;t need are never sent to us.</p>
      <h2>About a student</h2>
      <ul><li>A first name or nickname, and a note if you write one.</li><li>The year of college, dependent or independent, and living at home or not.</li><li>For each letter: the college, and the lines you saved with their amounts.</li><li>Which college they chose, if you mark it.</li></ul>
      <p>We don&apos;t ask for a surname, birthday, address, student number, income or aid index. Please don&apos;t type them in.</p>
      <h2>About you</h2>
      <ul><li>Your name, email address and a scrambled password.</li><li>A history of who changed what in your program.</li><li>If you pay, our payment company handles the card. We never see its number.</li></ul>
      <h2>Who sees it</h2><p>An adviser sees the students given to them. An owner of the program sees all. Other programs see nothing. There are no public links to a student. We look only when you ask us for help, or when the law makes us.</p>
      <h2>What we use it for</h2><p>To show you the lists and pages, and to keep the service safe. No advertising, no tracking by other companies, no sale of data, nothing to colleges or lenders, and no training of models with it.</p>
      <h2>Cookies</h2><p>One, to keep you signed in.</p>
      <h2>How long</h2>
      <ul><li>Until you delete the letter, the student or the program. Once a letter is confirmed, only an owner can delete it or the student. Deleting a student deletes their letters and takes their name and amounts out of the history. Only if another student has the same name do those history lines stay.</li><li>Sample caseloads: 24 hours.</li><li>Backups are replaced on a schedule, so deleted data leaves them later.</li></ul>
      <h2>Your rights</h2><p>You can see, correct, download and delete your data in the app. A student or parent should ask the program first. If that doesn&apos;t help, <Link href="/contact">write to us</Link>.</p>
    </main>
  );
}
