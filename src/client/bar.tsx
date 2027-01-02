import { KINDS, type Kind } from "../engine/kinds.ts";
import type { Price } from "../engine/price.ts";
import { type Lang, usd } from "../engine/words.ts";

/** Which pen marks a line. */
export const pen = (k: Kind) => (k === "grant" ? "free" : k === "loan" || k === "parent" ? "repay" : k === "work" ? "job" : k === "ask" ? "ask" : k === "skip" || k === "total" || k === "coa" || k === "family" ? "none" : "cost");
export const kindWords: Record<Lang, Record<Kind, string>> = {
  en: KINDS,
  es: { ask: "La carta no lo dice", grant: "Dinero gratis", loan: "Préstamo que paga el estudiante", parent: "Préstamo que paga un padre o una madre", work: "Sueldo de un trabajo en la universidad", tuition: "Matrícula y cuotas", housing: "Vivienda", food: "Comida", books: "Libros y materiales", travel: "Transporte", personal: "Gastos personales y otros", coa: "Costo total del año", total: "Otro total de la carta", family: "Lo que se espera que pague la familia", skip: "No es un costo ni una ayuda" },
};
const names = { en: { free: "Free money", repay: "Loans to pay back", job: "Pay from a job", left: "Still to find", part: "Still to find, before the costs left out" }, es: { free: "Dinero gratis", repay: "Préstamos que hay que pagar", job: "Sueldo de un trabajo", left: "Falta por cubrir", part: "Falta por cubrir, sin los costos que no están en la carta" } };

/** One year's cost as a bar, to the same scale as the bars beside it. */
export function Bar({ price: p, most, lang = "en" }: { price: Price; most: number; lang?: Lang }) {
  const w = names[lang], loans = p.loans + p.parent, left = p.cost - p.grants - loans - p.work;
  const parts = ([["free", w.free, p.grants], ["repay", w.repay, loans], ["job", w.job, p.work], ["left", p.missing.length && !p.unsaid ? w.part : w.left, left]] as const).filter(([, , n]) => n > 0);
  return (
    <div className="bar">
      <div className="bar-in" aria-hidden="true">{parts.map(([k, , n]) => <i key={k} className={`pen ${k}`} style={{ width: `${(100 * n) / Math.max(most, 1)}%` }} />)}</div>
      <ul className="bar-key">{parts.map(([k, t, n]) => <li key={k}><i className={`pen ${k}`} aria-hidden="true" />{t} <b>{usd(n)}</b></li>)}</ul>
    </div>
  );
}
/** The widest bar any of these needs. */
export const widest = (all: Price[]) => Math.max(1, ...all.map((p) => Math.max(p.cost, p.grants + p.loans + p.parent + p.work)));
