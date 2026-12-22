// État partagé du carnet : le monde chargé, la page affichée, la version (joueurs ou MJ).
import { createContext, useContext } from "react";
import type { CaseVide, Entite, Lien, Monde } from "../core/types";

/** Écrans du carnet ; les 5 premiers correspondent aux marque-pages 1 à 5. */
export type Route =
  | { ecran: "sommaire" }
  | { ecran: "cartes"; id?: string }
  | { ecran: "page"; id: string }
  | { ecran: "nouvelle" }
  | { ecran: "ameliorations" };

export type Vue = "joueurs" | "mj";

export interface EtatCarnet {
  monde: Monde;
  entites: Map<string, Entite>;
  liens: Lien[];
  cases: CaseVide[];
  vue: Vue;
  route: Route;
  aller: (r: Route) => void;
  basculerVue: () => void;
  /** Crée la page attendue par une case vide, puis l'ouvre. */
  creerIci: (c: CaseVide) => void;
}

export const CarnetContexte = createContext<EtatCarnet | null>(null);

export function useCarnet(): EtatCarnet {
  const c = useContext(CarnetContexte);
  if (!c) throw new Error("useCarnet hors du carnet");
  return c;
}

/** Route <-> adresse (#/page/odile-varenne) : le bouton Précédent et le rechargement marchent. */
export function routeVersHash(r: Route): string {
  switch (r.ecran) {
    case "page":
      return `#/page/${encodeURIComponent(r.id)}`;
    case "cartes":
      return r.id ? `#/cartes/${encodeURIComponent(r.id)}` : "#/cartes";
    default:
      return `#/${r.ecran}`;
  }
}

export function hashVersRoute(h: string): Route {
  const [, ecran, id] = h.replace(/^#/, "").split("/");
  const idDecode = id ? decodeURIComponent(id) : undefined;
  if (ecran === "page" && idDecode) return { ecran: "page", id: idDecode };
  if (ecran === "cartes") return { ecran: "cartes", id: idDecode };
  if (ecran === "nouvelle" || ecran === "ameliorations") return { ecran };
  return { ecran: "sommaire" };
}

/** Pigment et libellés de chaque type (passation §1). */
export const TYPES_AFFICHAGE = {
  pnj: { pluriel: "PNJ", pigment: "terre de Sienne brûlée", touche: "P" },
  lieu: { pluriel: "Lieux", pigment: "indigo", touche: "L" },
  faction: { pluriel: "Factions", pigment: "garance + indigo", touche: undefined },
  donjon: { pluriel: "Donjons", pigment: "vert de vessie", touche: undefined },
  objet: { pluriel: "Objets, trésors", pigment: "ocre jaune", touche: undefined },
  rencontre: { pluriel: "Rencontres", pigment: "vert de vessie", touche: "R" },
  carte: { pluriel: "Cartes", pigment: "indigo", touche: undefined },
  amelioration: { pluriel: "Améliorations", pigment: "garance", touche: undefined },
} as const;
