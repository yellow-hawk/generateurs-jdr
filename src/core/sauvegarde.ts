// Lecture d'une sauvegarde : tout le fichier est vérifié avant la moindre écriture.
import { TYPES_ENTITE, type SauvegardeMonde } from "./types";

type Objet = Record<string, unknown>;

function refuser(ou: string, attendu: string): never {
  throw new Error(`${ou} : ${attendu}.`);
}

function objet(v: unknown, ou: string): Objet {
  if (typeof v !== "object" || v === null || Array.isArray(v)) refuser(ou, "objet attendu");
  return v as Objet;
}
function liste(v: unknown, ou: string): unknown[] {
  if (!Array.isArray(v)) refuser(ou, "liste attendue");
  return v as unknown[];
}
function texte(v: unknown, ou: string): string {
  if (typeof v !== "string") refuser(ou, "texte attendu");
  return v as string;
}
function plein(v: unknown, ou: string): string {
  if (texte(v, ou).trim() === "") refuser(ou, "texte vide");
  return v as string;
}
function entier(v: unknown, ou: string, min = 0): number {
  if (!Number.isSafeInteger(v) || (v as number) < min) refuser(ou, `nombre entier attendu (${min} ou plus)`);
  return v as number;
}
/** Champs facultatifs : absents, ou du bon type. */
function facultatifs(o: Objet, ou: string, type: "string" | "boolean", champs: string[]): void {
  for (const c of champs)
    if (o[c] !== undefined && typeof o[c] !== type) refuser(`${ou}.${c}`, type === "string" ? "texte attendu" : "vrai ou faux attendu");
}

function verifierFragments(v: unknown, ou: string): void {
  (Array.isArray(v) ? v : [v]).forEach((f: unknown, i) => {
    if (typeof f === "string") return;
    const o = objet(f, `${ou}[${i}]`);
    texte(o.texte, `${ou}[${i}].texte`);
    facultatifs(o, `${ou}[${i}]`, "boolean", ["mjSeul"]);
  });
}

function verifierDonnees(v: unknown, ou: string): void {
  const d = objet(v, ou);
  if (d.resume !== undefined) verifierFragments(d.resume, `${ou}.resume`);
  if (d.texte !== undefined) liste(d.texte, `${ou}.texte`).forEach((p, i) => verifierFragments(p, `${ou}.texte[${i}]`));
  if (d.faits !== undefined)
    liste(d.faits, `${ou}.faits`).forEach((f, i) => {
      const o = objet(f, `${ou}.faits[${i}]`);
      texte(o.libelle, `${ou}.faits[${i}].libelle`);
      texte(o.valeur, `${ou}.faits[${i}].valeur`);
      facultatifs(o, `${ou}.faits[${i}]`, "boolean", ["mjSeul"]);
    });
  facultatifs(d, ou, "boolean", ["vide"]);
  facultatifs(d, ou, "string", ["phrase", "date", "heure", "bloque", "utilise", "ajoute", "statut"]);
  if (d.cache !== undefined)
    liste(d.cache, `${ou}.cache`).forEach((c, i) => {
      const paire = liste(c, `${ou}.cache[${i}]`);
      if (paire.length !== 2) refuser(`${ou}.cache[${i}]`, "deux textes attendus");
      paire.forEach((t) => texte(t, `${ou}.cache[${i}]`));
    });
}

/** Vérifie qu'un objet lu dans un fichier est une sauvegarde complète et cohérente. */
export function lireSauvegarde(brut: unknown): SauvegardeMonde {
  if (typeof brut !== "object" || brut === null || Array.isArray(brut)) throw new Error("Le fichier ne contient pas un monde.");
  const s = brut as Objet;
  if (s.format !== "generateurs-jdr/monde") throw new Error("Ce fichier n'est pas une sauvegarde du carnet.");
  if (s.version !== 1) throw new Error(`Version de sauvegarde inconnue : ${String(s.version)}.`);

  const m = objet(s.monde, "monde");
  const mondeId = plein(m.id, "monde.id");
  plein(m.nom, "monde.nom");
  plein(m.graine, "monde.graine");
  entier(m.niveauGroupe, "monde.niveauGroupe", 1);
  entier(m.seanceEnCours, "monde.seanceEnCours");
  const prochainFolio = entier(m.prochainFolio, "monde.prochainFolio", 1);
  facultatifs(m, "monde", "string", ["description", "lieuDuGroupe", "pageOuverte"]);
  const recents = liste(m.recents, "monde.recents").map((r, i) => texte(r, `monde.recents[${i}]`));

  const types = new Set<unknown>(TYPES_ENTITE);
  /** Parcourt une liste : id unique, bon monde, puis champs propres. */
  const parcourir = (cle: "entites" | "liens" | "cases", verifier: (o: Objet, ou: string) => void): Set<string> => {
    const ids = new Set<string>();
    liste(s[cle], cle).forEach((v, i) => {
      const ou = `${cle}[${i}]`;
      const o = objet(v, ou);
      const id = plein(o.id, `${ou}.id`);
      if (ids.has(id)) refuser(`${ou}.id`, `identifiant en double (${id})`);
      ids.add(id);
      if (o.mondeId !== mondeId) refuser(`${ou}.mondeId`, "élément d'un autre monde");
      facultatifs(o, ou, "boolean", ["mjSeul"]);
      verifier(o, ou);
    });
    return ids;
  };

  const pages = parcourir("entites", (o, ou) => {
    if (!types.has(o.type)) refuser(`${ou}.type`, `type inconnu (${String(o.type)})`);
    plein(o.nom, `${ou}.nom`);
    plein(o.graine, `${ou}.graine`);
    entier(o.creeSeance, `${ou}.creeSeance`);
    if (entier(o.folio, `${ou}.folio`, 1) >= prochainFolio) refuser(`${ou}.folio`, "numéro de page au-delà de monde.prochainFolio");
    verifierDonnees(o.donnees, `${ou}.donnees`);
  });
  const reference = (v: unknown, ou: string): void => {
    if (!pages.has(texte(v, ou))) refuser(ou, `page introuvable (${String(v)})`);
  };
  parcourir("liens", (o, ou) => {
    reference(o.de, `${ou}.de`);
    reference(o.vers, `${ou}.vers`);
    texte(o.nature, `${ou}.nature`);
    texte(o.libelle, `${ou}.libelle`);
    facultatifs(o, ou, "string", ["libelleInverse", "detail"]);
  });
  parcourir("cases", (o, ou) => {
    reference(o.surEntite, `${ou}.surEntite`);
    if (!types.has(o.type)) refuser(`${ou}.type`, `type inconnu (${String(o.type)})`);
    plein(o.libelle, `${ou}.libelle`);
    texte(o.raison, `${ou}.raison`);
    texte(o.natureLien, `${ou}.natureLien`);
  });
  recents.forEach((r, i) => reference(r, `monde.recents[${i}]`));
  if (m.lieuDuGroupe !== undefined) reference(m.lieuDuGroupe, "monde.lieuDuGroupe");
  if (m.pageOuverte !== undefined) reference(m.pageOuverte, "monde.pageOuverte");

  return brut as SauvegardeMonde;
}
