// Lecture d'une sauvegarde : tout le fichier est vérifié avant la moindre écriture.
import { ATTITUDES, CARACS, ELEMENTS, MINES, PEUPLES, RANGS, STATUTS } from "./pnj";
import { CREATURE } from "../gen/rencontre/bestiaire";
import { PEUPLEMENT } from "../gen/rencontre/peuplements";
import { OBJET } from "../gen/tresor/objets";
import { DIFFICULTES, TAILLES_DONJON, TYPES_DONJON } from "./donjon";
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
  for (const c of ["vitesses", "resistances", "vulnerabilites"]) if (b[c] !== undefined) liste(b[c], `${ou}.${c}`).forEach((t, i) => texte(t, `${ou}.${c}[${i}]`));
  for (const c of ["competences"])
    liste(b[c], `${ou}.${c}`).forEach((x, i) => {
      const o = objet(x, `${ou}.${c}[${i}]`);
      texte(o.nom, `${ou}.${c}[${i}].nom`);
      nombre(o.bonus, `${ou}.${c}[${i}].bonus`);
    });
  for (const c of ["traits", "actions", "actionsBonus", "reactions"])
    liste(b[c], `${ou}.${c}`).forEach((x, i) => textes(objet(x, `${ou}.${c}[${i}]`), `${ou}.${c}[${i}]`, ["nom", "texte"]));
}

const LISTE_TEXTES = (v: unknown, ou: string) => liste(v, ou).forEach((t, i) => texte(t, `${ou}[${i}]`));
function chaque(v: unknown, ou: string, verifier: (o: Objet, ou: string) => void): void {
  liste(v, ou).forEach((x, i) => verifier(objet(x, `${ou}[${i}]`), `${ou}[${i}]`));
}
const verifierTirages = (v: unknown, ou: string) => Object.entries(objet(v, ou)).forEach(([c, n]) => entier(n, `${ou}.${c}`));
const verifierCase = (v: unknown, ou: string) => {
  const c = liste(v, ou);
  if (c.length !== 2) refuser(ou, "deux nombres attendus");
  c.forEach((n) => entier(n, ou));
};
/** Un identifiant que les tables de cette version connaissent. */
const connu = (v: unknown, ou: string, table: Record<string, unknown>) => void (Object.hasOwn(table, texte(v, ou)) || refuser(ou, `inconnu dans cette version (${String(v)})`));
const objetsConnus = (v: unknown, ou: string) => (LISTE_TEXTES(v, ou), (v as string[]).forEach((id, i) => connu(id, `${ou}[${i}]`, OBJET)));
function verifierGroupes(v: unknown, ou: string): void {
  if (!liste(v, ou).length) refuser(ou, "groupe vide");
  chaque(v, ou, (g, o) => (connu(g.id, `${o}.id`, CREATURE), entier(g.n, `${o}.n`, 1)));
}

