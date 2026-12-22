// Ce que l'interface demande aux générateurs. Les pages ne voient jamais le carnet complet :
// l'aperçu est calculé dessus, puis passe par le même filtre que le reste (core/vue.ts).
import { createContext, useContext } from "react";
import { graineLibre, renvoisDe, SOI, type RenvoiLu } from "../core/monde";
import type { Element } from "../core/pnj";
import type { CaseVide, Entite, TypeEntite } from "../core/types";
import { pageReservee, type ContenuMonde, type Vue } from "../core/vue";
import type { OptionsPnj } from "../gen/pnj/actions";
import { ContrainteImpossible, type Alternative } from "../gen/pnj/erreurs";
import { Contexte } from "../gen/pnj/generer";
import { genererPnj, type Regle } from "../gen/pnj/rediger";
import { donneesPourVue } from "./contexte";

export interface Apercu {
  /** La page telle qu'elle sera écrite, déjà filtrée. */
  entite?: Entite;
  renvois: RenvoiLu[];
  cases: CaseVide[];
  regles: Regle[];
  graine?: string;
  /** Réglages impossibles. */
  refus?: { message: string; alternatives: Alternative[] };
}

const ID_APERCU = "apercu";

/** Le PNJ que donneraient ces réglages, sans rien écrire. */
export function preparerApercu(contenu: ContenuMonde, vue: Vue, o: OptionsPnj): Apercu {
  try {
    const graine = graineLibre(contenu, "pnj", o.page, o.variante);
    const p = genererPnj({ contenu, graine, ...o });
    const parent = contenu.entites.find((e) => e.id === o.page);
    const mondeId = contenu.monde.id;
    const page: Entite = {
      id: ID_APERCU, mondeId, type: "pnj", nom: p.nom, donnees: p.donnees, creeSeance: contenu.monde.seanceEnCours, graine, folio: contenu.monde.prochainFolio,
      ...(parent && pageReservee(parent) ? { mjSeul: true } : {}),
    };
    const soi = (id: string) => (id === SOI ? ID_APERCU : id);
    const d = donneesPourVue(
      {
        monde: contenu.monde,
        entites: [...contenu.entites, page],
        liens: p.liens.map((l) => ({ ...l, mondeId, de: soi(l.de), vers: soi(l.vers) })),
        cases: p.cases.map((c) => ({ ...c, mondeId, surEntite: ID_APERCU })),
      },
      vue,
    );
    return { entite: d.entites.get(ID_APERCU), renvois: renvoisDe(ID_APERCU, d.liens, d.entites), cases: d.cases, regles: p.regles.filter((r) => vue === "mj" || !r.mjSeul), graine };
  } catch (e) {
    if (!(e instanceof ContrainteImpossible)) throw e;
    // Le détail peut citer une page réservée : les joueurs n'ont que le constat.
    const refus = vue === "mj" ? { message: e.message, alternatives: e.alternatives } : { message: "Ces réglages ne vont pas ensemble ici. Le détail est en version MJ.", alternatives: [] };
    return { renvois: [], cases: [], regles: [], refus };
  }
}

export interface Atelier {
  apercu: (o: OptionsPnj) => Apercu;
  /** Métiers qu'on peut exercer à cet endroit. */
  metiersPossibles: (o: OptionsPnj) => Set<string>;
  creerPnj: (o: OptionsPnj) => void;
  creerPage: (type: TypeEntite, nom: string, page?: Entite) => void;
  /** Tire à nouveau un élément d'un PNJ généré. */
  regenerer: (id: string, element: Element) => void;
}

export const metiersPossibles = (contenu: ContenuMonde, o: OptionsPnj): Set<string> =>
  new Set(new Contexte({ contenu, page: o.page, lieu: o.lieu }).postes().map((p) => p.metier.id));

export const AtelierContexte = createContext<Atelier | null>(null);
/** null hors de l'application (rendu d'une page seule dans les tests). */
export const useAtelier = (): Atelier | null => useContext(AtelierContexte);
