// Du profil du SRD au bloc affiché, au format 2024 : initiative, sauvegardes avec les caractéristiques, équipement, actions bonus.
// Les traits du peuple s'ajoutent au profil sans changer son FP : choix du projet, le bloc du SRD vaut pour tous les peuples.
import { CARACS, modificateur, signe, type BlocStats, type IdPeuple } from "../../core/pnj";
import { PEUPLES_5E, nomPeuple } from "../pnj/peuples";
import { PROFILS, type Attaque, type Degats } from "./profils";

/** Langues ajoutées quand le profil en parle d'autres, au choix du MJ. */
const AUTRES_LANGUES = ["nain", "halfelin", "elfique", "gnome", "orc"];

/** « 9 », « 1,50 ». */
export const metres = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(2).replace(".", ","));

export const moyenne = (d: Degats): number => (d.des ? Math.floor((d.des[0] * (d.des[1] + 1)) / 2) : 0) + d.bonus;

/** « 6 (1d6 + 3) dégâts tranchants ». */
const ecrireDegats = (d: Degats): string => `${moyenne(d)}${d.des ? ` (${d.des[0]}d${d.des[1]}${d.bonus ? ` + ${d.bonus}` : ""})` : ""} dégât${moyenne(d) > 1 ? "s" : ""} ${moyenne(d) > 1 ? d.type : d.type.replace(/s$/, "")}`;

/** Moyenne d'un jet de dés de vie, arrondie à l'inférieur comme dans le SRD. */
export const moyennePv = (nombre: number, faces: number, bonus: number): number => Math.floor((nombre * (faces + 1)) / 2) + bonus;

/** Bonus écrit avec le vrai signe moins : « 6d8 + 6 ». */
export const ecrireDes = (d: { nombre: number; faces: number; bonus: number }): string =>
  `${d.nombre}d${d.faces}${d.bonus ? ` ${d.bonus > 0 ? "+" : "−"} ${Math.abs(d.bonus)}` : ""}`;

function texteAttaque(a: Attaque): string {
  const quoi = { corps: "Au corps à corps", distance: "À distance", deux: "Au corps à corps ou à distance" }[a.genre];
  const portee = a.portee ? `portée ${a.portee.map(metres).join("/")} m` : "";
  const ou = { corps: "allonge 1,50 m", distance: portee, deux: `allonge 1,50 m ou ${portee}` }[a.genre];
  return `${quoi} : ${signe(a.toucher)}, ${ou}. Touché : ${a.degats.map(ecrireDegats).join(", plus ")}.`;
}

export interface OptionsBloc {
  profil: string;
  peuple: IdPeuple;
  genre: "f" | "m";
  alignement: string;
  /** Outil du métier qui sert de gourdin (« Pelle à four »). */
  arme?: string;
  /** Compétence du trait Formation d'un roturier, prise dans son métier. */
  formation?: string;
  /** Précision sur l'armure (« gardée du service ; 11 en tenue de travail »). */
  noteArmure?: string;
}

/** Caractéristique de chaque compétence. */
const CARAC_DE: Record<string, (typeof CARACS)[number]> = {
  Athlétisme: "for", Acrobaties: "dex", Discrétion: "dex", Escamotage: "dex", Arcanes: "int", Histoire: "int", Investigation: "int", Nature: "int", Religion: "int",
  Dressage: "sag", Médecine: "sag", Perception: "sag", Perspicacité: "sag", Survie: "sag", Intimidation: "cha", Persuasion: "cha", Représentation: "cha", Tromperie: "cha",
};

export function construireBloc(o: OptionsBloc): BlocStats {
  const p = PROFILS[o.profil];
  if (!p) throw new Error(`Profil inconnu : ${o.profil}`);
  const peuple = PEUPLES_5E[o.peuple];
  // La langue du peuple compte parmi les langues au choix ; sinon elle s'ajoute.
  const langues = [...p.langues, ...(peuple.langue ? [peuple.langue] : [])];
  const total = p.langues.length + (p.autresLangues ?? 0);
  for (const l of AUTRES_LANGUES) if (langues.length < total && !langues.includes(l)) langues.push(l);
  const caracs = Object.fromEntries(CARACS.map((c, i) => [c, p.caracs[i]!])) as BlocStats["caracs"];
  const { nombre, bonus } = p.pv;
  const formation = o.profil === "roturier" ? (o.formation ?? "Artisanat") : undefined;
  const competences = { ...p.competences, ...(formation && CARAC_DE[formation] ? { [formation]: p.maitrise + modificateur(caracs[CARAC_DE[formation]]) } : {}) };
  const passive = formation === "Perception" ? p.passive + p.maitrise : p.passive;
  return {
    version: 2,
    profil: p[o.genre],
    nature: `Humanoïde de taille ${peuple.taille} (${nomPeuple(o.peuple, o.genre)}), ${o.alignement}`,
    ca: { valeur: p.ca, detail: [p.noteCa, o.noteArmure].filter(Boolean).join(", ") || undefined },
    initiative: p.initiative,
    pv: { moyenne: moyennePv(nombre, 8, bonus), des: { nombre, faces: 8, bonus } },
    vitesse: p.vitesse,
    ...(p.escalade ? { escalade: p.escalade } : {}),
    caracs,
    sauvegardes: Object.fromEntries(CARACS.map((c) => [c, p.sauvegardes?.[c] ?? modificateur(caracs[c])])) as BlocStats["sauvegardes"],
    maitrise: p.maitrise,
    competences: Object.entries(competences).map(([nom, b]) => ({ nom, bonus: b })),
    equipement: p.equipement.map((e) => (e === "gourdin" && o.arme ? minuscule(o.arme) : e)),
    immunites: p.immunites ?? [],
    sens: peuple.visionNoir ? [`vision dans le noir ${peuple.visionNoir} m`] : [],
    perceptionPassive: passive,
    langues,
    fp: p.fp,
    px: p.px,
    traits: [
      ...(formation ? [{ nom: "Formation", texte: `Maîtrise de ${formation}, et avantage à ses tests de caractéristique avec cette compétence.` }] : []),
      ...(p.traits ?? []),
      ...peuple.traits,
    ],
    actions: [
      ...(p.multi ? [{ nom: "Attaques multiples", texte: p.multi }] : []),
      ...p.attaques.map((a) => ({ nom: o.arme && a.nom === "Gourdin" ? `${o.arme} (comme un gourdin)` : a.nom, texte: texteAttaque(a) })),
      ...(p.actions ?? []),
    ],
    actionsBonus: [...(p.bonus ?? []), ...(peuple.actionsBonus ?? [])],
    reactions: p.reactions ?? [],
  };
}

const minuscule = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Bonus de Tromperie : compétence si le profil l'a, sinon modificateur de Charisme. */
export const tromperie = (b: BlocStats): number => b.competences.find((c) => c.nom === "Tromperie")?.bonus ?? modificateur(b.caracs.cha);
