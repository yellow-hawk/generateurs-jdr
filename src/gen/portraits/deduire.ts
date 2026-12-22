// PNJ écrit à la main, sans apparence rangée dans ses données : elle se lit dans le texte de sa page.
// Seuls les morceaux publics comptent, pour que joueurs et MJ voient le même visage.
import type { Apparence, Detail, IdPeuple } from "../../core/pnj";
import type { Entite } from "../../core/types";
import { fragmentReserve, texteFragment, versFragments } from "../../core/vue";
import { METIERS, TOUS_METIERS } from "../pnj/metiers";
import { ageHumain, PEUPLES_5E } from "../pnj/peuples";
import { ficheDe } from "./details";

const PEUPLE: [RegExp, IdPeuple][] = [[/\bhalfelin/i, "halfelin"], [/\b(gnome|svirfneblin)/i, "gnome"], [/\bnaine?\b/i, "nain"], [/\belfe/i, "elfe"], [/\b(demi-)?(orc|orque)\b/i, "orc"], [/\bhumaine?\b/i, "humain"]];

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
  const cheveux = /cheveux ([^,.;]+)/i.exec(texte)?.[1] ?? "";
  const tenue = metier ?? METIERS.fermier!;
  return {
    peuple, genre, age, ageHumain: Math.round(Math.max(16, ageHumain(PEUPLES_5E[peuple], age))),
    carrure: "",
    cheveux: { couleur: cheveux || (age > 0 && ageHumain(PEUPLES_5E[peuple], age) > 60 ? "gris" : "bruns"), coupe: cheveux || "coupés court" },
    tenue: { texte: /porte ([^.;]+)/i.exec(texte)?.[1] ?? tenue.tenue[0], pigment: tenue.tenue[1] },
    marques: [], objets,
  };
}

/** Ce qui sert au portrait : l'apparence rangée dans la page, sinon celle que dit son texte. */
export const apparenceDe = (e: Pick<Entite, "donnees" | "type">): Apparence | undefined => (e.type === "pnj" ? (e.donnees.apparence ?? deduireApparence(e)) : undefined);
