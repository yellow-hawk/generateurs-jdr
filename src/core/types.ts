// Modèle du monde : tout ce que le carnet contient.
// Une entité est une page du carnet ; un lien est un renvoi entre deux pages ;
// une case vide est ce qu'une règle attend et qui n'existe pas encore.

import type { Donjon, PlanVu } from "./donjon";
import type { ChoixLieu, ChoixRencontre, ChoixTresor } from "./genere";
import type { Apparence, BlocStats, ChoixPnj, Element } from "./pnj";

export const TYPES_ENTITE = [
  "pnj",
  "lieu",
  "faction",
  "objet",
  "donjon",
  "rencontre",
  "carte",
  "amelioration",
] as const;

export type TypeEntite = (typeof TYPES_ENTITE)[number];

/** Morceau de texte. Accepte les renvois [[id|texte]] ; mjSeul le réserve à la version MJ. */
export type Fragment = string | { texte: string; mjSeul?: boolean };
/** Un paragraphe : un seul morceau, ou plusieurs mis bout à bout. */
export type Texte = Fragment | Fragment[];

/** Un fait affiché sur la page (« CA » : « 12 (armure de cuir) »). */
export interface Fait {
  libelle: string;
  valeur: string;
  /** Visible en version MJ seulement. */
  mjSeul?: boolean;
  /** Élément du PNJ que ce fait raconte : le MJ peut en tirer un autre. */
  element?: Element;
}

/**
 * Données libres d'une entité. Les générateurs (lots D2 et suivants)
 * y rangeront leurs propres champs ; le socle n'en lit que quelques-uns.
 */
export interface DonneesEntite {
  /** Une ligne sous le titre (« Humaine, 46 ans. Receleuse… »). */
  resume?: Texte;
  /** Paragraphes. */
  texte?: Texte[];
  faits?: Fait[];
  /** Vraie tant que la page a été créée depuis une case vide sans générateur. */
  vide?: boolean;
  /** Choix du générateur de PNJ (MJ seul). */
  pnj?: ChoixPnj;
  /** De quoi dessiner le portrait (lot D5). Les joueurs la reçoivent sans les causes. */
  apparence?: Apparence;
  /** Bloc de stats 5e (MJ seul). */
  stats?: BlocStats;
  /** Donjon complet (MJ seul) ; les joueurs reçoivent `plan`, réduit à ce que le groupe a exploré. */
  donjon?: Donjon;
  plan?: PlanVu;
  rencontre?: ChoixRencontre;
  tresor?: ChoixTresor;
  lieu?: ChoixLieu;
  /** Rang de la visite du groupe dans ce lieu : il trace le trajet sur le relevé d'exploration. */
  visite?: number;
  [cle: string]: unknown;
}

export interface Entite {
  id: string;
  mondeId: string;
  type: TypeEntite;
  nom: string;
  donnees: DonneesEntite;
  /** Séance pendant laquelle la page a été écrite. */
  creeSeance: number;
  /** Sous-graine propre à l'entité (même graine = même contenu généré). Jamais de hasard ni de date dedans. */
  graine: string;
  /** Numéro de page dans le carnet. */
  folio: number;
  /** Page entière réservée au MJ. */
  mjSeul?: boolean;
}

export interface Lien {
  id: string;
  mondeId: string;
  /** Entité d'où part le renvoi. */
  de: string;
  /** Entité vers laquelle il pointe. */
  vers: string;
  /** Nature du lien (« vit-a », « membre-de », « possede », « secret »…). */
  nature: string;
  /** Relation lue depuis « de » (« tient l'Auberge du Bac »). */
  libelle: string;
  /** Relation lue depuis « vers », si elle diffère. */
  libelleInverse?: string;
  /** Précision affichée sous le nom (« Perspicacité DD 14 »). */
  detail?: string;
  /** Renvoi visible en version MJ seulement (secrets). */
  mjSeul?: boolean;
  /** Règle du générateur qui a posé ce lien (« metier », « motivation », « secret »…). */
  source?: string;
}

export interface CaseVide {
  /** Doit être stable (issu de la règle, pas tiré au hasard) : il entre dans la graine de la page créée. */
  id: string;
  mondeId: string;
  /** Entité sur laquelle la règle attend quelque chose. */
  surEntite: string;
  /** Type de l'entité attendue. */
  type: TypeEntite;
  /** Ce qui est attendu (« Son acheteur, aux Écorces »). */
  libelle: string;
  /** Pourquoi la règle l'attend (« une receleuse a un acheteur de l'autre côté »). */
  raison: string;
  /** Nature du lien créé quand la case est remplie. */
  natureLien: string;
  /** Case visible en version MJ seulement ; la page créée le sera aussi. */
  mjSeul?: boolean;
  /** Rôle attendu, pour le générateur (« acheteur », « apprenti »…). Sinon il est déduit du libellé. */
  role?: string;
  /** Règle du générateur qui a posé cette case. */
  source?: string;
}

export interface Monde {
  id: string;
  nom: string;
  graine: string;
  niveauGroupe: number;
  seanceEnCours: number;
  /** Lieu où se trouve le groupe : la phrase y range ses résultats (lot D4). */
  lieuDuGroupe?: string;
  description?: string;
  /** Dernière page d'entité ouverte (marque-page 3). */
  pageOuverte?: string;
  /** Pages ouvertes récemment, la plus récente d'abord. */
  recents: string[];
  prochainFolio: number;
}

/** Contenu complet d'un monde, tel qu'il est sauvegardé en fichier. */
export interface SauvegardeMonde {
  format: "generateurs-jdr/monde";
  version: 1;
  exporteLe: string;
  monde: Monde;
  entites: Entite[];
  liens: Lien[];
  cases: CaseVide[];
}
