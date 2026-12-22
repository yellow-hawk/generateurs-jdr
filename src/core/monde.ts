// Opérations sur le monde : ouvrir une page, remplir une case vide, lire les renvois.
import { sousGraine } from "./alea";
import { type BaseCarnet, nouvelId } from "./stockage";
import type { Entite, Lien, TypeEntite } from "./types";
import { pageReservee } from "./vue";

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

interface Attache {
  a: string;
  nature: string;
  libelle: string;
  libelleInverse?: string;
}

/**
 * Crée une page vide du type demandé, éventuellement attachée à une page existante.
 * Sa graine est un chemin stable : graine du parent / type / rang parmi les pages libres.
 * Les générateurs (lots D2 et suivants) rempliront ensuite ses données.
 */
export async function creerPageVide(
  db: BaseCarnet,
  mondeId: string,
  type: TypeEntite,
  nom: string,
  attache?: Attache,
): Promise<Entite> {
  return db.transaction("rw", [db.mondes, db.entites, db.liens], async () => {
    const parent = await graineParent(db, mondeId, attache?.a);
    const prefixe = sousGraine(parent.graine, `${type}/libre-`);
    const rangs = (await db.entites.where("mondeId").equals(mondeId).toArray())
      .filter((e) => e.graine.startsWith(prefixe))
      .map((e) => Number(e.graine.slice(prefixe.length)))
      .filter(Number.isInteger);
    const rang = Math.max(0, ...rangs) + 1;
    return ajouterPage(db, mondeId, type, nom, `${prefixe}${rang}`, parent.mjSeul, attache);
  });
}

/**
 * « Créer ici » : la case vide devient une page vide reliée, et la case disparaît.
 * La case est relue dans la transaction : si elle a déjà servi, rien n'est créé (undefined).
 */
export async function remplirCase(db: BaseCarnet, caseId: string): Promise<Entite | undefined> {
  return db.transaction("rw", [db.mondes, db.entites, db.liens, db.cases], async () => {
    const c = await db.cases.get(caseId);
    if (!c) return undefined;
    await db.cases.delete(c.id);
    const parent = await graineParent(db, c.mondeId, c.surEntite);
    const graine = sousGraine(parent.graine, `${c.type}/case-${c.id}`);
    return ajouterPage(db, c.mondeId, c.type, c.libelle, graine, parent.mjSeul || c.mjSeul === true, {
      a: c.surEntite,
      nature: c.natureLien,
      libelle: c.raison,
    });
  });
}

/** Graine d'où part le chemin de la nouvelle page : celle de la page parente, sinon celle du monde. */
async function graineParent(db: BaseCarnet, mondeId: string, parentId?: string): Promise<{ graine: string; mjSeul: boolean }> {
  if (parentId === undefined) {
    const m = await db.mondes.get(mondeId);
    if (!m) throw new Error(`Monde introuvable : ${mondeId}`);
    return { graine: m.graine, mjSeul: false };
  }
  const p = await db.entites.get(parentId);
  if (!p || p.mondeId !== mondeId) throw new Error(`Page introuvable : ${parentId}`);
  return { graine: p.graine, mjSeul: pageReservee(p) };
}

/** Écrit la page et son lien. À appeler dans une transaction. */
async function ajouterPage(
  db: BaseCarnet,
  mondeId: string,
  type: TypeEntite,
  nom: string,
  graine: string,
  mjSeul: boolean,
  attache?: Attache,
): Promise<Entite> {
  const m = await db.mondes.get(mondeId);
  if (!m) throw new Error(`Monde introuvable : ${mondeId}`);
  const reserve = mjSeul ? { mjSeul: true } : {};
  const entite: Entite = {
    id: nouvelId(type),
    mondeId,
    type,
    nom,
    donnees: { vide: true },
    creeSeance: m.seanceEnCours,
    graine,
    folio: m.prochainFolio,
    ...reserve,
  };
  await db.entites.add(entite);
  await db.mondes.update(mondeId, { prochainFolio: m.prochainFolio + 2 });
  if (attache) {
    const { a, ...reste } = attache;
    await db.liens.add({ id: nouvelId("lien"), mondeId, de: a, vers: entite.id, ...reste, ...reserve });
  }
  return entite;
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
