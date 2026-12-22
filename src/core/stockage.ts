// Stockage local du carnet : IndexedDB via Dexie.
// Rien ne quitte le navigateur ; la sauvegarde fichier passe par l'export JSON.
import Dexie, { type Table } from "dexie";
import type { CaseVide, Entite, Lien, Monde, SauvegardeMonde } from "./types";
import { moderniser } from "../gen/stats/ancien";
import { lireSauvegarde } from "./sauvegarde";

/** Un geste annulable (Ctrl+Z) : ce qu'il faut retirer et ce qu'il faut remettre. N'entre pas dans les sauvegardes. */
export interface Geste {
  id?: number;
  mondeId: string;
  /** Page créée ou réécrite. */
  page: string;
  /** Page où revenir si celle-ci disparaît. */
  retour?: string;
  retirer: { entites: string[]; liens: string[]; cases: string[] };
  remettre: { entites: Entite[]; liens: Lien[]; cases: CaseVide[] };
  monde?: { prochainFolio: number; pageOuverte?: string };
}

export class BaseCarnet extends Dexie {
  mondes!: Table<Monde, string>;
  entites!: Table<Entite, string>;
  liens!: Table<Lien, string>;
  cases!: Table<CaseVide, string>;
  journal!: Table<Geste, number>;

  constructor(nom = "generateurs-jdr") {
    super(nom);
    this.version(1).stores({
      mondes: "id",
      entites: "id, mondeId, type",
      liens: "id, mondeId, de, vers",
      cases: "id, mondeId, surEntite",
    });
    this.version(2).stores({ journal: "++id, mondeId" });
    // Passage aux règles 2024 : anciens blocs de stats et demi-orcs mis à jour à l'ouverture.
    this.version(3).upgrade(async (tx) => {
      await tx.table("entites").toCollection().modify((e: { donnees: unknown }) => {
        e.donnees = moderniser(e.donnees);
      });
      await tx.table("journal").clear();
    });
  }
}

export const base = new BaseCarnet();

/** Identifiant unique (tiré au hasard : ne jamais le mettre dans une graine). */
export function nouvelId(prefixe: string): string {
  const brut =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
  return `${prefixe}-${brut.slice(0, 8)}`;
}

export async function exporterMonde(db: BaseCarnet, mondeId: string): Promise<SauvegardeMonde> {
  const monde = await db.mondes.get(mondeId);
  if (!monde) throw new Error(`Monde introuvable : ${mondeId}`);
  const [entites, liens, cases] = await Promise.all([
    db.entites.where("mondeId").equals(mondeId).sortBy("folio"),
    db.liens.where("mondeId").equals(mondeId).toArray(),
    db.cases.where("mondeId").equals(mondeId).toArray(),
  ]);
  return {
    format: "generateurs-jdr/monde",
    version: 1,
    exporteLe: new Date().toISOString(),
    monde,
    entites,
    liens,
    cases,
  };
}

/** Le fichier contient un monde déjà présent : il faut l'accord du MJ pour le remplacer. */
export class MondeDejaPresent extends Error {
  constructor(readonly present: Monde) {
    super(`Le carnet « ${present.nom} » existe déjà.`);
  }
}

/** Un fichier d'avant les règles 2024 est mis à jour avant d'être vérifié. */
function moderniserFichier(brut: unknown): unknown {
  const liste = (brut as { entites?: unknown } | null)?.entites;
  if (!Array.isArray(liste)) return brut;
  return { ...(brut as object), entites: liste.map((e: unknown) => (typeof e === "object" && e !== null && "donnees" in e ? { ...e, donnees: moderniser(e.donnees) } : e)) };
}

/**
 * Ajoute le monde d'une sauvegarde. Fichier entièrement vérifié d'abord, puis contrôles
 * de collision et écriture dans une seule transaction : un refus ne change rien.
 * Le même monde (même id, même graine) n'est remplacé que si `remplacer` est vrai.
 */
export async function importerMonde(db: BaseCarnet, brut: unknown, remplacer = false): Promise<Monde> {
  const s = lireSauvegarde(moderniserFichier(brut));
  const id = s.monde.id;
  await db.transaction("rw", [db.mondes, db.entites, db.liens, db.cases, db.journal], async () => {
    const present = await db.mondes.get(id);
    if (present && present.graine !== s.monde.graine)
      throw new Error(`Un autre monde utilise déjà cet identifiant (« ${present.nom} »).`);
    const deja = [
      ...(await db.entites.bulkGet(s.entites.map((x) => x.id))),
      ...(await db.liens.bulkGet(s.liens.map((x) => x.id))),
      ...(await db.cases.bulkGet(s.cases.map((x) => x.id))),
    ];
    const pris = deja.find((x) => x && x.mondeId !== id);
    if (pris) throw new Error(`L'élément « ${pris.id} » appartient déjà à un autre monde du carnet.`);
    if (present && !remplacer) throw new MondeDejaPresent(present);
    if (present) await supprimerContenu(db, id);
    await db.mondes.add(s.monde);
    await db.entites.bulkAdd(s.entites);
    await db.liens.bulkAdd(s.liens);
    await db.cases.bulkAdd(s.cases);
  });
  return s.monde;
}

async function supprimerContenu(db: BaseCarnet, mondeId: string): Promise<void> {
  await db.entites.where("mondeId").equals(mondeId).delete();
  await db.liens.where("mondeId").equals(mondeId).delete();
  await db.cases.where("mondeId").equals(mondeId).delete();
  // Les gestes d'avant ne correspondent plus à rien.
  await db.journal.where("mondeId").equals(mondeId).delete();
  await db.mondes.delete(mondeId);
}
