// Phrases sous condition. « [eau !ciel >sieste] Texte » : seulement près de l'eau, jamais à ciel ouvert, et ce texte ajoute le fait « sieste ».
// Chaque salle porte des faits (forme, lumière, eau, occupants). Un texte qui les contredit n'est pas proposé.
import type { Fonction } from "./salles";

export interface Phrase {
  texte: string;
  il_faut: string[];
  jamais: string[];
  ajoute: string[];
}
const MEMO = new Map<string, Phrase>();
export function lirePhrase(brut: string): Phrase {
  let p = MEMO.get(brut);
  if (!p) {
    const m = /^\[([^\]]+)\] (.*)$/s.exec(brut);
    const mots = m ? m[1]!.split(" ") : [];
    p = { texte: m ? m[2]! : brut, il_faut: mots.filter((x) => !/^[!>]/.test(x)), jamais: mots.filter((x) => x[0] === "!").map((x) => x.slice(1)), ajoute: mots.filter((x) => x[0] === ">").map((x) => x.slice(1)) };
    MEMO.set(brut, p);
  }
  return p;
}
export const convientA = (p: Phrase, faits: ReadonlySet<string>): boolean => p.il_faut.every((x) => faits.has(x)) && p.jamais.every((x) => !faits.has(x));
/** Textes qui ne contredisent rien de cette salle. */
export const possibles = (l: readonly string[], faits: ReadonlySet<string>): Phrase[] => l.map(lirePhrase).filter((p) => convientA(p, faits));

/** Faits que le décor suffit à établir. */
const DECOR: Record<string, string> = { marches: "marches", table: "table", bassin: "eau", eau: "eau", puits: "eau", foyer: "feu", etais: "etais", gouffre: "gouffre", sarcophage: "tombes", ossements: "os", statues: "statues" };

/** Faits d'une salle, avant de choisir la première phrase. */
export function faitsDe(f: Fonction, o: { type: string; entree?: boolean; secrete?: boolean }): Set<string> {
  const out = new Set<string>([o.type, ...(f.est ?? "").split(" ").filter(Boolean)]);
  for (const d of f.decor) if (DECOR[d] && !(DECOR[d] === "eau" && !f.eau)) out.add(DECOR[d]);
  if (f.eau) out.add("eau");
  if (o.entree) out.add("entree");
  if (o.secrete) out.add("secrete").add("clos");
  if (["tombeau", "repaire", "grotte", "mine"].includes(o.type) && !out.has("jour")) out.add("clos");
  if (out.has("ciel")) out.add("jour");
  return out;
}
