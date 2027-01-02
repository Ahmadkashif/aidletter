import type { Kind } from "../engine/kinds.ts";
import { compare, fourYears, type Item, type Price, type Student } from "../engine/price.ts";
import { costWords, type Lang, say, usd } from "../engine/words.ts";
import { Bar, kindWords, widest } from "./bar.tsx";

const words = {
  en: {
    title: (n: string, many: boolean) => (many ? `${n}'s college offers, side by side` : `${n}'s college offer`), lead: "The price is what you pay or borrow for one year. It is the costs less the money you never pay back.",
    price: "Price for the year", part: (c: string) => `Without ${c}, which the letter leaves out`, unsaid: (c: string) => `If that includes ${c}. The letter doesn't say`, none: "No price yet", cost: "What the year costs", free: "Free money. You don't pay it back", repay: "Loans. You pay these back, with interest", job: "Pay from a campus job. It isn't taken off the bill", left: "What is still to find after all of that", leftPart: "What is still to find, before the costs the letter leaves out",
    owed: (y: number, n: string) => `If every year were like this one, the student would owe about ${n} after ${y} years, before interest.`, know: "Good to know", choice: "The lowest price isn't always the best college for you. This page shows the money. The choice is yours.", by: (a: string, p: string, d: string) => `Prepared by ${a}, ${p}, ${d}, from the letters the colleges sent. It is not from the colleges. Only their aid offices can confirm an amount.`,
  },
  es: {
    title: (n: string, many: boolean) => (many ? `Las ofertas universitarias de ${n}, lado a lado` : `La oferta universitaria de ${n}`), lead: "El precio es lo que ustedes pagan o piden prestado por un año. Son los costos menos el dinero que nunca se devuelve.",
    price: "Precio del año", part: (c: string) => `Sin ${c}, que la carta no incluye`, unsaid: (c: string) => `Si eso incluye ${c}. La carta no lo dice`, none: "Todavía sin precio", cost: "Lo que cuesta el año", free: "Dinero gratis. No se devuelve", repay: "Préstamos. Se devuelven, con intereses", job: "Sueldo de un trabajo en la universidad. No se descuenta de la cuenta", left: "Lo que falta por cubrir después de todo eso", leftPart: "Lo que falta por cubrir, sin contar los costos que la carta no incluye",
    owed: (y: number, n: string) => `Si todos los años fueran como este, el estudiante debería unos ${n} después de ${y} años, sin contar intereses.`, know: "Conviene saber", choice: "El precio más bajo no siempre es la mejor universidad para usted. Esta página muestra el dinero. La decisión es suya.", by: (a: string, p: string, d: string) => `Preparado por ${a}, ${p}, ${d}, con las cartas que enviaron las universidades. No viene de las universidades. Solo sus oficinas de ayuda financiera pueden confirmar una cantidad.`,
  },
} as const;
export type FamilyOffer = { id: string; college: string; lines: Item[]; price: Price };
const cost: Kind[] = ["tuition", "housing", "food", "books", "travel", "personal"];

/** The letter's own name for its one amount of costs. */
const offerTotal = (lines: Item[]) => lines.filter((l) => l.kind === "coa").sort((a, b) => b.year - a.year)[0]?.name;
/** One sheet a family can read at the kitchen table. */
export function FamilyPage({ lang, name, program, adviser, student, offers, day, level = 1 }: { level?: 1 | 3;  lang: Lang; name: string; program: string; adviser: string; student: Student; offers: FamilyOffer[]; day: string }) {
  const [H1, H2, H3] = level === 1 ? (["h1", "h2", "h3"] as const) : (["h3", "h4", "h5"] as const), w = words[lang], byId = new Map(offers.map((o) => [o.id, o])), { order } = compare(offers), most = widest(offers.map((o) => o.price));
  const list = (lines: Item[]) => <ul>{lines.map((l, i) => <li key={i}><span lang="en">{l.name}</span> <b>{usd(l.year)}</b></li>)}</ul>;
  return (
    <article className="family" lang={lang}>
      <H1 className="f1">{w.title(name, offers.length > 1)}</H1><p>{w.lead}</p>
      {order.map(({ id, college, price: p }) => {
        const lines = byId.get(id)!.lines.filter((l) => l.year !== 0), of = (...k: Kind[]) => lines.filter((l) => k.includes(l.kind)), y = fourYears(p, student);
        return (
          <section key={id}>
            <div className="offer-head"><H2 className="f2">{college}</H2><p className="price"><b>{p.price === null ? w.none : usd(p.price)}</b> {p.price !== null && (p.whole ? w.price : (p.unsaid ? w.unsaid : w.part)(costWords(p.missing, lang)))}</p></div>
            <Bar price={p} most={most} lang={lang} />
            <div className="parts">
              <div><H3 className="f3">{w.cost}: {usd(p.cost)}</H3>{p.costFrom === "lines" ? list(of(...cost)) : <p>{p.unsaid ? <span lang="en">{offerTotal(byId.get(id)!.lines)}</span> : kindWords[lang].coa}</p>}</div>
              {p.grants > 0 && <div><H3 className="f3"><span className="pen free">{w.free}: {usd(p.grants)}</span></H3>{list(of("grant"))}</div>}
              {p.loans + p.parent > 0 && <div><H3 className="f3"><span className="pen repay">{w.repay}: {usd(p.loans + p.parent)}</span></H3>{list(of("loan", "parent"))}</div>}
              {p.work > 0 && <div><H3 className="f3"><span className="pen job">{w.job}: {usd(p.work)}</span></H3>{list(of("work"))}</div>}
              {p.price !== null && p.price - p.loans - p.parent - p.work > 0 && <div><H3 className="f3">{p.missing.length && !p.unsaid ? w.leftPart : w.left}: {usd(p.price - p.loans - p.parent - p.work)}</H3></div>}
            </div>
            {(p.notes.length > 0 || p.loans > 0) && <><H3 className="f3">{w.know}</H3><ul className="notes">{p.notes.map((n) => <li key={JSON.stringify(n)}>{say(n, lang)}</li>)}{p.loans > 0 && y.years > 1 && <li>{w.owed(y.years, usd(y.owed))}</li>}</ul></>}
          </section>
        );
      })}
      <p className="choice"><b>{w.choice}</b></p>
      <p className="quiet">{w.by(adviser, program, new Date(`${day}T12:00:00Z`).toLocaleDateString(lang === "es" ? "es-US" : "en-US", { dateStyle: "long", timeZone: "UTC" }))}</p>
    </article>
  );
}
