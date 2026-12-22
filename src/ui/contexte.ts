// État partagé du carnet : le monde chargé, la page affichée, la version (joueurs ou MJ).
import { createContext, useContext } from "react";
import type { CaseVide, Entite, Lien, Monde } from "../core/types";
import { filtrerPourVue, type ContenuMonde, type Vue } from "../core/vue";
import { cartesDe, type CarteDispo } from "./cartes/catalogue";

/** Écrans du carnet ; les 5 premiers correspondent aux marque-pages 1 à 5. */
export type Route =
  | { ecran: "sommaire" }
  | { ecran: "cartes"; id?: string }
  | { ecran: "page"; id: string }
  | { ecran: "nouvelle" }
  | { ecran: "ameliorations" }
  /** Adresse neutre d'une page ou d'une carte réservée au MJ : elle ne dit ni son nom, ni son type. */
  | { ecran: "repere"; cle: string };

/** Les données sont déjà filtrées pour la vue : les pages peuvent tout afficher. */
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
  /** Cartes ouvrables dans cette vue. Calculées à la demande. */
  cartes: () => CarteDispo[];
  /** Plein écran joueurs : cette carte, ou celle de la page affichée. */
  montrer: (carte?: string) => void;
  /** Affiche un autre monde de la base (après un import). */
  ouvrirMonde: (id: string) => void;
}

/** Données du carnet telles que la vue a le droit de les voir. */
export function donneesPourVue(c: ContenuMonde, vue: Vue): Pick<EtatCarnet, "monde" | "entites" | "liens" | "cases" | "vue" | "cartes" | "montrer"> {
  const f = filtrerPourVue(c, vue);
  let liste: CarteDispo[] | undefined;
  // `montrer` ne fait rien hors de l'application (rendu d'une page seule dans les tests).
  return { monde: f.monde, entites: new Map(f.entites.map((e) => [e.id, e])), liens: f.liens, cases: f.cases, vue, cartes: () => (liste ??= cartesDe(c, vue)), montrer: () => {} };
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
    case "repere":
      return `#/r/${r.cle}`;
    default:
      return `#/${r.ecran}`;
  }
}

/** Adresse mal encodée (« %E0 ») : ignorée, on retombe sur le sommaire. */
function decoder(s: string): string | undefined {
  try {
    return decodeURIComponent(s);
  } catch {
    return undefined;
  }
}

export function hashVersRoute(h: string): Route {
  const [, ecran, id] = h.replace(/^#/, "").split("/");
  const idDecode = id ? decoder(id) : undefined;
  if (ecran === "page" && idDecode) return { ecran: "page", id: idDecode };
  if (ecran === "cartes") return { ecran: "cartes", id: idDecode };
  if (ecran === "r" && idDecode) return { ecran: "repere", cle: idDecode };
  if (ecran === "nouvelle" || ecran === "ameliorations") return { ecran };
  return { ecran: "sommaire" };
}

/** Repère neutre d'une route : le même à chaque visite, sans rien laisser lire dans l'historique du navigateur. */
export function repereDe(r: Route, graine: string): string {
  let h = 5381;
  for (const c of `${graine}|${routeVersHash(r)}`) h = ((h * 33) ^ c.codePointAt(0)!) >>> 0;
  return h.toString(36);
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