/** Donjon : tout ce que le plan et la page lisent, et des salles qui existent. */
function verifierDonjon(v: unknown, ou: string): void {
  const d = objet(v, ou);
  if (d.version !== 1) refuser(`${ou}.version`, "version inconnue");
  parmi(d.type, `${ou}.type`, TYPES_DONJON);
  parmi(d.taille, `${ou}.taille`, TAILLES_DONJON);
  for (const c of ["niveau", "personnages", "largeur", "hauteur"]) entier(d[c], `${ou}.${c}`, 1);
  texte(d.batisseur, `${ou}.batisseur`);
  if (d.connu !== undefined) parmi(d.connu, `${ou}.connu`, ["ecrit", "vu"]);
  chaque(d.eres, `${ou}.eres`, (e, o) => textes(e, o, ["titre", "texte"]));
  const ids = new Set<unknown>();
  if (!liste(d.salles, `${ou}.salles`).length) refuser(`${ou}.salles`, "aucune salle");
  chaque(d.salles, `${ou}.salles`, (s, o) => {
    textes(s, o, ["id", "nom", "fonction", "lecture", "raison"]);
    ids.add(s.id);
    entier(s.numero, `${o}.numero`, 1);
    entier(s.profondeur, `${o}.profondeur`);
    if (entier(s.danger, `${o}.danger`, 1) > 5) refuser(`${o}.danger`, "de 1 à 5");
    const r = objet(s.rect, `${o}.rect`);
    for (const c of ["x", "y"]) entier(r[c], `${o}.rect.${c}`);
    for (const c of ["w", "h"]) entier(r[c], `${o}.rect.${c}`, 1);
    if (s.masque !== undefined && (liste(s.masque, `${o}.masque`).length !== r.h || (s.masque as unknown[]).some((l) => typeof l !== "string" || l.length !== r.w))) refuser(`${o}.masque`, "taille différente de la salle");
    for (const c of ["decor", "traces", "notes"]) LISTE_TEXTES(s[c], `${o}.${c}`);
    facultatifs(s, o, "boolean", ["eau", "secrete"]);
    if (s.combat !== undefined) {
      const c = objet(s.combat, `${o}.combat`);
      verifierGroupes(c.groupes, `${o}.combat.groupes`);
      for (const k of ["px", "budget"]) entier(c[k], `${o}.combat.${k}`);
      parmi(c.difficulte, `${o}.combat.difficulte`, DIFFICULTES);
      textes(c, `${o}.combat`, ["activite", "issue"]);
    }
    if (s.piege !== undefined) textes(objet(s.piege, `${o}.piege`), `${o}.piege`, ["nom", "declencheur", "indice", "desamorcer", "effet", "pourquoi"]);
    if (s.butin !== undefined) {
      const b = objet(s.butin, `${o}.butin`);
      texte(b.provenance, `${o}.butin.provenance`);
      LISTE_TEXTES(b.lignes, `${o}.butin.lignes`);
      objetsConnus(b.magie, `${o}.butin.magie`);
    }
  });
  const salle = (x: unknown, o: string) => void (ids.has(x) || refuser(o, `salle introuvable (${String(x)})`));
  chaque(d.passages, `${ou}.passages`, (p, o) => {
    texte(p.id, `${o}.id`);
    salle(p.de, `${o}.de`);
    salle(p.vers, `${o}.vers`);
    entier(p.largeur, `${o}.largeur`, 1);
    if (!liste(p.cases, `${o}.cases`).length) refuser(`${o}.cases`, "couloir vide");
    (p.cases as unknown[]).forEach((c, i) => verifierCase(c, `${o}.cases[${i}]`));
    if (p.porte !== undefined) {
      const q = objet(p.porte, `${o}.porte`);
      verifierCase(q.case, `${o}.porte.case`);
      parmi(q.sens, `${o}.porte.sens`, ["h", "v"]);
      if (q.verrou !== undefined) salle(objet(q.verrou, `${o}.porte.verrou`).cle, `${o}.porte.verrou.cle`);
    }
    if (p.secret !== undefined) {
      const s = objet(p.secret, `${o}.secret`);
      entier(s.dd, `${o}.secret.dd`);
      salle(s.salleIndice, `${o}.secret.salleIndice`);
      facultatifs(s, `${o}.secret`, "boolean", ["trouve"]);
    }
  });
  if (!liste(d.acces, `${ou}.acces`).length) refuser(`${ou}.acces`, "aucune entrée");
  chaque(d.acces, `${ou}.acces`, (a, o) => {
    textes(a, o, ["id", "nom"]);
    salle(a.salle, `${o}.salle`);
    verifierCase(a.case, `${o}.case`);
    parmi(a.cote, `${o}.cote`, ["n", "s", "e", "o"]);
    if (a.secret !== undefined) entier(objet(a.secret, `${o}.secret`).dd, `${o}.secret.dd`);
  });
  if (!liste(d.occupants, `${ou}.occupants`).length) refuser(`${ou}.occupants`, "aucun occupant");
  chaque(d.occupants, `${ou}.occupants`, (x, o) => {
    textes(x, o, ["peuplement", "nom", "pourquoi", "ecologie"]);
    connu(x.peuplement, `${o}.peuplement`, PEUPLEMENT);
    parmi(x.role, `${o}.role`, ["principal", "voisin", "gardien"]);
    liste(x.salles, `${o}.salles`).forEach((s, i) => salle(s, `${o}.salles[${i}]`));
  });
  if (!(d.occupants as Objet[]).some((x) => x.role === "principal")) refuser(`${ou}.occupants`, "aucun occupant principal");
  liste(d.explorees, `${ou}.explorees`).forEach((s, i) => salle(s, `${ou}.explorees[${i}]`));
  facultatifs(objet(d.attaches, `${ou}.attaches`), `${ou}.attaches`, "string", ["lieu", "faction", "commanditaire", "motif"]);
  facultatifs(objet(d.contraintes, `${ou}.contraintes`), `${ou}.contraintes`, "string", ["peuplement"]);
  verifierTirages(d.tirages, `${ou}.tirages`);
}

function verifierGenere(v: unknown, ou: string, champs: string[], nombres: string[]): Objet {
  const x = objet(v, ou);
  if (x.version !== 1) refuser(`${ou}.version`, "version inconnue");
  textes(x, ou, champs);
  for (const c of nombres) entier(x[c], `${ou}.${c}`);
  objet(x.contraintes, `${ou}.contraintes`);
  verifierTirages(x.tirages, `${ou}.tirages`);
  return x;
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
  if (d.visite !== undefined) entier(d.visite, `${ou}.visite`, 1);
  if (d.donjon !== undefined) verifierDonjon(d.donjon, `${ou}.donjon`);
  if (d.rencontre !== undefined) {
    const x = verifierGenere(d.rencontre, `${ou}.rencontre`, ["terrain", "peuplement", "but", "attitude", "issue", "usage", "signe"], ["niveau", "personnages", "px", "budget"]);
    connu(x.peuplement, `${ou}.rencontre.peuplement`, PEUPLEMENT);
    parmi(x.difficulte, `${ou}.rencontre.difficulte`, DIFFICULTES);
    verifierGroupes(x.groupes, `${ou}.rencontre.groupes`);
    objet(x.attaches, `${ou}.rencontre.attaches`);
  }
  if (d.tresor !== undefined) {
    const x = verifierGenere(d.tresor, `${ou}.tresor`, ["ampleur", "style", "histoire"], ["niveau", "personnages", "po"]);
    LISTE_TEXTES(x.lignes, `${ou}.tresor.lignes`);
    objetsConnus(x.magie, `${ou}.tresor.magie`);
  }
  if (d.lieu !== undefined) verifierGenere(d.lieu, `${ou}.lieu`, ["genre", "nom", "vue", "detail", "probleme"], []);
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
    const viser = (cle: string, v: unknown, champs: string[]) => {
      if (v !== undefined) for (const c of champs) if ((v as Objet)[c] !== undefined) reference((v as Objet)[c], `entites[${i}].donnees.${cle}.${c}`);
    };
    const d = e.donnees as Record<string, Objet | undefined>;
    viser("donjon.attaches", d.donjon?.attaches, ["lieu", "faction", "commanditaire"]);
    viser("rencontre.attaches", d.rencontre?.attaches, ["lieu", "faction", "donjon"]);
    viser("tresor", d.tresor, ["cible", "origine", "lieu"]);
    viser("lieu", d.lieu, ["parent"]);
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
