// Opérations sur le monde : ouvrir une page, remplir une case vide, lire les renvois.
import { sousGraine } from "./alea";
import { type BaseCarnet, type Geste, nouvelId } from "./stockage";
import type { CaseVide, DonneesEntite, Entite, Lien, Monde, TypeEntite } from "./types";
import { reserveTransmise, type ContenuMonde } from "./vue";

/** Nombre de pages récentes gardées pour le sommaire. */
const MAX_RECENTS = 6;

/** Nombre de gestes gardés pour Ctrl+Z, par monde. */
const MAX_JOURNAL = 30;

/** Dans une rédaction, désigne la page en train d'être écrite. */
export const SOI = "@soi";

/** Ce qu'un générateur rend : le contenu de la page, ses liens et ses cases vides. */
export interface Redaction {
  nom: string;
  donnees: DonneesEntite;
  /** `de` ou `vers` vaut SOI pour la page elle-même. */
  liens: Omit<Lien, "mondeId">[];
  cases: Omit<CaseVide, "mondeId">[];
  /** Page entière réservée au MJ (rencontre à venir, trésor à trouver). */
  mjSeul?: boolean;
}

/** Écrit une page à partir du carnet et d'une graine. Doit être pur : appelé dans la transaction. */
export type Redacteur = (contexte: { contenu: ContenuMonde; graine: string; cas?: CaseVide }) => Redaction;

/** Contenu complet d'un monde, lu d'un seul coup. */
export async function lireContenu(db: BaseCarnet, mondeId: string): Promise<ContenuMonde> {
  const [monde, entites, liens, cases] = await Promise.all([
    db.mondes.get(mondeId),
    db.entites.where("mondeId").equals(mondeId).toArray(),
    db.liens.where("mondeId").equals(mondeId).toArray(),
    db.cases.where("mondeId").equals(mondeId).toArray(),
  ]);
  if (!monde) throw new Error(`Monde introuvable : ${mondeId}`);
  return { monde, entites, liens, cases };
}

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
 * Graine de la prochaine page libre : graine du parent / type / rang parmi les pages libres.
 * `variante` : nouveau tirage demandé par le MJ pour la même place (bouton « Nouvelle graine »).
 */
export function graineLibre(contenu: Pick<ContenuMonde, "monde" | "entites">, type: TypeEntite, parentId?: string, variante = 0): string {
  const parent = parentId === undefined ? contenu.monde : contenu.entites.find((e) => e.id === parentId);
  if (!parent) throw new Error(`Page introuvable : ${parentId}`);
  const prefixe = sousGraine(parent.graine, `${type}/libre-`);
  const rangs = contenu.entites
    .filter((e) => e.graine.startsWith(prefixe))
    .map((e) => /^(\d+)(?:~\d+)?$/.exec(e.graine.slice(prefixe.length))?.[1])
    .map(Number)
    .filter(Number.isInteger);
  return `${prefixe}${rangs.reduce((m, r) => Math.max(m, r), 0) + 1}${variante ? `~${variante}` : ""}`;
}

/** Graine de la page qui remplira une case : ne dépend que de la page parente et de la case. */
export const graineCase = (parent: Pick<Entite, "graine">, c: Pick<CaseVide, "id" | "type">): string => sousGraine(parent.graine, `${c.type}/case-${c.id}`);

const tables = (db: BaseCarnet) => [db.mondes, db.entites, db.liens, db.cases, db.journal];

/**
 * Crée une page du type demandé, éventuellement attachée à une page existante.
 * Vide, ou écrite par `rediger` (qui pose alors lui-même ses liens).
 */
export async function creerPageVide(
  db: BaseCarnet,
  mondeId: string,
  type: TypeEntite,
  nom: string,
  attache?: Attache,
  options: { rediger?: Redacteur; variante?: number } = {},
): Promise<Entite> {
  return db.transaction("rw", tables(db), async () => {
    const contenu = await lireContenu(db, mondeId);
    const parent = attache && contenu.entites.find((e) => e.id === attache.a);
    const graine = graineLibre(contenu, type, attache?.a, options.variante);
    const redaction = options.rediger?.({ contenu, graine });
    return ajouterPage(db, contenu.monde, type, nom, graine, !!parent && reserveTransmise(parent), { attache, redaction });
  });
}

