// Lecture d'une sauvegarde : tout le fichier est vérifié avant la moindre écriture.
import { ATTITUDES, CARACS, ELEMENTS, MINES, PEUPLES, RANGS, STATUTS } from "./pnj";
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

function parmi(v: unknown, ou: string, valeurs: readonly string[]): void {
  if (!valeurs.includes(texte(v, ou))) refuser(ou, `valeur inconnue (${String(v)})`);
}
function nombre(v: unknown, ou: string): void {
  if (typeof v !== "number" || !Number.isFinite(v)) refuser(ou, "nombre attendu");
}
function textes(o: Objet, ou: string, champs: string[]): void {
  for (const c of champs) texte(o[c], `${ou}.${c}`);
}

/** Choix d'un PNJ généré. `reference` contrôle que les pages visées existent. */
function verifierPnj(v: unknown, ou: string, reference: (v: unknown, ou: string) => void): void {
  const x = objet(v, ou);
  if (x.version !== 1) refuser(`${ou}.version`, "version inconnue");
  parmi(x.genre, `${ou}.genre`, ["f", "m"]);
  parmi(x.peuple, `${ou}.peuple`, PEUPLES);
  parmi(x.rang, `${ou}.rang`, RANGS);
  parmi(x.attitude, `${ou}.attitude`, ATTITUDES);
  textes(x, ou, ["prenom", "famille", "metier", "maniere", "alignement", "profil", "carrure"]);
  facultatifs(x, ou, "string", ["role"]);
  if (x.statut !== undefined) parmi(x.statut, `${ou}.statut`, STATUTS);
  if (x.cas !== undefined) {
    const c = objet(x.cas, `${ou}.cas`);
    textes(c, `${ou}.cas`, ["libelle", "raison"]);
    facultatifs(c, `${ou}.cas`, "string", ["regle"]);
    facultatifs(c, `${ou}.cas`, "boolean", ["mjSeul"]);
  }
  entier(x.age, `${ou}.age`, 1);
  entier(x.niveauGroupe, `${ou}.niveauGroupe`, 1);
  if (x.caseMetier !== undefined) entier(x.caseMetier, `${ou}.caseMetier`);
  textes(objet(x.cheveux, `${ou}.cheveux`), `${ou}.cheveux`, ["couleur", "coupe"]);
  for (const c of ["poste", "lieu", "faction", "origine"]) if (x[c] !== undefined) reference(x[c], `${ou}.${c}`);
  for (const c of ["passe", "motivation", "secret"]) {
    const o = objet(x[c], `${ou}.${c}`);
    texte(o.id, `${ou}.${c}.id`);
    if (o.cible !== undefined) reference(o.cible, `${ou}.${c}.cible`);
  }
  liste(x.relations, `${ou}.relations`).forEach((r, i) => {
    const o = objet(r, `${ou}.relations[${i}]`);
    reference(o.id, `${ou}.relations[${i}].id`);
    texte(o.regle, `${ou}.relations[${i}].regle`);
  });
  for (const [cle, n] of Object.entries(objet(x.tirages, `${ou}.tirages`))) {
    parmi(cle, `${ou}.tirages`, ELEMENTS);
    entier(n, `${ou}.tirages.${cle}`);
  }
}

function verifierApparence(v: unknown, ou: string): void {
  const a = objet(v, ou);
  parmi(a.peuple, `${ou}.peuple`, PEUPLES);
  parmi(a.genre, `${ou}.genre`, ["f", "m"]);
  nombre(a.age, `${ou}.age`);
  nombre(a.ageHumain, `${ou}.ageHumain`);
  texte(a.carrure, `${ou}.carrure`);
  textes(objet(a.cheveux, `${ou}.cheveux`), `${ou}.cheveux`, ["couleur", "coupe"]);
  textes(objet(a.tenue, `${ou}.tenue`), `${ou}.tenue`, ["texte", "pigment"]);
  if (a.mine !== undefined) parmi(a.mine, `${ou}.mine`, MINES);
  if (a.visage !== undefined) entier(a.visage, `${ou}.visage`);
  for (const c of ["marques", "objets"])
    liste(a[c], `${ou}.${c}`).forEach((d, i) => {
      const o = objet(d, `${ou}.${c}[${i}]`);
      texte(o.texte, `${ou}.${c}[${i}].texte`);
      // Un détail lu dans une page écrite à la main n'a ni cause ni source.
      facultatifs(o, `${ou}.${c}[${i}]`, "string", ["cause"]);
      if (o.source !== undefined) parmi(o.source, `${ou}.${c}[${i}].source`, ["metier", "passe", "secret"]);
      parmi(o.visible, `${ou}.${c}[${i}].visible`, ["joueurs", "mj"]);
    });
}

