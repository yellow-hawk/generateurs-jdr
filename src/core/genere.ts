// Rencontres, trésors et lieux générés : ce que gardent `donnees.rencontre`, `donnees.tresor` et `donnees.lieu` (MJ seul).
import type { Difficulte, Groupe } from "./donjon";

export interface ChoixRencontre {
  version: 1;
  niveau: number;
  personnages: number;
  difficulte: Difficulte;
  terrain: string;
  peuplement: string;
  groupes: Groupe[];
  px: number;
  budget: number;
  but: string;
  attitude: string;
  issue: string;
  usage: string;
  signe: string;
  /** Réglages imposés par le MJ. */
  contraintes: { terrain?: string; peuplement?: string; difficulte?: Difficulte; niveau?: number; personnages?: number };
  /** Pages visées, fixées à la création. */
  attaches: { lieu?: string; faction?: string; donjon?: string };
  tirages: Record<string, number>;
}

export interface ChoixTresor {
  version: 1;
  niveau: number;
  personnages: number;
  ampleur: string;
  style: string;
  histoire: string;
  cible?: string;
  lieu?: string;
  origine?: string;
  po: number;
  lignes: string[];
  magie: string[];
  contraintes: { ampleur?: string; rarete?: string; niveau?: number; personnages?: number };
  tirages: Record<string, number>;
}

export interface ChoixLieu {
  version: 1;
  genre: string;
  nom: string;
  vue: string;
  detail: string;
  probleme: string;
  parent?: string;
  contraintes: { genre?: string };
  tirages: Record<string, number>;
}
