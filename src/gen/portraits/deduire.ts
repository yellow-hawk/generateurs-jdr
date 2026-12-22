// PNJ écrit à la main, sans apparence rangée dans ses données : elle se lit dans le texte de sa page.
// Seuls les morceaux publics comptent, pour que joueurs et MJ voient le même visage.
import type { Apparence, Detail, IdPeuple } from "../../core/pnj";
import type { Entite } from "../../core/types";
import { fragmentReserve, texteFragment, versFragments } from "../../core/vue";
import { METIERS, TOUS_METIERS } from "../pnj/metiers";
import { ageHumain, PEUPLES_5E } from "../pnj/peuples";
import { COUPES_DESSINEES, lireCoupe } from "./cheveux";
import { ficheDe } from "./details";
import { couleurDite } from "./morphologie";

const PEUPLE: [RegExp, IdPeuple][] = [[/\bhalfelin/i, "halfelin"], [/\b(gnome|svirfneblin)/i, "gnome"], [/\bnaine?\b/i, "nain"], [/\belfe/i, "elfe"], [/\b(demi-)?(orc|orque)\b/i, "orc"], [/\bhumaine?\b/i, "humain"]];

/** Suite d'une description de cheveux : « roux, tressés, jamais coiffés ». */
const SUITE = /^(et |très |toujours |souvent |jamais )*(tress|natt|nou[ée]|attach|long|court|coup|lâch|rasé|boucl|fris|tir[ée]|plaqu|raide|en (bataille|chignon|tresse|natte|queue|arrière|désordre)|ébouriff|sous un|bru[nm]|blond|rou[xs]|noir|gris|blanc|châtain|auburn|argent)/i;
const CHEVELU = /cheveu|chevelure|crâne|chauve|calvitie|tignasse|crinière|tresse|natte|chignon|tête (rasée|nue)/i;

/** Les morceaux de phrase qui parlent des cheveux, d'une virgule à l'autre. */
export function phraseCheveux(texte: string): string {
  for (const phrase of texte.split(/[.;!?]/)) {
    const bouts = phrase.split(",").map((x) => x.trim());
    const i = bouts.findIndex((x) => CHEVELU.test(x));
    if (i < 0) continue;
    let j = i + 1;
    while (j < bouts.length && (SUITE.test(bouts[j]!) || CHEVELU.test(bouts[j]!))) j++;
    return bouts.slice(i, j).join(", ").toLowerCase();
  }
  return "";
}
const NOM_COUPE = Object.fromEntries(Object.entries(COUPES_DESSINEES).map(([t, c]) => [c, t]));

export function deduireApparence(e: Pick<Entite, "donnees">): Apparence | undefined {
  const d = e.donnees;
  const lire = (t: NonNullable<typeof d.resume>) => versFragments(t).filter((f) => !fragmentReserve(f)).map(texteFragment).join("").replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1");
  const resume = d.resume ? lire(d.resume) : "";
  const texte = `${resume} ${(d.texte ?? []).map(lire).join(" ")}`;
  if (!resume.trim()) return undefined;
  const peuple = PEUPLE.find(([r]) => r.test(texte))?.[1] ?? "humain";
  const genre = /\b(humaine|naine|halfeline|orque|svirfnebline|\p{L}+(euse|ière|ande|trice))(?![\p{L}])/iu.test(resume) || /(^|[^\p{L}])elle\b/iu.test(texte) ? "f" : "m";
  const age = Number(/(\d+) ans/.exec(texte)?.[1] ?? 0) || Math.round(PEUPLES_5E[peuple].ages[0] * 2);
  const metier = TOUS_METIERS.find((m) => new RegExp(`(^|[^\\p{L}])(${m.m}|${m.f})([^\\p{L}]|$)`, "iu").test(resume));
  // Chaque proposition du texte qui nomme un détail connu devient un détail.
  const objets: Detail[] = [];
  const vus = new Set<string>();
  for (const bout of texte.replace(resume, "").split(/[,.;]/).map((x) => x.trim())) {
    const f = bout ? ficheDe(bout) : undefined;
    if (f && !vus.has(f.id) && objets.length < 3) { vus.add(f.id); objets.push({ texte: bout.charAt(0).toLowerCase() + bout.slice(1), visible: "joueurs" }); }
  }
  const cheveux = phraseCheveux(texte);
  const vieux = age > 0 && ageHumain(PEUPLES_5E[peuple], age) > 60;
  const tenue = metier ?? METIERS.fermier!;
  return {
    peuple, genre, age, ageHumain: Math.round(Math.max(16, ageHumain(PEUPLES_5E[peuple], age))),
    carrure: "",
    cheveux: { couleur: `${couleurDite(cheveux) ?? (vieux ? "gris" : "bruns")}${/boucl|fris/.test(cheveux) ? " bouclés" : ""}`, coupe: /chauve/.test(cheveux) ? "chauve" : NOM_COUPE[lireCoupe(cheveux)]! },
    tenue: { texte: /porte ([^.;]+)/i.exec(texte)?.[1] ?? tenue.tenue[0], pigment: tenue.tenue[1] },
    marques: [], objets,
  };
}

/** Ce qui sert au portrait : l'apparence rangée dans la page, sinon celle que dit son texte. */
export const apparenceDe = (e: Pick<Entite, "donnees" | "type">): Apparence | undefined => (e.type === "pnj" ? (e.donnees.apparence ?? deduireApparence(e)) : undefined);