function verifierStats(v: unknown, ou: string): void {
  const b = objet(v, ou);
  if (b.version !== 2) refuser(`${ou}.version`, "version inconnue");
  textes(b, ou, ["profil", "nature", "fp"]);
  for (const c of ["initiative", "vitesse", "maitrise", "perceptionPassive", "px"]) nombre(b[c], `${ou}.${c}`);
  const ca = objet(b.ca, `${ou}.ca`);
  nombre(ca.valeur, `${ou}.ca.valeur`);
  facultatifs(ca, `${ou}.ca`, "string", ["detail"]);
  const pv = objet(b.pv, `${ou}.pv`);
  nombre(pv.moyenne, `${ou}.pv.moyenne`);
  const des = objet(pv.des, `${ou}.pv.des`);
  for (const c of ["nombre", "faces", "bonus"]) nombre(des[c], `${ou}.pv.des.${c}`);
  if (b.escalade !== undefined) nombre(b.escalade, `${ou}.escalade`);
  for (const t of ["caracs", "sauvegardes"]) {
    const valeurs = objet(b[t], `${ou}.${t}`);
    for (const c of CARACS) nombre(valeurs[c], `${ou}.${t}.${c}`);
  }
  for (const c of ["equipement", "immunites", "sens", "langues"]) liste(b[c], `${ou}.${c}`).forEach((t, i) => texte(t, `${ou}.${c}[${i}]`));
  for (const c of ["competences"])
    liste(b[c], `${ou}.${c}`).forEach((x, i) => {
      const o = objet(x, `${ou}.${c}[${i}]`);
      texte(o.nom, `${ou}.${c}[${i}].nom`);
      nombre(o.bonus, `${ou}.${c}[${i}].bonus`);
    });
  for (const c of ["traits", "actions", "actionsBonus", "reactions"])
    liste(b[c], `${ou}.${c}`).forEach((x, i) => textes(objet(x, `${ou}.${c}[${i}]`), `${ou}.${c}[${i}]`, ["nom", "texte"]));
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
      if (o.element !== undefined) parmi(o.element, `${ou}.faits[${i}].element`, ELEMENTS);
    });
  facultatifs(d, ou, "boolean", ["vide"]);
  facultatifs(d, ou, "string", ["phrase", "date", "heure", "bloque", "utilise", "ajoute", "statut"]);
  if (d.cache !== undefined)
    liste(d.cache, `${ou}.cache`).forEach((c, i) => {
      const paire = liste(c, `${ou}.cache[${i}]`);
      if (paire.length !== 2) refuser(`${ou}.cache[${i}]`, "deux textes attendus");
      paire.forEach((t) => texte(t, `${ou}.cache[${i}]`));
    });
  if (d.apparence !== undefined) verifierApparence(d.apparence, `${ou}.apparence`);
  if (d.stats !== undefined) verifierStats(d.stats, `${ou}.stats`);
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
  // Les pages visées par un PNJ généré peuvent être plus loin dans le fichier : contrôle une fois toutes lues.
  (s.entites as Objet[]).forEach((e, i) => {
    const pnj = (e.donnees as Objet).pnj;
    if (pnj !== undefined) verifierPnj(pnj, `entites[${i}].donnees.pnj`, reference);
  });
  parcourir("liens", (o, ou) => {
    reference(o.de, `${ou}.de`);
    reference(o.vers, `${ou}.vers`);
    texte(o.nature, `${ou}.nature`);
    texte(o.libelle, `${ou}.libelle`);
    facultatifs(o, ou, "string", ["libelleInverse", "detail", "source"]);
  });
  parcourir("cases", (o, ou) => {
    reference(o.surEntite, `${ou}.surEntite`);
    if (!types.has(o.type)) refuser(`${ou}.type`, `type inconnu (${String(o.type)})`);
    plein(o.libelle, `${ou}.libelle`);
    texte(o.raison, `${ou}.raison`);
    texte(o.natureLien, `${ou}.natureLien`);
    facultatifs(o, ou, "string", ["role", "source"]);
  });
  recents.forEach((r, i) => reference(r, `monde.recents[${i}]`));
  if (m.lieuDuGroupe !== undefined) reference(m.lieuDuGroupe, "monde.lieuDuGroupe");
  if (m.pageOuverte !== undefined) reference(m.pageOuverte, "monde.pageOuverte");

  return brut as SauvegardeMonde;
}
