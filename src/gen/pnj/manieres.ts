// Manières de parler : ce que le MJ joue à la table. Visibles des joueurs, donc jamais de secret ici.
import { hacher } from "../../core/alea";
import type { Attitude, IdPeuple, Mine, Rang } from "../../core/pnj";

export interface Maniere {
  id: string;
  texte: string;
  attitudes?: Attitude[];
  rangs?: Rang[];
  familles?: string[];
  peuples?: IdPeuple[];
  age?: [number, number];
  /** Thèmes de passé qui la rendent plus probable. */
  themes?: string[];
}

export const MANIERES: readonly Maniere[] = [
  { id: "bas", texte: "Parle bas, et finit rarement ses phrases.", attitudes: ["mefiante", "indifferente"], themes: ["fraude", "honte"] },
  { id: "question", texte: "Répond aux questions par une autre question.", attitudes: ["mefiante", "hostile", "indifferente"], themes: ["fraude", "faction"] },
  { id: "chiffres", texte: "Donne un prix ou un nombre dans chaque phrase.", familles: ["commerce", "ordre", "ecrit", "autorite", "auberge"], themes: ["argent"] },
  { id: "proverbes", texte: "Cite des proverbes que personne d'autre ne connaît.", age: [35, 80], themes: ["route", "foi"] },
  { id: "fort", texte: "Parle fort, comme si tout le monde était loin.", familles: ["eau", "bois", "mine", "artisanat", "terre"], attitudes: ["amicale", "indifferente", "hostile"] },
  { id: "lent", texte: "Laisse un long silence avant de répondre.", attitudes: ["indifferente", "mefiante"], themes: ["seul", "nature", "savoir"] },
  { id: "prenom", texte: "Donne un surnom aux gens dès la première rencontre.", attitudes: ["amicale"], themes: ["route"] },
  { id: "vouvoie", texte: "Vouvoie tout le monde, même les enfants.", rangs: ["modeste", "aise", "notable"], themes: ["savoir", "faction"] },
  { id: "gestes", texte: "Explique tout avec les mains, au risque de renverser quelque chose.", attitudes: ["amicale", "indifferente"], themes: ["metier", "route"] },
  { id: "rumeurs", texte: "Commence par « on dit que », même pour ce qu'{il|elle} a vu.", attitudes: ["amicale", "mefiante"], themes: ["fraude"] },
  { id: "ordres", texte: "Parle par ordres courts et attend qu'on répète.", themes: ["guerre"], familles: ["ordre", "autorite", "mine", "eau"] },
  { id: "rire", texte: "Rit avant la fin de ses propres histoires.", attitudes: ["amicale"], themes: ["route", "argent"] },
  { id: "troisieme", texte: "Parle des absents comme s'ils pouvaient entendre.", attitudes: ["mefiante", "indifferente"], themes: ["perte", "seul"] },
  { id: "precis", texte: "Corrige les mots des autres, sans méchanceté.", familles: ["ecrit", "temple", "soin", "autorite"], themes: ["savoir"] },
  { id: "vieux-mots", texte: "Emploie des mots que seuls les anciens comprennent.", age: [55, 80] },
  { id: "peuple", texte: "Compte et jure dans sa langue maternelle.", peuples: ["nain", "elfe", "gnome", "halfelin", "orc"] },
  { id: "metier", texte: "Ramène chaque sujet à son métier.", themes: ["metier"], attitudes: ["amicale", "indifferente"] },
  { id: "sec", texte: "Répond en trois mots, puis retourne à son travail.", attitudes: ["hostile", "mefiante", "indifferente"], themes: ["seul", "perte"] },
  { id: "meteo", texte: "Parle du temps qu'il fait jusqu'à ce qu'on lui pose une vraie question.", attitudes: ["amicale", "indifferente"], familles: ["terre", "eau", "bois", "route"] },
  { id: "doux", texte: "Parle doucement, en regardant les gens dans les yeux.", attitudes: ["amicale", "indifferente"], themes: ["soin", "foi", "perte"] },
  { id: "menace", texte: "Sourit au moment où sa phrase devient une menace.", attitudes: ["hostile"], themes: ["fraude", "guerre"] },
  { id: "interrompt", texte: "Coupe la parole, puis s'excuse d'avoir coupé la parole.", attitudes: ["amicale", "indifferente", "hostile"] },
  { id: "travaille", texte: "Ne s'arrête jamais de travailler pour parler.", rangs: ["pauvre", "modeste"], attitudes: ["indifferente", "mefiante"], themes: ["metier", "terre"] },
  { id: "note", texte: "Répète les noms à voix basse pour les retenir.", themes: ["savoir", "faction", "eau"], attitudes: ["amicale", "mefiante"] },
];

export const MANIERES_PAR_ID: Record<string, Maniere> = Object.fromEntries(MANIERES.map((m) => [m.id, m]));

export const LIBELLE_ATTITUDE: Record<Attitude, string> = { amicale: "Amicale", indifferente: "Indifférente", mefiante: "Méfiante", hostile: "Hostile" };

/** Air que donne une façon de parler ; les autres suivent l'humeur. */
const MINE_PAR_MANIERE: Record<string, Mine> = {
  rire: "rieuse", menace: "narquoise", doux: "douce", prenom: "ouverte", gestes: "ouverte", sec: "fermee", lent: "songeuse", troisieme: "songeuse", bas: "fermee", question: "narquoise", ordres: "dure", precis: "calme", travaille: "lasse",
};
/** Chaque air va avec plusieurs attitudes : le visage ne donne pas l'attitude, qui reste au MJ. */
const MINES_PAR_ATTITUDE: Record<Attitude, Mine[]> = {
  amicale: ["ouverte", "douce", "calme", "songeuse", "rieuse"],
  indifferente: ["calme", "lasse", "songeuse", "fermee", "douce"],
  mefiante: ["fermee", "inquiete", "calme", "narquoise", "dure"],
  hostile: ["dure", "fermee", "calme", "narquoise", "dure"],
};
export function mineDe(x: { maniere: string; attitude: Attitude }, graine: string): Mine {
  return MINE_PAR_MANIERE[x.maniere] ?? MINES_PAR_ATTITUDE[x.attitude][hacher(`${graine}/mine`) % 5]!;
}
