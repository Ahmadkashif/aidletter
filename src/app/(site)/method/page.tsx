import type { Metadata } from "next";
import { RULES } from "@/engine/rules";
import { usd } from "@/engine/words";
import { LOOK, SCORES } from "@/product/scores";
export const metadata: Metadata = { title: "How often it is right", description: "Two scores on made-up letters written by someone else, with the wrong price said first.", alternates: { canonical: "/method" } };
const parts = [["right", "free", "Right kind and amount"], ["asked", "job", "Marked for a person to look at"], ["listed", "asked", "Listed as not placed"], ["gone", "gone", "Missing without a word"], ["wrong", "wrong", "Wrong and marked as sure"]] as const;
const cls = (c: string) => (c === "free" || c === "job" ? `pen ${c}` : c === "asked" ? "pen left" : c);
export default function Page() {
  return (
    <main className="method">
      <h1>It got one of its last three prices wrong</h1>
      <p>In our second test the reader gave a price of $34,600 for a letter whose real price was $27,500. The letter had one column for living on campus and one for living at home, and the reader added them. So now no price appears, on any page or in any export, until a person has confirmed every line the reader marked.</p>
      <p><b>10 of 10 letters should still be checked by a person.</b></p>
      <h2>Two tests on twenty letters</h2>
      <p>The letters were made up, in twenty layouts, by someone who hadn&apos;t seen the reader. No real college letter was tested. Each time we froze the reader first, ran it once, and the person who wrote the letters scored it.</p>
      {SCORES.map((s) => <section key={s.name} aria-label={s.name}><h3>{s.name}, {s.lines} money lines</h3><div className="tally" aria-hidden="true">{parts.map(([k, c]) => s[k] > 0 && <i key={k} className={cls(c)} style={{ width: `${(100 * s[k]) / s.lines}%` }} />)}</div></section>)}
      <p className="key" aria-hidden="true">{parts.map(([k, c, t]) => <span key={k}><i className={cls(c)} />{t}</span>)}</p>
      <div className="scroll" tabIndex={0} role="region" aria-label="Both scores as numbers"><table><thead><tr><th scope="col">What happened</th>{SCORES.map((s) => <th scope="col" key={s.name}>{s.name}</th>)}</tr></thead><tbody>
        {parts.map(([k, , t]) => <tr key={k}><th scope="row">{t}</th>{SCORES.map((s) => <td key={s.name}>{s[k]} of {s.lines}</td>)}</tr>)}
        <tr><th scope="row">Prices it gave</th>{SCORES.map((s) => <td key={s.name}>{s.given} of {s.priced}, {s.givenWrong ? `${s.givenWrong} of them wrong` : "all right"}</td>)}</tr>
        <tr><th scope="row">Letters with no clear price, where it had to ask</th>{SCORES.map((s) => <td key={s.name}>Asked on {s.must} of {s.must}</td>)}</tr>
      </tbody></table></div>
      <p>The first run used the same letters with two college names and one department name changed since. A TEACH Grant was judged as something to ask about, because it can turn into a loan.</p>
      <h2>A later look by the reviewer</h2>
      <p>This is not a third score, so it is not added to the two above. The person who reviewed aidletter made up {LOOK.letters} new letters and uploaded them through the app. It showed {LOOK.lines} lines. {LOOK.lines - LOOK.wrong} were right or marked for a person. {LOOK.wrong} was wrong and marked as sure: a &quot;Tuition Payment Plan&quot; of $1,200, listed under financial assistance, was counted as tuition. The family would have seen $38,200 instead of $37,000.</p>
      <p>We fixed that afterwards. A cost under an aid heading, or aid under a cost heading, is now marked. Payment plans, deposits, refunds, waivers and amounts due wait until a person says what they are.</p>
      <p>On January 2, 2027 another look with made-up letters found more. Grants that the letter called declined or not eligible were counted as free, a reduction was added instead of taken off, and a total of only the billed costs passed for the whole cost. Now money that isn&apos;t certain for this one year waits for a person, a minus is taken off, and the costs a letter doesn&apos;t show are named.</p>
      <h2>What these scores don&apos;t show</h2>
      <ul className="plain-list"><li>The changes we made after the second score, and after the later looks, have not been scored on new letters.</li><li>Twenty made-up letters can&apos;t cover every layout a college uses.</li><li>A plain number without a $ sign or a comma, or text inside a picture, can still be missed. Read the letter beside the list.</li><li>The reader looks for words such as &quot;declined&quot; or &quot;pending&quot; in a line, beside it, in the heading above it and in its footnote. It doesn&apos;t understand a condition written in a paragraph somewhere else.</li><li>Photos weren&apos;t part of either test. Every line from a photo is marked for you to confirm.</li></ul>
      <h2>How the price is worked out</h2>
      <p>The year&apos;s costs less the money that is never paid back. Loans and pay from a job are shown after the price and never taken off it. When a letter gives a full cost of attendance that is higher than its lines, we use that. When a cost is missing we name it, and that college is never called the cheapest. A &quot;total cost&quot; counts as the whole cost only when the letter calls it the cost of attendance, or shows every cost beside it.</p>
      <h2>Federal numbers we check against</h2>
      <p>For {RULES.aidYear}. A line over a limit gets a warning. On {RULES.checked} we read the first source below in full. The other two we could check only through search results, so compare them before you rely on a warning.</p>
      <div className="scroll" tabIndex={0} role="region" aria-label="Federal limits"><table><thead><tr><th scope="col">Student&apos;s Direct Loans for the year</th><th scope="col">Dependent</th><th scope="col">Independent</th></tr></thead><tbody>{["First year", "Second year", "Third year", "Fourth year"].map((y, i) => <tr key={y}><th scope="row">{y}</th><td>{usd(RULES.direct.dependent[i])}</td><td>{usd(RULES.direct.independent[i])}</td></tr>)}<tr><th scope="row">Parent PLUS, all parents together</th><td>{usd(RULES.plus.year)} a year, {usd(RULES.plus.total)} in all</td><td>Not offered</td></tr><tr><th scope="row">Pell Grant, the most for the year</th><td>{usd(RULES.pell.most)}</td><td>{usd(RULES.pell.most)}</td></tr></tbody></table></div>
      <ul className="plain-list">{RULES.sources.map((s) => <li key={s.url}><a href={s.url}>{s.name}</a></li>)}</ul>
    </main>
  );
}
