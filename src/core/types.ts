// Modèle du monde : tout ce que le carnet contient.
// Une entité est une page du carnet ; un lien est un renvoi entre deux pages ;
// une case vide est ce qu'une règle attend et qui n'existe pas encore.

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

/** Un fait affiché sur la page (« CA » : « 12 (armure de cuir) »). */
export interface Fait {
  libelle: string;
  valeur: string;
  /** Visible en version MJ seulement. */
  mjSeul?: boolean;
}

/**
 * Données libres d'une entité. Les générateurs (lots D2 et suivants)
 * y rangeront leurs propres champs ; le socle n'en lit que quelques-uns.
 */
export interface DonneesEntite {
  /** Une ligne sous le titre (« Humaine, 46 ans. Receleuse… »). Accepte les renvois [[id|texte]]. */
  resume?: string;
  /** Paragraphes. Accepte les renvois [[id|texte]]. */
  texte?: string[];
  faits?: Fait[];
  /** Vraie tant que la page a été créée depuis une case vide sans générateur. */
  vide?: boolean;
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
  /** Sous-graine propre à l'entité (même graine = même contenu généré). */
  graine: string;
  /** Numéro de page dans le carnet. */
  folio: number;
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
}

export interface CaseVide {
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
