// Du profil du SRD au bloc affiché : traits du peuple, langues, sens, attaques en toutes lettres.
// Le SRD permet d'ajouter les traits d'un peuple à un PNJ sans changer son FP ; les caractéristiques ne bougent pas.
import { CARACS, modificateur, signe, type BlocStats, type IdPeuple } from "../../core/pnj";
import { PEUPLES_5E, nomPeuple } from "../pnj/peuples";
import { PROFILS, type Attaque } from "./profils";

const NOMS_CARAC = { for: "Force", dex: "Dextérité", con: "Constitution", int: "Intelligence", sag: "Sagesse", cha: "Charisme" } as const;
/** Langues courantes ajoutées quand le profil en parle plusieurs. */
const AUTRES_LANGUES = ["nain", "halfelin", "elfique", "gnome", "orc"];

/** « 9 », « 1,50 ». */
export const metres = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ","));

/** « 6 (1d6 + 3) ». */
export function degats([nombre, faces]: [number, number], bonus: number): string {
  const moyenne = Math.floor((nombre * (faces + 1)) / 2 + bonus);
  return `${moyenne} (${nombre}d${faces}${bonus ? ` + ${bonus}` : ""})`;
}

/** Moyenne d'un jet de dés de vie, arrondie à l'inférieur comme dans le SRD. */
export const moyennePv = (nombre: number, faces: number, bonus: number): number => Math.floor((nombre * (faces + 1)) / 2) + bonus;

/** Bonus écrit avec le vrai signe moins : « 6d8 + 6 ». */
export const ecrireDes = (d: { nombre: number; faces: number; bonus: number }): string =>
  `${d.nombre}d${d.faces}${d.bonus ? ` ${d.bonus > 0 ? "+" : "−"} ${Math.abs(d.bonus)}` : ""}`;

function texteAttaque(a: Attaque): string {
  const [lancer, long] = a.portee ?? [0, 0];
  const quoi = { corps: "Au corps à corps", distance: "À distance", deux: "Au corps à corps ou à distance" }[a.genre];
  const ou = {
    corps: "allonge 1,50 m",
    distance: `portée ${metres(lancer)}/${metres(long)} m`,
    deux: `allonge 1,50 m ou portée ${metres(lancer)}/${metres(long)} m`,
  }[a.genre];
  const deux = a.deuxMains ? `, ou ${degats(a.deuxMains, a.bonus)} à deux mains` : "";
  return `${quoi} : ${signe(a.toucher)} au toucher, ${ou}, une cible. Touché : ${degats(a.des, a.bonus)}${deux} dégâts ${a.degats}.`;
}

export interface OptionsBloc {
  profil: string;
  peuple: IdPeuple;
  genre: "f" | "m";
  alignement: string;
  /** Outil du métier qui sert de gourdin (« Pelle à four »). */
  arme?: string;
  /** Précision sur l'armure (« gardés du service ; 11 en tenue de travail »). */
  noteArmure?: string;
}

export function construireBloc(o: OptionsBloc): BlocStats {
  const p = PROFILS[o.profil];
  if (!p) throw new Error(`Profil inconnu : ${o.profil}`);
  const peuple = PEUPLES_5E[o.peuple];
  const langues = ["commun"];
  if (p.langueFixe) langues.push(p.langueFixe);
  const total = p.langues + (p.langueFixe ? 1 : 0);
  // La langue du peuple s'ajoute toujours : c'est un trait du peuple.
  if (peuple.langue) langues.push(peuple.langue);
  for (const l of AUTRES_LANGUES) if (langues.length < total && !langues.includes(l)) langues.push(l);
  const { nombre, bonus } = p.pv;
  return {
    profil: p[o.genre],
    nature: `Humanoïde de taille ${peuple.taille} (${nomPeuple(o.peuple, o.genre)}), ${o.alignement}`,
    ca: { valeur: p.ca, detail: [p.armure, o.noteArmure].filter(Boolean).join(", ") || undefined },
    pv: { moyenne: moyennePv(nombre, 8, bonus), des: { nombre, faces: 8, bonus } },
    vitesse: Math.min(p.vitesse, peuple.vitesse),
    caracs: Object.fromEntries(CARACS.map((c, i) => [c, p.caracs[i]!])) as BlocStats["caracs"],
    maitrise: p.maitrise,
    sauvegardes: CARACS.filter((c) => p.sauvegardes?.[c] !== undefined).map((c) => ({ nom: NOMS_CARAC[c], bonus: p.sauvegardes![c]! })),
    competences: Object.entries(p.competences ?? {}).map(([nom, b]) => ({ nom, bonus: b })),
    sens: peuple.visionNoir ? [`vision dans le noir ${peuple.visionNoir} m`] : [],
    perceptionPassive: p.passive,
    langues,
    fp: p.fp,
    px: p.px,
    traits: [...(p.traits ?? []), ...peuple.traits],
    actions: [
      ...(p.multi ? [{ nom: "Attaques multiples", texte: p.multi }] : []),
      ...p.attaques.map((a) => ({ nom: o.arme && a.nom === "Gourdin" ? `${o.arme} (comme un gourdin)` : a.nom, texte: texteAttaque(a) })),
      ...(p.actions ?? []),
    ],
    reactions: p.reactions ?? [],
  };
}

/** Bonus de Tromperie : compétence si le profil l'a, sinon modificateur de Charisme. */
export const tromperie = (b: BlocStats): number => b.competences.find((c) => c.nom === "Tromperie")?.bonus ?? modificateur(b.caracs.cha);
