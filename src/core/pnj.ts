// Données structurées d'un PNJ généré, gardées dans `donnees` de sa page.
// `pnj` (les choix) reste chez le MJ ; `apparence` passe aux joueurs sans ses causes (voir vue.ts).

export const ATTITUDES = ["amicale", "indifferente", "mefiante", "hostile"] as const;
export type Attitude = (typeof ATTITUDES)[number];
export const RANGS = ["pauvre", "modeste", "aise", "notable"] as const;
export type Rang = (typeof RANGS)[number];
export const STATUTS = ["passage", "ancien", "cache", "retenu"] as const;
export type Statut = (typeof STATUTS)[number];
export const PEUPLES = ["humain", "nain", "elfe", "halfelin", "gnome", "orc"] as const;
export type IdPeuple = (typeof PEUPLES)[number];

/** Éléments qu'on peut tirer à nouveau sans toucher aux autres. */
export const ELEMENTS = ["nom", "passe", "motivation", "secret", "maniere", "visage"] as const;
export type Element = (typeof ELEMENTS)[number];

/** Un choix qui peut viser une page du carnet. */
export interface ChoixVise {
  id: string;
  /** Page visée, quand la règle en demande une. */
  cible?: string;
}

/** Tout ce qui a été décidé pour ce PNJ. Avec le carnet, cela suffit à réécrire sa page à l'identique. */
export interface ChoixPnj {
  version: 1;
  genre: "f" | "m";
  prenom: string;
  famille: string;
  peuple: IdPeuple;
  age: number;
  metier: string;
  /** Lieu exact où il exerce, et bourg où il vit (souvent le même). */
  poste?: string;
  lieu?: string;
  faction?: string;
  rang: Rang;
  attitude: Attitude;
  passe: ChoixVise;
  motivation: ChoixVise;
  secret: ChoixVise;
  maniere: string;
  alignement: string;
  profil: string;
  carrure: string;
  cheveux: { couleur: string; coupe: string };
  /** Page d'où il a été créé, et rôle qu'il y tient. */
  origine?: string;
  role?: string;
  /** Case vide qu'il a remplie : ce qu'elle annonçait reste écrit sur sa page. */
  cas?: { libelle: string; raison: string; regle?: string; mjSeul?: boolean };
  /** S'il n'exerce pas son métier ici : de passage, retiré, caché ou retenu. */
  statut?: Statut;
  /** Gens et lieux à qui son métier ou son voisinage le relie. */
  relations: { id: string; regle: string }[];
  /** Case vide ouverte par son métier : rang dans la liste du métier. */
  caseMetier?: number;
  niveauGroupe: number;
  /** Nombre de nouveaux tirages déjà faits, par élément. */
  tirages: Partial<Record<Element, number>>;
}

/** Détail visible (marque sur le corps ou objet porté), toujours expliqué par un fait. */
export interface Detail {
  texte: string;
  /** Pourquoi il est là. Réservé au MJ : absent en version joueurs, comme la source. */
  cause?: string;
  /** Fait d'où il vient. */
  source?: "metier" | "passe" | "secret";
  /** « mj » : caché ou trop parlant pour être montré aux joueurs. */
  visible: "joueurs" | "mj";
}

/** L'air qu'il a : ce que n'importe qui voit en l'abordant (portraits, lot D5). */
export const MINES = ["ouverte", "rieuse", "calme", "douce", "songeuse", "fermee", "dure", "narquoise", "inquiete", "lasse"] as const;
export type Mine = (typeof MINES)[number];

/** Ce qu'il faut pour le dessiner (portraits, lot D5). */
export interface Apparence {
  peuple: IdPeuple;
  genre: "f" | "m";
  age: number;
  /** Âge ramené à l'échelle humaine : c'est lui qui pilote les rides et les cheveux gris. */
  ageHumain: number;
  carrure: string;
  cheveux: { couleur: string; coupe: string };
  tenue: { texte: string; pigment: string };
  marques: Detail[];
  objets: Detail[];
  /** Absente des carnets d'avant le lot D5 : mine calme. */
  mine?: Mine;
  /** Nombre de tirages du visage déjà faits (bouton « Autre visage »). */
  visage?: number;
}

export const CARACS = ["for", "dex", "con", "int", "sag", "cha"] as const;
export type Carac = (typeof CARACS)[number];

/** Bloc de stats 5e (règles 2024) tel qu'il est affiché. */
export interface BlocStats {
  /** 2 : format 2024. Les blocs d'avant n'avaient pas ce champ (voir gen/stats/ancien.ts). */
  version: 2;
  profil: string;
  /** « Humanoïde de taille M (humaine), neutre ». */
  nature: string;
  ca: { valeur: number; detail?: string };
  /** Bonus d'initiative ; sa valeur fixe est 10 de plus. */
  initiative: number;
  pv: { moyenne: number; des: { nombre: number; faces: number; bonus: number } };
  /** Vitesse au sol, en mètres. */
  vitesse: number;
  escalade?: number;
  /** Autres déplacements d'une créature (« vol 18 m »). */
  vitesses?: string[];
  /** Types de dégâts réduits, ou doublés. */
  resistances?: string[];
  vulnerabilites?: string[];
  caracs: Record<Carac, number>;
  /** Bonus de sauvegarde, maîtrisée ou non. */
  sauvegardes: Record<Carac, number>;
  maitrise: number;
  competences: { nom: string; bonus: number }[];
  equipement: string[];
  /** États auxquels il est immunisé. */
  immunites: string[];
  sens: string[];
  perceptionPassive: number;
  langues: string[];
  /** Fraction telle qu'on la lit : « 1/8 », « 2 ». */
  fp: string;
  px: number;
  traits: { nom: string; texte: string }[];
  actions: { nom: string; texte: string }[];
  actionsBonus: { nom: string; texte: string }[];
  reactions: { nom: string; texte: string }[];
}

export const modificateur = (score: number): number => Math.floor((score - 10) / 2);
export const signe = (n: number): string => (n < 0 ? `−${-n}` : `+${n}`);
