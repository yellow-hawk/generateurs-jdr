// Texte alternatif : ce que montre le dessin, en une ou deux phrases. Les causes et les détails du MJ n'y sont
// que si l'apparence les contient, donc jamais en version joueurs.
import type { Apparence, Mine } from "../../core/pnj";
import { lireCoupe } from "./cheveux";
import { accorder, nomPeuple } from "../pnj/peuples";

const AIR: Record<Mine, string> = {
  ouverte: "l'air avenant", rieuse: "un grand sourire", calme: "l'air calme", douce: "le regard doux", songeuse: "l'air songeur", fermee: "la mine fermée", dure: "le regard dur", narquoise: "un sourire en coin", inquiete: "l'air inquiet", lasse: "l'air las",
};

/** `de` : le nom avec sa préposition (« d'Odile Varenne »). */
export function decrirePortrait(de: string, a: Apparence): string {
  const g = a.genre;
  const qui = [`${nomPeuple(a.peuple, g)} de ${a.age} ans`, a.carrure && accorder(a.carrure, g), lireCoupe(a.cheveux.coupe) === "rase" ? (/chauve/.test(a.cheveux.coupe) ? "chauve" : "crâne rasé") : `cheveux ${a.cheveux.couleur}${a.cheveux.coupe === a.cheveux.couleur ? "" : `, ${a.cheveux.coupe}`}`, AIR[a.mine ?? "calme"]].filter(Boolean).join(", ");
  const details = [...a.marques, ...a.objets];
  const dire = (l: typeof details) => l.map((d) => `${d.texte}${d.cause ? ` (${d.cause})` : ""}`).join(" ; ");
  const vus = details.filter((d) => d.visible === "joueurs");
  const caches = details.filter((d) => d.visible === "mj");
  return `Portrait ${de} : ${qui}. Porte ${a.tenue.texte}.${vus.length ? ` On remarque : ${dire(vus)}.` : ""}${caches.length ? ` Pour le MJ seul : ${dire(caches)}.` : ""}`;
}
