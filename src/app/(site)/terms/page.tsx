import type { Metadata } from "next";
import Link from "next/link";
/* DRAFT. A lawyer must read this page before launch. */
export const metadata: Metadata = { title: "Terms", description: "The agreement between aidletter and the programs that use it.", alternates: { canonical: "/terms" } };
export default function Page() {
  return (
    <main className="words page">
      <h1>Terms</h1>
      <h2>Who this is for</h2><p>Adults who help students with college, and the programs and schools they work for. The program holds the account.</p>
      <h2>What you agree to do</h2>
      <ul><li>Have the student&apos;s permission, or a parent&apos;s where the law asks for it, to work with their letters.</li><li>Read each letter yourself and confirm its lines before you use a price.</li><li>Give a student only to an adviser who works with them.</li><li>Read a family page before you hand it over.</li></ul>
      <h2>What the prices mean</h2><p>They are worked out from the lines you confirm. The reader can make mistakes, and a college can change its offer. Only the college&apos;s aid office can confirm an amount. aidletter doesn&apos;t give financial or legal advice, and doesn&apos;t say which college to choose or how much to borrow.</p>
      <h2>No ties</h2><p>We take no money from colleges or lenders. We are not part of the Department of Education.</p>
      <h2>Paying</h2><p>Plans are paid by the month and renew until you cancel. When a trial or plan ends you can still read, export and delete your data.</p>
      <h2>Your work stays yours</h2><p>Names, notes and lines belong to you. We store them only to run the service. See the <Link href="/privacy">privacy page</Link>.</p>
      <h2>Ending</h2><p>You can delete your program at any time. We may close an account that breaks these terms, after telling you why.</p>
      <h2>Our responsibility</h2><p>We work to keep the service running and your data safe, but we can&apos;t promise it will never stop or make a mistake. Nothing here takes away rights the law gives you.</p>
    </main>
  );
}
