// Peuples du SRD 5.2.1 : taille, vitesse, sens et traits. Le SRD 2024 ne donne plus d'âges : ceux d'ici sont un choix du projet.
// L'âge « humain » sert d'échelle commune :
// 16 = âge adulte, 60 = vieillesse, 80 = fin de vie. Les métiers et les passés raisonnent sur cette échelle.
import type { IdPeuple } from "../../core/pnj";
import type { Culture } from "../noms/listes";

export interface Peuple {
  id: IdPeuple;
  m: string;
  f: string;
  culture: Culture;
  /** Adulte, vieux, âge le plus haut accepté. */
  ages: [number, number, number];
  taille: "M" | "P";
  /** Vitesse au sol en mètres (le pas de 1,50 m vaut 5 pieds). */
  vitesse: number;
  /** Portée de la vision dans le noir en mètres. */
  visionNoir?: number;
  langue?: string;
  traits: { nom: string; texte: string }[];
  actionsBonus?: { nom: string; texte: string }[];
  /** Part de la population, avant les bonus du lieu. */
  poids: number;
  /** Lieux où il est plus présent. */
  attrait: Record<string, number>;
  carrures: string[];
  cheveux: string[];
}

export const PEUPLES_5E: Record<IdPeuple, Peuple> = {
  humain: {
    id: "humain", m: "humain", f: "humaine", culture: "marche", ages: [16, 60, 80], taille: "M", vitesse: 9, traits: [], poids: 60, attrait: {},
    carrures: ["sec", "trapu", "grand", "large", "menu", "voûté", "robuste"],
    cheveux: ["bruns", "noirs", "châtains", "blonds", "roux", "châtain foncé"],
  },
  nain: {
    id: "nain", m: "nain", f: "naine", culture: "nain", ages: [50, 250, 340], taille: "M", vitesse: 9, visionNoir: 36, langue: "nain", poids: 10,
    attrait: { mine: 5, charbon: 1.3, chateau: 1.5 },
    traits: [{ nom: "Résistance naine", texte: "Résistance aux dégâts de poison, et avantage aux sauvegardes contre l'état empoisonné." }, { nom: "Connaissance de la pierre (action bonus)", texte: "Perception des vibrations sur 18 m pendant 10 minutes, au contact de la pierre. Autant de fois par repos long que son bonus de maîtrise." }],
    carrures: ["trapu", "large", "robuste"],
    cheveux: ["roux", "noirs", "bruns", "gris fer"],
  },
  elfe: {
    id: "elfe", m: "elfe", f: "elfe", culture: "elfe", ages: [100, 500, 740], taille: "M", vitesse: 9, visionNoir: 18, langue: "elfique", poids: 6,
    attrait: { foret: 5, temple: 1.5, mine: 0.2 },
    traits: [{ nom: "Ascendance féerique", texte: "Avantage aux sauvegardes contre l'état charmé." }, { nom: "Transe", texte: "Ne dort pas, et la magie ne peut pas l'endormir. Son repos long dure 4 heures." }],
    carrures: ["élancé", "sec", "menu", "grand"],
    cheveux: ["noirs", "blond pâle", "auburn", "argentés", "bruns"],
  },
  halfelin: {
    id: "halfelin", m: "halfelin", f: "halfeline", culture: "halfelin", ages: [20, 100, 145], taille: "P", vitesse: 9, langue: "halfelin", poids: 10,
    attrait: { hameau: 1.8, ferme: 3, auberge: 1.8, mine: 0.3 },
    traits: [{ nom: "Chanceux", texte: "Sur un 1 au d20, relance le dé et garde le nouveau résultat." }, { nom: "Brave", texte: "Avantage aux sauvegardes contre l'état effrayé." }, { nom: "Agilité et discrétion", texte: "Traverse l'espace d'une créature plus grande, et peut se cacher derrière elle." }],
    carrures: ["rond", "menu", "trapu", "vif"],
    cheveux: ["bruns bouclés", "châtains bouclés", "blonds bouclés", "roux bouclés"],
  },
  gnome: {
    id: "gnome", m: "gnome", f: "gnome", culture: "gnome", ages: [40, 300, 450], taille: "P", vitesse: 9, visionNoir: 18, langue: "gnome", poids: 6,
    attrait: { ville: 2, mine: 2, bois: 1.2 },
    traits: [{ nom: "Ruse gnome", texte: "Avantage aux sauvegardes d'Intelligence, de Sagesse et de Charisme." }],
    carrures: ["menu", "vif", "rond"],
    cheveux: ["blond paille", "roux", "blancs dès l'enfance", "bruns"],
  },
  orc: {
    id: "orc", m: "orc", f: "orque", culture: "orc", ages: [16, 55, 76], taille: "M", vitesse: 9, visionNoir: 36, langue: "orc", poids: 8,
    attrait: { mine: 1.5, foret: 1.3, camp: 2, chateau: 0.5 },
    traits: [{ nom: "Endurance implacable (1/repos long)", texte: "Réduit à 0 PV sans être tué sur le coup, tombe à 1 PV à la place." }],
    actionsBonus: [{ nom: "Poussée d'adrénaline", texte: "Fonce, et gagne des PV temporaires égaux à son bonus de maîtrise. Autant de fois par repos que ce bonus." }],
    carrures: ["massif", "large", "robuste", "grand"],
    cheveux: ["noirs", "noir de suie", "brun sombre", "gris fer"],
  },
};

const ECHELLE = [16, 60, 80] as const;

/** Âge réel -> âge humain équivalent. En dessous de l'âge adulte, le résultat est inférieur à 16. */
export function ageHumain(p: Peuple, age: number): number {
  const [adulte, vieux, max] = p.ages;
  if (age <= vieux) return ECHELLE[0] + ((age - adulte) * (ECHELLE[1] - ECHELLE[0])) / (vieux - adulte);
  return ECHELLE[1] + ((age - vieux) * (ECHELLE[2] - ECHELLE[1])) / (max - vieux);
}

/** Âge humain -> âge réel dans ce peuple, arrondi. */
export function ageReel(p: Peuple, humain: number): number {
  const [adulte, vieux, max] = p.ages;
  const r =
    humain <= ECHELLE[1]
      ? adulte + ((humain - ECHELLE[0]) * (vieux - adulte)) / (ECHELLE[1] - ECHELLE[0])
      : vieux + ((humain - ECHELLE[1]) * (max - vieux)) / (ECHELLE[2] - ECHELLE[1]);
  return Math.min(max, Math.max(adulte, Math.round(r)));
}

/** « humaine », « nain »… */
export const nomPeuple = (id: IdPeuple, genre: "f" | "m"): string => PEUPLES_5E[id][genre];

/** Les carrures sont écrites au masculin ; seules quelques-unes ont un féminin irrégulier. */
const FEMININS: Record<string, string> = { sec: "sèche", vif: "vive", massif: "massive", large: "large", robuste: "robuste" };
export const accorder = (adjectif: string, genre: "f" | "m"): string => (genre === "m" ? adjectif : (FEMININS[adjectif] ?? `${adjectif}e`));
