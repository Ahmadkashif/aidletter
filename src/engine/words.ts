import type { Kind } from "./kinds.ts";
import type { Note } from "./price.ts";

export type Lang = "en" | "es";
export const usd = (n: number) => `${n < 0 ? "-" : ""}$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
const cost: Record<Lang, Partial<Record<Kind, string>>> = {
  en: { tuition: "tuition and fees", housing: "housing", food: "food", books: "books", travel: "transportation", personal: "personal costs" },
  es: { tuition: "matrícula y cuotas", housing: "vivienda", food: "comida", books: "libros", travel: "transporte", personal: "gastos personales" },
};
export const list = (parts: string[], lang: Lang) => {
  if (parts.length < 2) return parts.join("");
  const last = parts.at(-1)!, and = lang === "en" ? "and" : /^h?i/i.test(last) ? "e" : "y";
  return `${parts.slice(0, -1).join(", ")} ${and} ${last}`;
};
export const costWords = (k: Kind[], lang: Lang) => list(k.map((x) => cost[lang][x] ?? x), lang);

/** One finding in plain words, for the adviser or the family. */
export function say(n: Note, lang: Lang = "en"): string {
  const es = lang === "es";
  switch (n.is) {
    case "unsaid": return es ? `La carta da una sola cantidad para los costos, "${n.name}", y no dice si incluye ${costWords(n.costs, lang)}. Si no los incluye, el precio real es más alto.` : `The letter gives one amount for the costs, "${n.name}", and doesn't say if it includes ${costWords(n.costs, lang)}. If it doesn't, the real price is higher.`;
    case "minus": {
      const w = { grant: ["the free money", "del dinero gratis"], loan: ["the loans", "de los préstamos"], work: ["the pay from a job", "del sueldo del trabajo"], cost: ["the costs", "de los costos"] }[n.what][es ? 1 : 0];
      return es ? `"${n.name}" quita ${usd(n.year)} ${w}.` : `"${n.name}" takes ${usd(n.year)} off ${w}.`;
    }
    case "doubt": {
      const w = { gone: ["its name says it may not be given", "su nombre dice que quizás no se dé"], if: ["its name says something has to be true or settled first", "su nombre dice que antes debe cumplirse o decidirse algo"], years: ["its name says it may be for more than one year, or for another year", "su nombre dice que puede ser para más de un año, o para otro año"] }[n.why][es ? 1 : 0];
      return es ? `"${n.name}" (${usd(n.year)}) está contado como dinero gratis, pero ${w}. Pregunte a la universidad.` : `"${n.name}" (${usd(n.year)}) is counted as free money, but ${w}. Ask the college.`;
    }
    case "unclear": return es ? `La carta no dice qué es ${list(n.names.map((x) => `"${x}"`), lang)}. Puede ser dinero gratis o un préstamo. No mostramos un precio hasta saberlo.` : `The letter doesn't say what ${list(n.names.map((x) => `"${x}"`), lang)} is. It could be free money or a loan. No price is shown until you know.`;
    case "unsure": return es ? `Hay ${n.count} ${n.count === 1 ? "línea" : "líneas"} por confirmar. No mostramos un precio hasta que alguien las revise.` : `${n.count} marked ${n.count === 1 ? "line is" : "lines are"} still to be confirmed. No price is shown until a person has looked at each one.`;
    case "loose": return es ? `Hay ${n.count} ${n.count === 1 ? "cantidad" : "cantidades"} en la carta sin clasificar. No mostramos un precio hasta que alguien las revise.` : `${n.count} ${n.count === 1 ? "amount" : "amounts"} on the letter ${n.count === 1 ? "has" : "have"} no place yet. No price is shown until someone has looked at ${n.count === 1 ? "it" : "them"}.`;
    case "teach": return es ? `La beca TEACH (${usd(n.year)}) se convierte en préstamo, con intereses, si después no se enseña donde y cuanto tiempo exige.` : `The TEACH Grant (${usd(n.year)}) turns into a loan, with interest, if the student doesn't later teach where and for as long as it requires.`;
    case "no-cost": return es ? "La carta no dice cuánto cuesta la universidad. Sin eso no hay precio que comparar." : "The letter doesn't say what the college costs. Without that there is no price to compare.";
    case "missing": return es ? `La carta no incluye: ${costWords(n.costs, lang)}. El precio real es más alto que el de esta página.` : `The letter leaves out ${costWords(n.costs, lang)}. The real price is higher than the one shown here.`;
    case "lumped": {
      const parts = [n.repay ? (es ? `${usd(n.repay)} son préstamos que hay que pagar` : `${usd(n.repay)} of it is loans to pay back`) : "", n.work ? (es ? `${usd(n.work)} es sueldo de un trabajo que hay que encontrar` : `${usd(n.work)} is pay from a job the student has to find and do`) : ""].filter(Boolean);
      return es ? `La carta dice "${n.name}: ${usd(n.total)}". De eso, ${list(parts, lang)}.` : `The letter says "${n.name}: ${usd(n.total)}". ${list(parts, lang)}.`;
    }
    case "sum": {
      const w = { grant: ["free money", "dinero gratis"], loan: ["loans", "préstamos"], cost: ["the year's cost", "costo del año"] }[n.what][es ? 1 : 0];
      return es ? `El total de la carta para ${w} es ${usd(n.letter)}, pero sus líneas suman ${usd(n.lines)}. Puede faltar una línea.` : `The letter's own total for ${w} is ${usd(n.letter)}, but its lines add up to ${usd(n.lines)}. A line may be missing.`;
    }
    case "direct-over": return es ? `Los préstamos federales del estudiante suman ${usd(n.year)}. El límite de este año es ${usd(n.limit)}.` : `The student's federal loans add up to ${usd(n.year)}. The limit for this year is ${usd(n.limit)}.`;
    case "sub-over": return es ? `El préstamo con subsidio es de ${usd(n.year)}. El límite de este año es ${usd(n.limit)}.` : `The subsidized loan is ${usd(n.year)}. The limit for this year is ${usd(n.limit)}.`;
    case "plus-over": return es ? `La carta cuenta con un préstamo PLUS de ${usd(n.year)}. Desde el 1 de julio de 2026, todos los padres juntos pueden pedir como máximo ${usd(n.limit)} al año por estudiante. Puede haber una excepción si ya tenían uno para este mismo programa.` : `The letter counts on a Parent PLUS loan of ${usd(n.year)}. Since July 1, 2026, all parents together can borrow at most ${usd(n.limit)} a year for a student. There can be an exception if they already had one for this same program.`;
    case "plus-runs-out": return es ? `Un préstamo PLUS de ${usd(n.year)} cada año llegaría al límite total de ${usd(n.total)} en el año ${n.inYear} de estudios.` : `A Parent PLUS loan of ${usd(n.year)} every year would reach the ${usd(n.total)} total limit in year ${n.inYear} of college.`;
    case "plus-independent": return es ? "La carta incluye un préstamo para padres, pero el estudiante figura como independiente. Los préstamos PLUS para padres son solo para estudiantes dependientes." : "The letter lists a parent loan, but the student is marked as independent. Parent PLUS loans are only for dependent students.";
    case "pell-over": return es ? `La beca Pell es de ${usd(n.year)}. El máximo del año es ${usd(n.limit)}, salvo que haya clases de verano.` : `The Pell Grant is ${usd(n.year)}. The most for the year is ${usd(n.limit)}, unless summer classes are included.`;
    case "once": return es ? `"${n.name}" (${usd(n.year)}) puede ser solo para el primer año. Pregunte si se renueva.` : `"${n.name}" (${usd(n.year)}) may be for the first year only. Ask if it renews.`;
    case "other-loan": return es ? `"${n.name}" no es uno de los préstamos federales comunes. Pregunte quién lo presta, el interés y quién lo paga.` : `"${n.name}" isn't one of the usual federal loans. Ask who lends it, at what interest, and who pays it back.`;
    case "more-than-cost": return es ? `El dinero gratis es ${usd(n.by)} más que los costos de la carta. Pregunte si la universidad lo reducirá.` : `The free money is ${usd(n.by)} more than the costs on the letter. Ask if the college will reduce it.`;
  }
}
/** The question to send to the aid office, or null when there is nothing to ask. */
export function ask(n: Note): string | null {
  switch (n.is) {
    case "unsaid": return `Does "${n.name}" include ${costWords(n.costs, "en")}? If not, what do you estimate for them for the year?`;
    case "minus": return n.what === "grant" ? `Why does "${n.name}" take ${usd(n.year)} off the grants, and is that final?` : null;
    case "doubt": return n.why === "gone" ? `Is "${n.name}" (${usd(n.year)}) still part of the offer?` : n.why === "if" ? `What has to happen before "${n.name}" (${usd(n.year)}) is certain?` : `How much of "${n.name}" (${usd(n.year)}) is for this one year?`;
    case "unclear": return n.names.map((x) => `Is "${x}" a grant or scholarship, or does it have to be repaid?`).join(" ");
    case "no-cost": return "What is the full cost of attendance for the year, with housing, food, books, transportation and personal costs?";
    case "missing": return `What do you estimate for ${costWords(n.costs, "en")} for the year?`;
    case "sum": return `The offer shows ${usd(n.letter)} in total for ${n.what === "grant" ? "grants and scholarships" : n.what === "loan" ? "loans" : "costs"}, but the lines we see add up to ${usd(n.lines)}. What is the right amount?`;
    case "direct-over": case "sub-over": return `The federal student loans come to ${usd(n.year)}, and we understand the limit is ${usd(n.limit)} for this year. Is that amount right?`;
    case "plus-over": return `The offer lists a Parent PLUS loan of ${usd(n.year)}. We understand the limit is ${usd(n.limit)} a year for a student. What else could cover the difference?`;
    case "plus-independent": return "The offer lists a parent loan. Do you have the student as dependent or independent?";
    case "pell-over": return `Does the Pell Grant of ${usd(n.year)} include summer?`;
    case "once": return `Does "${n.name}" renew every year, and what does the student need to keep it?`;
    case "other-loan": return `Who lends "${n.name}", at what interest rate, and who has to pay it back?`;
    case "more-than-cost": return "Will any of the grants be reduced, since they add up to more than the costs shown?";
    default: return null;
  }
}
