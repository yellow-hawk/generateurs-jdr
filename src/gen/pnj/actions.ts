// Écriture des PNJ dans le carnet : les générateurs restent purs, la base est touchée ici.
import type { Element } from "../../core/pnj";
import { creerPageVide, reecrirePage, remplirCase } from "../../core/monde";
import type { BaseCarnet } from "../../core/stockage";
import type { Entite } from "../../core/types";
import type { ContenuMonde } from "../../core/vue";
import { ContrainteImpossible, type Contraintes } from "./erreurs";
import { genererPnj, regenererPnj } from "./rediger";

/** « Créer ici » sur une case qui attend un PNJ. */
export const remplirCasePnj = (db: BaseCarnet, caseId: string, contraintes?: Contraintes): Promise<Entite | undefined> =>
  remplirCase(db, caseId, ({ contenu, graine, cas }) => genererPnj({ contenu, graine, cas, contraintes }));

export interface OptionsPnj {
  /** Page d'où on crée. */
  page?: string;
  lieu?: string;
  role?: string;
  contraintes?: Contraintes;
  /** Numéro de tirage (« Nouvelle graine »). */
  variante?: number;
}

/** Un PNJ sans case vide : depuis la page Nouvelle page, ou la touche P sur un lieu. */
export const creerPnj = (db: BaseCarnet, mondeId: string, o: OptionsPnj = {}): Promise<Entite> =>
  creerPageVide(db, mondeId, "pnj", "", o.page ? { a: o.page, nature: "attache", libelle: "" } : undefined, {
    variante: o.variante,
    rediger: ({ contenu, graine }) => genererPnj({ contenu, graine, ...o }),
  });

/** Liens et cases que chaque élément a posés. */
const SOURCES: Record<Element, string[]> = { nom: [], maniere: [], motivation: ["motivation"], secret: ["secret"], passe: ["secret"] };

/** Page déjà née de la case ouverte par le secret : changer le secret la rendrait incohérente. */
export function pageDuSecret(contenu: Pick<ContenuMonde, "entites">, e: Entite): Entite | undefined {
  return contenu.entites.find((x) => x.graine.startsWith(`${e.graine}/`) && /^[a-z]+\/case-c-[a-z0-9]+-secret-[a-z-]+$/.test(x.graine.slice(e.graine.length + 1)));
}

/** Tire à nouveau un seul élément d'un PNJ généré. */
export async function regenererElement(db: BaseCarnet, entiteId: string, element: Element): Promise<Entite> {
  return reecrirePage(db, entiteId, SOURCES[element], (contenu, e) => {
    if (element === "secret" || element === "passe") {
      const suite = pageDuSecret(contenu, e);
      if (suite) throw new ContrainteImpossible("element-verrouille", "element", `Son secret a déjà donné la page ${suite.nom}. Annulez-la d'abord (Ctrl+Z), ou gardez ce secret.`);
    }
    return regenererPnj(contenu, e, element);
  });
}
