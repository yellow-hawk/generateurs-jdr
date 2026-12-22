// Ce que l'interface demande aux générateurs. Les pages ne voient jamais le carnet complet :
// l'aperçu est calculé dessus, puis passe par le même filtre que le reste (core/vue.ts).
import { createContext, useContext } from "react";
import { graineLibre, renvoisDe, SOI, type RenvoiLu } from "../core/monde";
import type { Element } from "../core/pnj";
import type { CaseVide, Entite, TypeEntite } from "../core/types";
import { reserveTransmise, type ContenuMonde, type Vue } from "../core/vue";
import { rediger, type Demande, type Reglages, type TypeGenere } from "../gen/actions";
import type { Redaction } from "../core/monde";
import type { OptionsPnj } from "../gen/pnj/actions";
import { ContrainteImpossible, type Alternative } from "../gen/pnj/erreurs";
import { Contexte } from "../gen/pnj/generer";
import { genererPnj } from "../gen/pnj/rediger";
import type { Regle } from "../gen/regles";
import { donneesPourVue } from "./contexte";

export interface Apercu {
  /** La page telle qu'elle sera écrite, déjà filtrée. */
  entite?: Entite;
  renvois: RenvoiLu[];
  cases: CaseVide[];
  regles: Regle[];
  graine?: string;
  /** Réglages impossibles. */
  refus?: { message: string; alternatives: Alternative<object>[] };
}

const ID_APERCU = "apercu";

/** Le PNJ que donneraient ces réglages, sans rien écrire. */
export const preparerApercu = (contenu: ContenuMonde, vue: Vue, o: OptionsPnj): Apercu => preparer(contenu, vue, "pnj", o, (graine) => genererPnj({ contenu, graine, ...o }));

/** Le donjon, la rencontre, le trésor ou le lieu que donneraient ces réglages, sans rien écrire. */
export const preparerPage = (contenu: ContenuMonde, vue: Vue, d: Demande): Apercu =>
  preparer(contenu, vue, d.type, d, (graine) => rediger(d.type, { contenu, graine, page: d.page, contraintes: d.contraintes }));

function preparer(contenu: ContenuMonde, vue: Vue, type: TypeEntite, o: { page?: string; variante?: number }, ecrire: (graine: string) => Redaction & { regles: Regle[] }): Apercu {
  try {
    const graine = graineLibre(contenu, type, o.page, o.variante);
    const p = ecrire(graine);
    const parent = contenu.entites.find((e) => e.id === o.page);
    const mondeId = contenu.monde.id;
    const page: Entite = {
      id: ID_APERCU, mondeId, type, nom: p.nom, donnees: p.donnees, creeSeance: contenu.monde.seanceEnCours, graine, folio: contenu.monde.prochainFolio,
      ...(p.mjSeul || (parent && reserveTransmise(parent)) ? { mjSeul: true } : {}),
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
    const refus = vue === "mj" ? { message: e.message, alternatives: e.alternatives as Alternative<object>[] } : { message: "Ces réglages ne vont pas ensemble ici. Le détail est en version MJ.", alternatives: [] };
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
  /** Donjon, rencontre, trésor, lieu. */
  generes?: AtelierGeneres;
}

export interface AtelierGeneres {
  apercuPage: <T extends TypeGenere>(type: T, d: { page?: string; variante?: number; contraintes: Reglages[T] }) => Apercu;
  creerGenere: <T extends TypeGenere>(type: T, d: { page?: string; variante?: number; contraintes: Reglages[T] }) => void;
  /** Tire à nouveau un élément d'une page générée (« occupants », « scene », « s3 »…). */
  autre: (id: string, element: string) => void;
  equiper: (id: string) => void;
  explorer: (id: string, salle: string) => void;
  trouver: (id: string, passage: string) => void;
  visiter: (id: string) => void;
}

export const metiersPossibles = (contenu: ContenuMonde, o: OptionsPnj): Set<string> =>
  new Set(new Contexte({ contenu, page: o.page, lieu: o.lieu }).postes().map((p) => p.metier.id));

export const AtelierContexte = createContext<Atelier | null>(null);
/** null hors de l'application (rendu d'une page seule dans les tests). */
export const useAtelier = (): Atelier | null => useContext(AtelierContexte);
export const useGeneres = (): AtelierGeneres | undefined => useContext(AtelierContexte)?.generes;
