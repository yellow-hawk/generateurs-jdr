// Opérations sur le monde : ouvrir une page, remplir une case vide, lire les renvois.
import { sousGraine } from "./alea";
import { type BaseCarnet, nouvelId } from "./stockage";
import type { CaseVide, Entite, Lien, TypeEntite } from "./types";

/** Nombre de pages récentes gardées pour le sommaire. */
const MAX_RECENTS = 6;

/** Note la page comme ouverte (marque-page 3) et la remonte dans les récentes. */
export async function ouvrirPage(db: BaseCarnet, mondeId: string, entiteId: string): Promise<void> {
  await db.transaction("rw", db.mondes, async () => {
    const m = await db.mondes.get(mondeId);
    if (!m) return;
    if (m.pageOuverte === entiteId && m.recents[0] === entiteId) return;
    const recents = [entiteId, ...m.recents.filter((r) => r !== entiteId)].slice(0, MAX_RECENTS);
    await db.mondes.update(mondeId, { pageOuverte: entiteId, recents });
  });
}

/**
 * Crée une page vide du type demandé, éventuellement attachée à une page existante.
 * Les générateurs (lots D2 et suivants) rempliront ensuite ses données.
 */
export async function creerPageVide(
  db: BaseCarnet,
  mondeId: string,
  type: TypeEntite,
  nom: string,
  attache?: { a: string; nature: string; libelle: string; libelleInverse?: string },
): Promise<Entite> {
  return db.transaction("rw", [db.mondes, db.entites, db.liens], async () => {
    const m = await db.mondes.get(mondeId);
    if (!m) throw new Error(`Monde introuvable : ${mondeId}`);
    const id = nouvelId(type);
    const entite: Entite = {
      id,
      mondeId,
      type,
      nom,
      donnees: { vide: true },
      creeSeance: m.seanceEnCours,
      graine: sousGraine(m.graine, `${type}/${id}`),
      folio: m.prochainFolio,
    };
    await db.entites.add(entite);
    await db.mondes.update(mondeId, { prochainFolio: m.prochainFolio + 2 });
    if (attache) {
      const lien: Lien = {
        id: nouvelId("lien"),
        mondeId,
        de: attache.a,
        vers: id,
        nature: attache.nature,
        libelle: attache.libelle,
        libelleInverse: attache.libelleInverse,
      };
      await db.liens.add(lien);
    }
    return entite;
  });
}

/** « Créer ici » : la case vide devient une page vide reliée, et la case disparaît. */
export async function remplirCase(db: BaseCarnet, caseVide: CaseVide): Promise<Entite> {
  return db.transaction("rw", [db.mondes, db.entites, db.liens, db.cases], async () => {
    const e = await creerPageVide(db, caseVide.mondeId, caseVide.type, caseVide.libelle, {
      a: caseVide.surEntite,
      nature: caseVide.natureLien,
      libelle: caseVide.raison,
    });
    await db.cases.delete(caseVide.id);
    return e;
  });
}

/** Un renvoi tel qu'il est lu depuis une page. */
export interface RenvoiLu {
  lien: Lien;
  autre: Entite;
  relation: string;
}

/** Tous les renvois d'une page, dans les deux sens. */
export function renvoisDe(entiteId: string, liens: Lien[], entites: Map<string, Entite>): RenvoiLu[] {
  const out: RenvoiLu[] = [];
  for (const l of liens) {
    if (l.de === entiteId) {
      const autre = entites.get(l.vers);
      if (autre) out.push({ lien: l, autre, relation: l.libelle });
    } else if (l.vers === entiteId) {
      const autre = entites.get(l.de);
      if (autre) out.push({ lien: l, autre, relation: l.libelleInverse ?? l.libelle });
    }
  }
  return out;
}