/**
 * « Créer ici » : la case vide devient une page reliée, et la case disparaît.
 * La case est relue dans la transaction : si elle a déjà servi, rien n'est créé (undefined).
 */
export async function remplirCase(db: BaseCarnet, caseId: string, rediger?: Redacteur): Promise<Entite | undefined> {
  return db.transaction("rw", tables(db), async () => {
    const c = await db.cases.get(caseId);
    if (!c) return undefined;
    const contenu = await lireContenu(db, c.mondeId);
    const parent = contenu.entites.find((e) => e.id === c.surEntite);
    if (!parent) throw new Error(`Page introuvable : ${c.surEntite}`);
    const graine = graineCase(parent, c);
    const redaction = rediger?.({ contenu, graine, cas: c });
    await db.cases.delete(c.id);
    return ajouterPage(db, contenu.monde, c.type, c.libelle, graine, reserveTransmise(parent) || c.mjSeul === true, {
      attache: { a: c.surEntite, nature: c.natureLien, libelle: c.raison },
      redaction,
      caseRemplie: c,
    });
  });
}

/** Écrit la page, ses liens, ses cases, et de quoi l'annuler. À appeler dans une transaction. */
async function ajouterPage(
  db: BaseCarnet,
  m: Monde,
  type: TypeEntite,
  nom: string,
  graine: string,
  mjSeul: boolean,
  { attache, redaction, caseRemplie }: { attache?: Attache; redaction?: Redaction; caseRemplie?: CaseVide },
): Promise<Entite> {
  const mondeId = m.id;
  mjSeul ||= redaction?.mjSeul === true;
  const reserve = mjSeul ? { mjSeul: true } : {};
  const entite: Entite = {
    id: nouvelId(type),
    mondeId,
    type,
    nom: redaction?.nom ?? nom,
    donnees: redaction?.donnees ?? { vide: true },
    creeSeance: m.seanceEnCours,
    graine,
    folio: m.prochainFolio,
    ...reserve,
  };
  const soi = (id: string) => (id === SOI ? entite.id : id);
  const liens: Lien[] = [];
  if (redaction) liens.push(...redaction.liens.map((l) => ({ ...l, de: soi(l.de), vers: soi(l.vers), mondeId, ...reserve })));
  else if (attache) {
    const { a, ...reste } = attache;
    liens.push({ id: nouvelId("lien"), mondeId, de: a, vers: entite.id, ...reste, ...reserve });
  }
  const cases = (redaction?.cases ?? []).map((c) => ({ ...c, surEntite: soi(c.surEntite), mondeId }));
  await db.entites.add(entite);
  await db.liens.bulkAdd(liens);
  await db.cases.bulkAdd(cases);
  await db.mondes.update(mondeId, { prochainFolio: m.prochainFolio + 2 });
  await noter(db, {
    mondeId,
    page: entite.id,
    retour: attache?.a,
    retirer: { entites: [entite.id], liens: liens.map((l) => l.id), cases: cases.map((c) => c.id) },
    remettre: { entites: [], liens: [], cases: caseRemplie ? [caseRemplie] : [] },
    monde: { prochainFolio: m.prochainFolio, pageOuverte: m.pageOuverte },
  });
  return entite;
}

async function noter(db: BaseCarnet, g: Geste): Promise<void> {
  await db.journal.add(g);
  const cles = await db.journal.where("mondeId").equals(g.mondeId).primaryKeys();
  if (cles.length > MAX_JOURNAL) await db.journal.bulkDelete(cles.sort((x, y) => x - y).slice(0, cles.length - MAX_JOURNAL));
}

/**
 * Remplace une partie d'une page écrite par un générateur : ses données, et les liens et cases
 * posés par les règles citées dans `sources`. Le reste du carnet ne bouge pas, sauf le nom là où il est cité.
 */
