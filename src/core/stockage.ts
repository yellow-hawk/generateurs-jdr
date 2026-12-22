// Stockage local du carnet : IndexedDB via Dexie.
// Rien ne quitte le navigateur ; la sauvegarde fichier passe par l'export JSON.
import Dexie, { type Table } from "dexie";
import type { CaseVide, Entite, Lien, Monde, SauvegardeMonde } from "./types";
import { TYPES_ENTITE } from "./types";

export class BaseCarnet extends Dexie {
  mondes!: Table<Monde, string>;
  entites!: Table<Entite, string>;
  liens!: Table<Lien, string>;
  cases!: Table<CaseVide, string>;

  constructor(nom = "generateurs-jdr") {
    super(nom);
    this.version(1).stores({
      mondes: "id",
      entites: "id, mondeId, type",
      liens: "id, mondeId, de, vers",
      cases: "id, mondeId, surEntite",
    });
  }
}

export const base = new BaseCarnet();

/** Identifiant unique (les identifiants ne pèsent pas sur la génération). */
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

/** Vérifie qu'un objet lu dans un fichier est bien une sauvegarde de monde. */
export function lireSauvegarde(brut: unknown): SauvegardeMonde {
  const s = brut as Partial<SauvegardeMonde> | null;
  if (!s || typeof s !== "object") throw new Error("Le fichier ne contient pas un monde.");
  if (s.format !== "generateurs-jdr/monde") throw new Error("Ce fichier n'est pas une sauvegarde du carnet.");
  if (s.version !== 1) throw new Error(`Version de sauvegarde inconnue : ${String(s.version)}.`);
  if (!s.monde || typeof s.monde.id !== "string" || typeof s.monde.graine !== "string")
    throw new Error("Le monde n'a pas d'identifiant ou de graine.");
  if (!Array.isArray(s.entites) || !Array.isArray(s.liens) || !Array.isArray(s.cases))
    throw new Error("Il manque les entités, les liens ou les cases vides.");
  const types = new Set<string>(TYPES_ENTITE);
  const mauvaise = s.entites.find((e) => !types.has(e.type));
  if (mauvaise) throw new Error(`Type d'entité inconnu : ${String(mauvaise.type)}.`);
  const mondeId = s.monde.id;
  const etrangers = [...s.entites, ...s.liens, ...s.cases].filter((x) => x.mondeId !== mondeId);
  if (etrangers.length) throw new Error("Des éléments appartiennent à un autre monde.");
  return s as SauvegardeMonde;
}

/** Remplace le monde du même identifiant par le contenu de la sauvegarde. */
export async function importerMonde(db: BaseCarnet, brut: unknown): Promise<Monde> {
  const s = lireSauvegarde(brut);
  const id = s.monde.id;
  await db.transaction("rw", [db.mondes, db.entites, db.liens, db.cases], async () => {
    await supprimerContenu(db, id);
    await db.mondes.put(s.monde);
    await db.entites.bulkPut(s.entites);
    await db.liens.bulkPut(s.liens);
    await db.cases.bulkPut(s.cases);
  });
  return s.monde;
}

async function supprimerContenu(db: BaseCarnet, mondeId: string): Promise<void> {
  await db.entites.where("mondeId").equals(mondeId).delete();
  await db.liens.where("mondeId").equals(mondeId).delete();
  await db.cases.where("mondeId").equals(mondeId).delete();
  await db.mondes.delete(mondeId);
}
