import type { Metadata } from "next";
import Link from "next/link";
import { product } from "@config";
export const metadata: Metadata = { title: "Pricing", description: "$29 a month for one adviser, $119 for a program, $349 for a network. 30 days free, no card.", alternates: { canonical: "/pricing" } };
const WHO: Record<string, string> = { adviser: "You advise on your own.", program: "One program and its advisers.", network: "Several sites or schools under one director." };
export default function Page() {
  return (
    <main className="prices">
      <div className="prices-head"><h1>A price for the program, never for the family</h1><p>Every plan does everything. They differ only in size.</p><h2>Free for 30 days</h2><p>With room for {product.trial.limits.students} students and {product.trial.limits.members} people. We don&apos;t ask for a card.</p><p><Link className="button" href="/sign-up">Create account</Link></p><h2>If you stop after May</h2><p>You can still read, export and delete everything. You just can&apos;t add students or letters until you choose a plan again.</p></div>
      <div className="plans">{product.plans.map((p) => <section key={p.id} aria-labelledby={`p-${p.id}`}><p className="amount"><b>${p.monthly}</b> a month</p><h2 id={`p-${p.id}`}>{p.name}</h2><p>{WHO[p.id]}</p><p>Up to {p.limits.students.toLocaleString("en-US")} students and {p.limits.members === 1 ? "one person" : `${p.limits.members} people`}</p></section>)}<p>More than {product.plans[2].limits.students.toLocaleString("en-US")} students? <Link href="/contact">Write to us</Link> with the number of students and advisers.</p></div>
    </main>
  );
}