export async function reecrirePage(db: BaseCarnet, entiteId: string, sources: string[], rediger: (contenu: ContenuMonde, e: Entite) => Redaction): Promise<Entite> {
  return db.transaction("rw", tables(db), async () => {
    const lue = await db.entites.get(entiteId);
    if (!lue) throw new Error(`Page introuvable : ${entiteId}`);
    const contenu = await lireContenu(db, lue.mondeId);
    const r = rediger(contenu, lue);
    const soi = (id: string) => (id === SOI ? lue.id : id);
    const change = (x: { source?: string }) => x.source !== undefined && sources.includes(x.source);
    const reserve = lue.mjSeul ? { mjSeul: true } : {};
    const vieux = {
      liens: contenu.liens.filter((l) => l.de === lue.id && change(l)),
      cases: contenu.cases.filter((c) => c.surEntite === lue.id && change(c)),
    };
    const neufs = {
      liens: r.liens.filter(change).map((l) => ({ ...l, de: soi(l.de), vers: soi(l.vers), mondeId: lue.mondeId, ...reserve })),
      // Une case déjà remplie ne se rouvre pas.
      cases: r.cases
        .filter((c) => change(c) && !contenu.entites.some((e) => e.graine === graineCase(lue, c)))
        .map((c) => ({ ...c, surEntite: soi(c.surEntite), mondeId: lue.mondeId })),
    };
    const entite: Entite = { ...lue, nom: r.nom, donnees: r.donnees };
    const citent = r.nom === lue.nom ? [] : contenu.entites.filter((e) => e.id !== lue.id && JSON.stringify(e.donnees).includes(`[[${lue.id}|`));
    const recits = citent.map((e) => ({ ...e, donnees: renommer(e.donnees, lue.id, lue.nom, r.nom) }));
    await db.liens.bulkDelete(vieux.liens.map((l) => l.id));
    await db.cases.bulkDelete(vieux.cases.map((c) => c.id));
    await db.liens.bulkAdd(neufs.liens);
    await db.cases.bulkAdd(neufs.cases);
    await db.entites.bulkPut([entite, ...recits]);
    await noter(db, {
      mondeId: lue.mondeId,
      page: lue.id,
      retirer: { entites: [], liens: neufs.liens.map((l) => l.id), cases: neufs.cases.map((c) => c.id) },
      remettre: { entites: [lue, ...citent], ...vieux },
    });
    return entite;
  });
}

/** Remplace le nom d'une page dans les renvois en ligne d'une autre. */
function renommer(d: DonneesEntite, id: string, avant: string, apres: string): DonneesEntite {
  return JSON.parse(JSON.stringify(d).replaceAll(JSON.stringify(`[[${id}|${avant}]]`).slice(1, -1), JSON.stringify(`[[${id}|${apres}]]`).slice(1, -1))) as DonneesEntite;
}

/**
 * Ctrl+Z : défait le dernier geste (page créée ou élément tiré à nouveau). Les gestes se défont du plus récent
 * au plus ancien, donc rien de plus récent ne dépend de ce qu'on retire.
 */
export async function annulerDernier(db: BaseCarnet, mondeId: string): Promise<Geste | undefined> {
  return db.transaction("rw", tables(db), async () => {
    const cle = (await db.journal.where("mondeId").equals(mondeId).primaryKeys()).reduce((m, k) => Math.max(m, k), 0);
    const g = cle ? await db.journal.get(cle) : undefined;
    const m = await db.mondes.get(mondeId);
    if (!g || !m) return undefined;
    await db.journal.delete(cle);
    await db.entites.bulkDelete(g.retirer.entites);
    await db.liens.bulkDelete(g.retirer.liens);
    await db.cases.bulkDelete(g.retirer.cases);
    await db.entites.bulkPut(g.remettre.entites);
    await db.liens.bulkPut(g.remettre.liens);
    await db.cases.bulkPut(g.remettre.cases);
    const parti = new Set(g.retirer.entites);
    if (g.monde)
      await db.mondes.update(mondeId, {
        prochainFolio: g.monde.prochainFolio,
        recents: m.recents.filter((r) => !parti.has(r)),
        pageOuverte: m.pageOuverte && parti.has(m.pageOuverte) ? g.monde.pageOuverte : m.pageOuverte,
      });
    return g;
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
