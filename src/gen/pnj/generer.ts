// Générateur de PNJ. Chaque attribut dépend des précédents :
// lieu -> peuple -> métier possible ici -> rang -> âge -> passé -> secret né du passé -> attitude -> motivation -> parole.
// `tirer` décide (les choix), `rediger` écrit la page à partir des choix, sans aucun hasard.
import { creerAlea, hacher, type Alea } from "../../core/alea";
import { ATTITUDES, PEUPLES, type Attitude, type ChoixPnj, type ChoixVise, type Element, type IdPeuple, type Rang } from "../../core/pnj";
import type { CaseVide, Entite } from "../../core/types";
import { pageReservee, type ContenuMonde } from "../../core/vue";
import { a, avec, citer, de, type Genre } from "../francais";
import { genererNom, nomsPris } from "../noms/noms";
import { PROFILS } from "../stats/profils";
import { ContrainteImpossible, type Alternative, type Contraintes } from "./erreurs";
import { Carte, LIBELLE_GENRE, HABITES, texteDe, type GenreLieu } from "./lieux";
import { MANIERES } from "./manieres";
import { METIERS, TOUS_METIERS, type Metier } from "./metiers";
import { MOTIVATIONS, type Motivation } from "./motivations";
import { PASSES, PASSES_PAR_ID, SECRETS, type Cible, type Passe, type Secret } from "./passes";
import { PEUPLES_5E, ageHumain, ageReel, nomPeuple } from "./peuples";
import { ROLES, roleDeCase, type Role } from "./roles";

export interface Demande {
  contenu: ContenuMonde;
  /** Sous-graine de la page à écrire. */
  graine: string;
  /** Page d'où on crée. */
  page?: string;
  /** Case vide qu'on remplit : elle donne la page et le rôle attendu. */
  cas?: CaseVide;
  /** Lieu imposé ; sinon déduit de la page, puis du lieu du groupe. */
  lieu?: string;
  role?: string;
  contraintes?: Contraintes;
}

const simple = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
const dans = (x: number, [min, max]: readonly [number, number]) => x >= min && x <= max;

/** Tirage pondéré. Les poids nuls sont exclus. */
function peser<T>(alea: Alea, liste: readonly T[], poids: (x: T) => number): T | undefined {
  const p = liste.map((x) => Math.max(0, poids(x)));
  const total = p.reduce((s, x) => s + x, 0);
  if (total <= 0) return undefined;
  let r = alea.suivant() * total;
  for (let i = 0; i < liste.length; i++) {
    r -= p[i]!;
    if (r < 0) return liste[i];
  }
  return liste[p.length - 1 - [...p].reverse().findIndex((x) => x > 0)];
}

// ---------- contexte ----------

/** Un métier exercé à un endroit précis. */
interface Poste {
  metier: Metier;
  /** Lieu exact ; undefined dans un carnet sans lieu. */
  ou?: Entite;
}

type Refus = { code: "metier-deja-pris" | "metier-impossible-ici"; pourquoi: string };

export class Contexte {
  readonly carte: Carte;
  readonly origine?: Entite;
  readonly role?: Role;
  readonly lieu?: Entite;
  /** Bourg où il vit quand le lieu est une maison, une auberge, une mine. */
  readonly bourg?: Entite;
  readonly niveau: number;
  private readonly occupes = new Map<string, { nom: string; texte: string; metier?: string; poste?: string }[]>();
  /** Combien de fois chaque passé, secret, motivation et manière a déjà servi dans ce carnet. */
  readonly usages = new Map<string, number>();

  constructor(readonly d: Pick<Demande, "contenu" | "page" | "cas" | "lieu" | "role">, sauf?: string) {
    const contenu = sauf ? { ...d.contenu, entites: d.contenu.entites.filter((e) => e.id !== sauf) } : d.contenu;
    this.carte = new Carte(contenu);
    this.niveau = contenu.monde.niveauGroupe;
    const page = d.cas?.surEntite ?? d.page;
    this.origine = page ? this.carte.pages.get(page) : undefined;
    // Un rôle se tient envers une personne : une case sur un lieu demande un habitant, pas un rôle.
    if (this.origine?.type === "pnj") this.role = d.role ? ROLES[d.role] : d.cas ? roleDeCase(d.cas) : undefined;
    this.lieu = this.trouverLieu();
    this.bourg = this.lieu && (HABITES.includes(this.carte.genre(this.lieu)) ? this.lieu : this.carte.parent(this.lieu.id));
    for (const p of this.carte.pnjs) {
      const c = p.donnees.pnj;
      if (c) for (const id of [c.passe.id, c.secret.id, c.motivation.id, `m:${c.maniere}`, `t:${c.metier}`]) this.usages.set(id, (this.usages.get(id) ?? 0) + 1);
    }
  }

  usage(id: string): number {
    return this.usages.get(id) ?? 0;
  }

  private trouverLieu(): Entite | undefined {
    const { d, carte, origine } = this;
    const estLieu = (e?: Entite) => (e && (e.type === "lieu" || e.type === "donjon") ? e : undefined);
    const impose = d.lieu ? estLieu(carte.pages.get(d.lieu)) : undefined;
    if (impose) return impose;
    // « Son acheteur, aux Écorces » : la case dit elle-même où.
    if (d.cas) {
      const libelle = simple(d.cas.libelle);
      const cite = carte.lieux.find((l) => l.id !== origine?.id && libelle.includes(simple(l.nom.split(",")[0]!).replace(/^(les|la|le) /, "")));
      if (cite) return cite;
    }
    const groupe = carte.contenu.monde.lieuDuGroupe;
    const defaut = estLieu(groupe ? carte.pages.get(groupe) : undefined) ?? carte.lieux.find((l) => l.type === "lieu");
    if (!origine) return defaut;
    if (estLieu(origine)) return origine;
    if (origine.type === "pnj") {
      const l = carte.lieuDe(origine);
      return l ? (carte.parent(l.id) ?? l) : defaut;
    }
    // Faction, objet, carte… : un lieu qui lui est relié, sinon là où est le groupe.
    for (const l of carte.liens(origine.id)) {
      const autre = estLieu(carte.pages.get(l.de === origine.id ? l.vers : l.de));
      if (autre?.type === "lieu" && !l.mjSeul) return autre;
    }
    return defaut;
  }

  /** Lieux où il pourrait travailler : celui-ci et ceux qui y sont rangés. */
  zone(lieu = this.lieu): Entite[] {
    return lieu ? [lieu, ...this.carte.sousLieux(lieu.id)] : [];
  }

  private habitants(lieu: Entite) {
    let h = this.occupes.get(lieu.id);
    if (!h) {
      h = this.carte.habitants(lieu.id).map((p) => ({ nom: p.nom, texte: simple(texteDe(p).split(".").slice(0, 3).join(".")), metier: p.donnees.pnj?.metier, poste: p.donnees.pnj?.poste }));
      this.occupes.set(lieu.id, h);
    }
    return h;
  }

  /** Pourquoi ce métier est impossible à cet endroit, ou undefined s'il est possible. */
  refus(m: Metier, ou: Entite, malgrePris = false): Refus | undefined {
    const genre = this.carte.genre(ou);
    const nom = m.m;
    if (!m.genres.includes(genre))
      return { code: "metier-impossible-ici", pourquoi: `${nom} : ce métier se pratique dans ${enumerer(m.genres.map((g) => LIBELLE_GENRE[g]), "ou")}, pas dans ${LIBELLE_GENRE[genre]}` };
    if (m.exige) {
      const tags = this.carte.etiquettes(ou);
      if (!m.exige.some((t) => tags.has(t)))
        return { code: "metier-impossible-ici", pourquoi: `${nom} : rien ${a(ou)} n'évoque ${enumerer(m.exige.map((t) => EVOQUE[t] ?? t), "ou")}` };
    }
    const autorite = m.famille === "autorite" && ou.donnees.faits?.find((f) => f.libelle === "Autorité");
    if (autorite) return { code: "metier-deja-pris", pourquoi: `${nom} : l'autorité ${de(ou)} est déjà tenue (${autorite.valeur})` };
    if (!m.unique || malgrePris) return undefined;
    const patron = m.tient ? this.carte.patron(ou.id) : undefined;
    if (patron) return { code: "metier-deja-pris", pourquoi: `${avec("", citer(ou))} a déjà quelqu'un à sa tête, ${patron.nom}` };
    const mots = [simple(m.m), simple(m.f)];
    const pris = this.habitants(ou).find((h) => (h.metier ? h.metier === m.id && (!m.tient || h.poste === ou.id) : mots.some((x) => new RegExp(`\\b${x}\\b`).test(h.texte))));
    return pris && { code: "metier-deja-pris", pourquoi: `${a(ou).replace(/^./, (x) => x.toUpperCase())}, la place de ${nom} est déjà prise par ${pris.nom}` };
  }

  /** Tous les postes possibles dans un lieu et ses dépendances. */
  postes(lieu = this.lieu, malgrePris?: string): Poste[] {
    // Carnet sans aucun lieu : les métiers qu'on trouve dans n'importe quel bourg.
    if (!lieu) return TOUS_METIERS.filter((m) => m.genres.includes("bourg") && !m.exige && !m.tient).map((metier) => ({ metier }));
    return this.zone(lieu).flatMap((ou) => TOUS_METIERS.filter((m) => !this.refus(m, ou, m.id === malgrePris)).map((metier) => ({ metier, ou })));
  }

  /** Pages qu'une règle peut viser. */
  cibles(c: Cible, choix: { ailleurs?: string[]; employeur?: string } = {}): Entite[] {
    const sauf = new Set(choix.ailleurs ?? []);
    const { carte } = this;
    const plein = (e: Entite) => !e.donnees.vide && !sauf.has(e.id);
    switch (c) {
      case "ici":
        return this.bourg ? [this.bourg] : this.lieu ? [this.lieu] : [];
      case "faction":
        return carte.factions.filter(plein);
      case "donjon":
        return carte.lieux.filter((e) => e.type === "donjon" && plein(e));
      case "lieu":
        return carte.lieux.filter((e) => e.type === "lieu" && e.id !== this.lieu?.id && e.id !== this.bourg?.id && plein(e));
      case "pnj": {
        // Ceux qu'il croise d'abord ; les autres seulement s'il est seul ici.
        const voisins = this.bourg ? carte.habitants(this.bourg.id).filter(plein) : [];
        return voisins.length ? voisins : carte.pnjs.filter(plein);
      }
    }
  }
}

const EVOQUE: Record<string, string> = { eau: "une rivière ou un quai", bois: "une forêt à couper", charbon: "le charbon", cuir: "les peaux", peage: "un péage", lande: "des pâturages", mine: "une mine" };

export function enumerer(l: string[], mot: "et" | "ou"): string {
  return l.length < 2 ? (l[0] ?? "") : `${l.slice(0, -1).join(", ")} ${mot} ${l.at(-1)}`;
}

// ---------- contraintes ----------

/** Retrouve un métier par identifiant ou par nom, au masculin ou au féminin, avec ou sans accents. */
export function trouverMetier(texte: string): Metier | undefined {
  const t = simple(texte);
  return METIERS[t] ?? TOUS_METIERS.find((m) => simple(m.m) === t || simple(m.f) === t);
}

const nomMetier = (m: Metier, genre: Genre = "m") => m[genre];

/** Métiers possibles ici les plus proches de celui demandé : même famille d'abord. */
function metiersProches(cx: Contexte, demande: Metier | undefined, base: Contraintes, nombre = 3): Alternative[] {
  const vus = new Set<string>();
  return cx
    .postes()
    .filter(({ metier }) => !vus.has(metier.id) && !!vus.add(metier.id))
    .filter(({ metier }) => ageCompatible(metier, base))
    .sort((x, y) => Number(y.metier.famille === demande?.famille) - Number(x.metier.famille === demande?.famille) || y.metier.poids - x.metier.poids)
    .slice(0, nombre)
    .map(({ metier, ou }) => ({
      libelle: `${nomMetier(metier, base.genre)}${ou ? ` ${a(ou)}` : ""}`,
      contraintes: { ...base, metier: metier.id },
      ...(cx.lieu ? { lieu: cx.lieu.id } : {}),
    }));
}

/** Peuples pour lesquels cet âge est adulte, vivant, et convient au métier. */
function peuplesPourAge(age: number, m?: Metier): IdPeuple[] {
  return PEUPLES.filter((id) => {
    const p = PEUPLES_5E[id];
    return dans(age, [p.ages[0], p.ages[2]]) && (!m || dans(ageHumain(p, age), m.age));
  });
}

function ageCompatible(m: Metier, c: Contraintes): boolean {
  if (c.age === undefined) return true;
  return peuplesPourAge(c.age, m).some((p) => !c.peuple || p === c.peuple);
}

/** Vérifie les contraintes une à une, puis ensemble. Lève ContrainteImpossible avec des solutions proches. */
function verifier(cx: Contexte, c: Contraintes): { metier?: Metier } {
  if (c.peuple !== undefined && !PEUPLES.includes(c.peuple))
    throw new ContrainteImpossible("peuple-inconnu", "peuple", `Peuple inconnu : « ${c.peuple} ».`, PEUPLES.slice(0, 3).map((p) => ({ libelle: nomPeuple(p, "m"), contraintes: { ...c, peuple: p } })));
  if (c.attitude !== undefined && !ATTITUDES.includes(c.attitude))
    throw new ContrainteImpossible("attitude-inconnue", "attitude", `Attitude inconnue : « ${c.attitude} ».`, ATTITUDES.map((x) => ({ libelle: x, contraintes: { ...c, attitude: x } })));

  let metier: Metier | undefined;
  if (c.metier !== undefined) {
    metier = trouverMetier(c.metier);
    if (!metier) throw new ContrainteImpossible("metier-inconnu", "metier", `Le métier « ${c.metier} » n'est pas dans les tables.`, metiersProches(cx, undefined, c));
    const zone = cx.zone();
    const refus = zone.map((ou) => cx.refus(metier!, ou));
    if (zone.length && refus.every(Boolean)) {
      // Le refus le plus parlant : « déjà pris » dit quelque chose du carnet, « pas ici » seulement de la règle.
      const r = refus.find((x) => x!.code === "metier-deja-pris") ?? refus[0]!;
      const ailleurs = cx.carte.lieux
        .filter((l) => l.type === "lieu" && !l.donnees.vide && !zone.includes(l) && !cx.refus(metier!, l) && ageCompatible(metier!, c))
        .slice(0, 1)
        .map((l): Alternative => ({ libelle: `${nomMetier(metier!, c.genre)} ${a(l)}`, contraintes: { ...c, metier: metier!.id }, lieu: l.id }));
      throw new ContrainteImpossible(r.code, "metier", `${r.pourquoi.charAt(0).toUpperCase()}${r.pourquoi.slice(1)}.`, [...metiersProches(cx, metier, c), ...ailleurs]);
    }
  }

  if (c.age !== undefined) {
    const { age } = c;
    if (!Number.isInteger(age)) throw new ContrainteImpossible("age-impossible-peuple", "age", "L'âge doit être un nombre entier d'années.", []);
    const autresPeuples = (m?: Metier): Alternative[] =>
      peuplesPourAge(age, m)
        .filter((p) => p !== c.peuple)
        .slice(0, 2)
        .map((p) => ({ libelle: `${nomPeuple(p, c.genre ?? "m")} de ${age} ans`, contraintes: { ...c, peuple: p } }));
    if (c.peuple) {
      const p = PEUPLES_5E[c.peuple];
      if (!dans(age, [p.ages[0], p.ages[2]])) {
        const borne = age < p.ages[0] ? p.ages[0] : p.ages[2];
        const proche = metier ? borner(p.id, borne, metier) : borne;
        throw new ContrainteImpossible(
          "age-impossible-peuple", "age",
          `${age} ans : pour un peuple ${nomPeuple(p.id, "m")}, l'âge adulte va de ${p.ages[0]} à ${p.ages[2]} ans.`,
          [{ libelle: `${proche} ans`, contraintes: { ...c, age: proche } }, ...autresPeuples(metier)],
        );
      }
      if (metier && !dans(ageHumain(p, age), metier.age)) {
        const proche = borner(p.id, age, metier);
        throw new ContrainteImpossible(
          "age-impossible-metier", "age",
          `${age} ans : ${age < proche ? "trop jeune" : "trop vieux"} pour ce métier (${metier.m}), qui va ici de ${borner(p.id, p.ages[0], metier)} à ${borner(p.id, p.ages[2], metier)} ans.`,
          [{ libelle: `${proche} ans`, contraintes: { ...c, age: proche } }, ...metiersProches(cx, metier, { ...c, metier: undefined }, 2)],
        );
      }
    } else if (!peuplesPourAge(age).length) {
      const proche = age < 14 ? 16 : 740;
      throw new ContrainteImpossible("age-impossible-peuple", "age", `Aucun peuple des tables n'a d'adulte de ${age} ans.`, [
        { libelle: `${metier ? borner(proche === 16 ? "humain" : "elfe", proche, metier) : proche} ans`, contraintes: { ...c, peuple: proche === 16 ? "humain" : "elfe", age: metier ? borner(proche === 16 ? "humain" : "elfe", proche, metier) : proche } },
      ]);
    } else if (metier && !peuplesPourAge(age, metier).length) {
      const proche = borner("humain", age, metier);
      throw new ContrainteImpossible("age-impossible-metier", "age", `Aucun peuple n'exerce ce métier (${metier.m}) à ${age} ans.`, [
        { libelle: `${proche} ans`, contraintes: { ...c, peuple: "humain", age: proche } },
        ...metiersProches(cx, metier, { ...c, metier: undefined }, 2),
      ]);
    }
    if (!metier && !cx.postes().some((x) => ageCompatible(x.metier, c)))
      throw new ContrainteImpossible("contraintes-incompatibles", "age", `Aucun métier possible ici ne convient à ${age} ans.`, [{ libelle: "sans âge imposé", contraintes: { ...c, age: undefined } }]);
  }
  return { metier };
}

/** Âge accepté par le peuple et le métier, le plus proche de celui demandé. */
function borner(peuple: IdPeuple, age: number, m: { age: [number, number] }): number {
  const p = PEUPLES_5E[peuple];
  let r = ageReel(p, Math.min(m.age[1], Math.max(m.age[0], ageHumain(p, age))));
  while (ageHumain(p, r) < m.age[0]) r++;
  while (ageHumain(p, r) > m.age[1]) r--;
  return r;
}

// ---------- tirage ----------

/** Motivations qui contredisent un passé ou un secret. */
const CONTREDIT: Record<string, string[]> = {
  temple: ["n-lire"],
  copiste: ["n-lire"],
  comptes: ["n-lire", "f-entrer", "f-contrat"],
  lignee: ["l-maison", "n-maison"],
  "incendie-rente": ["f-oubli", "f-dette", "f-entrer"],
  "ruine-vengeance": ["f-protection", "f-entrer", "f-contrat", "f-dette", "f-loyal"],
  "comptes-espion": ["f-payer", "f-preuves", "f-front", "f-oubli", "f-dette", "f-prix", "f-protection"],
  "comptes-vol": ["f-protection", "f-prix", "f-dette"],
  "seigneur-oreille": ["f-payer", "f-front"],
  "disciple-serment": ["f-protection", "f-entrer", "f-contrat", "f-loyal", "f-prime", "f-monter"],
  "dettes-jeu-maison": ["l-maison", "n-maison", "l-partir"],
  "guet-porte": ["f-entrer"],
  "famine-terre": ["l-terres"],
};
const contredit = (motivation: string, passe: string, secret: string) =>
  !!CONTREDIT[passe]?.includes(motivation) || !!CONTREDIT[secret]?.includes(motivation);

/** Genre qu'un libellé de case impose (« Son frère… », « La fille du pendu »). */
export function genreDuLibelle(libelle: string): Genre | undefined {
  if (/^(son frère|le |un |l'associé|l'ancien|l'érudit|l'héritier|l'apprenti|l'envoyé)/i.test(libelle)) return "m";
  if (/^(sa |une |la (?!famille|belle-famille))/i.test(libelle)) return "f";
  return undefined;
}

const POIDS_RANG: Record<Rang, number> = { pauvre: 4, modeste: 5, aise: 2, notable: 1 };

/** Tous les choix d'un nouveau PNJ. */
export function tirer(d: Demande): ChoixPnj {
  const cx = new Contexte(d);
  const graine = creerAlea(d.graine);
  const pour = (nom: string) => graine.derive(`${nom}#0`);
  const c = d.contraintes ?? {};
  const impose = verifier(cx, c).metier;
  const { role, origine, carte } = cx;
  const autre = origine?.type === "pnj" ? origine : undefined;
  const autreChoix = autre?.donnees.pnj;

  // Postes possibles, réduits par la contrainte puis par le rôle attendu.
  let lieu = cx.lieu;
  const metierAutre = autre && (autreChoix ? METIERS[autreChoix.metier] : metierEcrit(autre));
  const transmis = role && (role.id === "apprenti" || role.id === "maitre") && metierAutre && !metierAutre.tient ? metierAutre.id : undefined;
  let postes = cx.postes(lieu, transmis);
  if (!postes.length && lieu) {
    // Une ruine ou une tour n'a pas de place pour deux : il vit au bourg le plus proche.
    lieu = [cx.bourg, carte.pages.get(carte.contenu.monde.lieuDuGroupe ?? ""), ...carte.lieux].find((l) => l && l.id !== cx.lieu!.id && cx.postes(l).length > 0);
    postes = cx.postes(lieu);
  }
  if (impose) postes = postes.filter((p) => p.metier.id === impose.id);
  else if (role?.metiers) {
    const voulus = (p: Poste) =>
      role.metiers === "meme" ? !metierAutre || (transmis ? p.metier.id === transmis : p.metier.famille === metierAutre.famille && !p.metier.tient) : role.metiers!.includes(p.metier.id);
    const garde = postes.filter(voulus);
    if (garde.length) postes = garde;
  }
  postes = postes.filter((p) => ageCompatible(p.metier, c));
  // Âge attendu par le rôle : un apprenti est jeune, un maître plus vieux que son élève, un frère du même âge.
  const ageAutre = autre && (autreChoix ? ageHumain(PEUPLES_5E[autreChoix.peuple], autreChoix.age) : Number(/(\d+) ans/.exec(texteDe(autre))?.[1] ?? NaN));
  const vise = role?.ecart && ageAutre ? ([ageAutre + role.ecart[0], ageAutre + role.ecart[1]] as const) : role?.age;
  if (vise && !transmis && !impose) {
    const garde = postes.filter((p) => Math.min(p.metier.age[1], vise[1]) - Math.max(p.metier.age[0], vise[0]) >= 2);
    if (garde.length) postes = garde;
  }
  const deFaction = origine?.type === "faction" ? carte.domaines(origine) : undefined;
  if (deFaction && !impose) {
    const garde = postes.filter((p) => p.metier.faction?.domaines.some((x) => deFaction.has(x)));
    if (garde.length) postes = garde;
  }

  // Peuple : la région, le lieu, puis la famille s'il en a une ici.
  const genreIci: GenreLieu = lieu ? carte.genre(lieu) : "bourg";
  const tags = lieu ? carte.etiquettes(lieu) : new Set<string>();
  const peuplesPossibles = PEUPLES.filter((id) => (!c.peuple || c.peuple === id) && (c.age === undefined || postes.some((p) => peuplesPourAge(c.age!, p.metier).includes(id))));
  const parente = role?.parent && autreChoix && peuplesPossibles.includes(autreChoix.peuple) ? autreChoix.peuple : undefined;
  const peuple =
    parente ??
    peser(pour("peuple"), peuplesPossibles, (id) => {
      const p = PEUPLES_5E[id];
      return p.poids * (p.attrait[genreIci] ?? 1) * [...tags].reduce((x, t) => x * (t === genreIci ? 1 : (p.attrait[t] ?? 1)), 1);
    })!;
  const P = PEUPLES_5E[peuple];

  const genre: Genre = c.genre ?? (d.cas && genreDuLibelle(d.cas.libelle)) ?? (pour("genre").suivant() < 0.5 ? "f" : "m");

  // Métier : ce que le lieu permet, en évitant de remplir le bourg de bûcherons.
  if (c.age !== undefined) postes = postes.filter((p) => dans(ageHumain(P, c.age!), p.metier.age));
  const poste = peser(pour("metier"), postes, ({ metier, ou }) => (metier.poids * (ou?.id === lieu?.id ? 1 : 0.7)) / (1 + 1.5 * cx.usage(`t:${metier.id}`)))!;
  const { metier } = poste;

  const rangs = metier.rangs.filter((r) => role?.rangs?.includes(r) ?? true);
  const rang = peser(pour("rang"), rangs.length ? rangs : metier.rangs, (r) => POIDS_RANG[r])!;

  // Âge : celui du métier, resserré par le rôle. Un ancien maître peut avoir raccroché.
  let tranche: [number, number] = [...metier.age];
  if (transmis && role!.id === "apprenti") tranche = [16, 22];
  else if (transmis && vise && role!.id === "maitre") tranche = [Math.min(76, Math.max(vise[0], metier.age[0])), Math.min(80, Math.max(vise[1], metier.age[0] + 5))];
  else if (vise) {
    const serre: [number, number] = [Math.max(tranche[0], vise[0]), Math.min(tranche[1], vise[1])];
    if (serre[0] <= serre[1]) tranche = serre;
  }
  const tirAge = pour("age");
  const age = c.age ?? borner(peuple, ageReel(P, tranche[0] + ((tirAge.suivant() + tirAge.suivant()) / 2) * (tranche[1] - tranche[0])), { age: tranche });
  const ageH = ageHumain(P, age);

  // Employeur : une faction dont les affaires touchent à ce métier.
  const employeurs = metier.faction && ageH <= metier.age[1] ? carte.factions.filter((f) => !f.donnees.vide && metier.faction!.domaines.some((x) => carte.domaines(f).has(x))) : [];
  const tirFaction = pour("faction");
  const faction = origine?.type === "faction" ? origine : employeurs.length && tirFaction.suivant() < 0.75 ? tirFaction.choisir(employeurs) : undefined;

  const cadre: Cadre = { cx, metier, rang, ageH, peuple, tags, faction: faction?.id, sauf: autre ? [autre.id] : [] };
  const suite = tirerPasse(cadre, pour("passe"), pour("secret"))!;
  const { passe, secret } = suite;
  const P0 = PASSES_PAR_ID[passe.id]!;
  const humeur = role && ["victime", "poursuivant", "maitre-chanteur"].includes(role.id) ? [0, 1, 4, 3] : P0.humeur;
  const attitude: Attitude = c.attitude ?? peser(pour("attitude"), ATTITUDES, (x) => humeur[ATTITUDES.indexOf(x)]!)!;
  const motivation = tirerMotivation(cadre, attitude, passe.id, secret.id, pour("motivation"))!;
  const maniere = tirerManiere(cadre, attitude, passe.id, pour("maniere"));

  const { profil } = choisirProfil({ metier: metier.id, passe, secret, role: role?.id, rang, attitude, age, peuple, niveauGroupe: cx.niveau });
  const tirCorps = pour("corps");
  const carrures = P.carrures.filter((x) => metier.carrures?.includes(x) ?? true);
  const choix: ChoixPnj = {
    version: 1,
    genre,
    prenom: "",
    famille: "",
    peuple,
    age,
    metier: metier.id,
    ...(poste.ou ? { poste: poste.ou.id } : {}),
    ...(lieu ? { lieu: habitation(carte, poste.ou ?? lieu).id } : {}),
    ...(faction ? { faction: faction.id } : {}),
    rang,
    attitude,
    passe,
    motivation,
    secret,
    maniere,
    alignement: choisirAlignement(P0, profil, pour("alignement")),
    profil,
    carrure: tirCorps.choisir(carrures.length ? carrures : P.carrures),
    cheveux: { couleur: couleurCheveux(P.cheveux, ageH, tirCorps), coupe: tirCorps.choisir(COUPES) },
    ...(origine && origine.id !== poste.ou?.id ? { origine: origine.id } : {}),
    ...(role ? { role: role.id } : {}),
    relations: [],
    niveauGroupe: cx.niveau,
    tirages: {},
  };
  choix.relations = tirerRelations(cx, choix, pour("relations"));
  // Un apprenti n'a pas d'apprenti, et celui qui a déjà un patron n'en attend pas un autre.
  const cases = (metier.cases ?? []).map((x, i) => [x, i] as const).filter(([x]) => role?.id !== "apprenti" && !(x.role === "chef" && choix.relations.some((r) => r.regle === "emploi")));
  if (cases.length) choix.caseMetier = pour("case").choisir(cases)[1];
  Object.assign(choix, tirerNom(cx, choix, pour("nom")));
  return choix;
}

/** Trop vieux pour exercer encore : seul un ancien maître est dans ce cas. */
export const aRaccroche = (m: Metier, x: Pick<ChoixPnj, "role" | "peuple" | "age">): boolean => x.role === "maitre" && ageHumain(PEUPLES_5E[x.peuple], x.age) > m.age[1];

/** Là où il dort : le bourg pour qui travaille dans une auberge, le lieu lui-même sinon. */
function habitation(carte: Carte, ou: Entite): Entite {
  return HABITES.includes(carte.genre(ou)) ? ou : (carte.parent(ou.id) ?? ou);
}

/** Métier d'un PNJ écrit à la main, s'il est nommé dans son résumé. */
function metierEcrit(e: Entite): Metier | undefined {
  const t = simple(texteDe(e));
  return TOUS_METIERS.find((m) => new RegExp(`\\b(${simple(m.m)}|${simple(m.f)})\\b`).test(t));
}

interface Cadre {
  cx: Contexte;
  metier: Metier;
  rang: Rang;
  ageH: number;
  peuple: IdPeuple;
  tags: ReadonlySet<string>;
  faction?: string;
  /** Pages à ne pas viser (celle d'où on crée : le rôle dit déjà leur lien). */
  sauf: string[];
}

const possible = (k: Cadre, r: { age?: [number, number]; rangs?: Rang[]; familles?: string[] }) =>
  (!r.age || dans(k.ageH, r.age)) && (!r.rangs || r.rangs.includes(k.rang)) && (!r.familles || r.familles.includes(k.metier.famille));

/** Secrets que ce passé peut laisser ici, avec la page qu'ils visent. */
function secretsPossibles(k: Cadre, p: Passe, ciblePasse: string | undefined, alea: Alea): { s: Secret; cible?: string }[] {
  return p.secrets.flatMap((s) => {
    if (!s.cible) return [{ s }];
    // Le passé a déjà désigné la page : le secret parle de la même.
    if (s.cible === p.cible) return [{ s, cible: ciblePasse }];
    const cibles = k.cx.cibles(s.cible, { ailleurs: k.sauf });
    return cibles.length ? [{ s, cible: alea.choisir(cibles).id }] : [];
  });
}

/** Un passé et le secret qui en découle. `garder` : la motivation déjà écrite, qu'il ne faut pas contredire. */
function tirerPasse(k: Cadre, alea: Alea, aleaSecret: Alea, garder?: { motivation: string; sauf: string }): { passe: ChoixVise; secret: ChoixVise } | undefined {
  const { cx } = k;
  const candidats = PASSES.flatMap((p) => {
    if (p.id === garder?.sauf || !possible(k, p) || p.saufFamilles?.includes(k.metier.famille)) return [];
    if ((p.peuples && !p.peuples.includes(k.peuple)) || (p.exige && !p.exige.some((t) => k.tags.has(t)))) return [];
    // « A tenu les comptes de… » : une faction qu'il a quittée, donc pas son employeur.
    const cibles = p.cible ? cx.cibles(p.cible, { ailleurs: [...k.sauf, ...(k.faction ? [k.faction] : [])] }) : [];
    if (p.cible && !cibles.length) return [];
    return [{ p, cible: p.cible ? alea.choisir(cibles).id : undefined }];
  });
  const retenu = peser(alea, candidats, ({ p }) => {
    if (garder && !p.secrets.some((s) => !contredit(garder.motivation, p.id, s.id))) return 0;
    return ((p.poids ?? 1) * (p.mene?.includes(k.metier.famille) ? 1.8 : 1)) / (1 + 2 * cx.usage(p.id));
  });
  if (!retenu) return undefined;
  const { p, cible } = retenu;
  const passe: ChoixVise = { id: p.id, ...(cible ? { cible } : {}) };
  const secret = tirerSecret(k, passe, aleaSecret, garder && { motivation: garder.motivation });
  return secret && { passe, secret };
}

function tirerSecret(k: Cadre, passe: ChoixVise, alea: Alea, garder?: { motivation: string; sauf?: string }): ChoixVise | undefined {
  const p = PASSES_PAR_ID[passe.id]!;
  const s = peser(alea, secretsPossibles(k, p, passe.cible, alea.derive("cible")), (x) =>
    x.s.id === garder?.sauf || (garder && contredit(garder.motivation, p.id, x.s.id)) ? 0 : 1 / (1 + 4 * k.cx.usage(x.s.id)),
  );
  return s && { id: s.s.id, ...(s.cible ? { cible: s.cible } : {}) };
}

function tirerMotivation(k: Cadre, attitude: Attitude, passe: string, secret: string, alea: Alea, sauf?: string): ChoixVise | undefined {
  const { cx } = k;
  const themes = PASSES_PAR_ID[passe]!.themes;
  const tirCible = alea.derive("cible");
  const ciblesDe = (m: Motivation): Entite[] => {
    if (!m.cible) return [];
    let l = cx.cibles(m.cible, { ailleurs: k.sauf });
    if (m.membre === true) l = l.filter((e) => e.id === k.faction);
    if (m.membre === false) l = l.filter((e) => e.id !== k.faction);
    if (m.genres) l = l.filter((e) => m.genres!.includes(cx.carte.genre(e)));
    return l;
  };
  const candidats = MOTIVATIONS.flatMap((m) => {
    if (m.id === sauf || !possible(k, m) || (m.attitudes && !m.attitudes.includes(attitude)) || contredit(m.id, passe, secret)) return [];
    if (m.id === "n-lire" && ["ecrit", "temple", "autorite", "commerce"].includes(k.metier.famille)) return [];
    const cibles = ciblesDe(m);
    if (m.cible && !cibles.length) return [];
    return [{ m, cible: m.cible ? tirCible.choisir(cibles).id : undefined }];
  });
  // Les envies sans page à viser ne servent que si le carnet n'offre presque rien.
  const visees = candidats.filter((x) => x.cible);
  const liste = visees.length >= 8 ? visees : candidats;
  const r = peser(alea, liste, ({ m }) => (m.themes.some((t) => themes.includes(t)) ? 2 : 1) / (1 + 4 * cx.usage(m.id)));
  return r && { id: r.m.id, ...(r.cible ? { cible: r.cible } : {}) };
}

function tirerManiere(k: Cadre, attitude: Attitude, passe: string, alea: Alea, sauf?: string): string {
  const themes = PASSES_PAR_ID[passe]!.themes;
  const liste = MANIERES.filter((m) => m.id !== sauf && possible(k, m) && (!m.attitudes || m.attitudes.includes(attitude)) && (!m.peuples || m.peuples.includes(k.peuple)));
  return peser(alea, liste, (m) => (m.themes?.some((t) => themes.includes(t)) ? 2 : 1) / (1 + 2 * k.cx.usage(`m:${m.id}`)))!.id;
}

/** Profil du SRD : le rôle d'abord, puis le métier, puis ce que le passé ou le secret a laissé. Jamais tiré au sort. */
export function choisirProfil(x: Pick<ChoixPnj, "metier" | "passe" | "secret" | "role" | "rang" | "attitude" | "age" | "peuple" | "niveauGroupe">): { profil: string; raison: string } {
  const m = METIERS[x.metier]!;
  const role = x.role ? ROLES[x.role] : undefined;
  if (role?.profil) {
    const fort = x.niveauGroupe >= 5 && role.profil[0] !== role.profil[1];
    return { profil: role.profil[fort ? 1 : 0], raison: fort ? "son rôle ici, pour un groupe de niveau 5 ou plus" : "son rôle ici" };
  }
  const servi = x.passe.id === "soldat" || x.passe.id === "guet";
  if (m.profil !== "roturier") {
    if (servi && ["garde", "malfrat", "eclaireur"].includes(m.profil) && ageHumain(PEUPLES_5E[x.peuple], x.age) >= 34)
      return { profil: "veteran", raison: "métier armé, et des années de service derrière" };
    return { profil: m.profil, raison: `son métier (${m.m})` };
  }
  const double = SECRETS[x.secret.id]?.profil;
  if (double) return { profil: double, raison: "sa double vie" };
  if (servi) return { profil: "garde", raison: "ses années sous les armes" };
  if (x.attitude === "hostile" && ["bagne", "rue", "contrebande"].includes(x.passe.id)) return { profil: "bandit", raison: "son passé, et une humeur à se battre" };
  if (x.rang === "notable") return { profil: "noble", raison: "son rang" };
  return { profil: "roturier", raison: "un métier sans arme" };
}

function choisirAlignement(p: Passe, profil: string, alea: Alea): string {
  const exclut = PROFILS[profil]!.exclut;
  const ok = p.alignements.filter((x) => !(exclut === "loyal" && x.startsWith("loyal")) && !(exclut === "bon" && x.endsWith("bon")));
  return ok.length ? alea.choisir(ok) : "neutre";
}

const COUPES = ["coupés court", "noués sur la nuque", "en bataille", "tressés", "rasés sur les côtés", "longs et lâchés", "sous un foulard", "tirés en arrière"];

/** Le gris vient avec l'âge, quel que soit le peuple. */
function couleurCheveux(couleurs: string[], ageH: number, alea: Alea): string {
  const c = alea.choisir(couleurs);
  const r = alea.suivant();
  if (ageH >= 62) return r < 0.6 ? "blancs" : "gris";
  if (ageH >= 45 && r < 0.6) return "grisonnants";
  return c;
}

/** Gens et lieux que son métier lui fait fréquenter. */
function tirerRelations(cx: Contexte, x: ChoixPnj, alea: Alea): ChoixPnj["relations"] {
  const { carte } = cx;
  const m = METIERS[x.metier]!;
  const out: ChoixPnj["relations"] = [];
  const zone = x.lieu ? cx.zone(carte.pages.get(x.lieu)) : [];
  const connu = new Set([x.origine, x.motivation.cible, x.secret.cible]);
  const patron = x.poste ? carte.patron(x.poste) : undefined;
  if (patron && !m.tient && patron.id !== x.origine) out.push({ id: patron.id, regle: ["auberge", "spectacle", "temple", "ordre"].includes(m.famille) && m.id !== "mercenaire" ? "emploi" : "loge" });
  if (m.local) {
    const ou = zone.filter((e) => e.id !== x.poste && m.local!.genres.includes(carte.genre(e)));
    if (ou.length) out.push({ id: alea.choisir(ou).id, regle: "local" });
  }
  // Au moins une personne ou une faction du carnet, quand il y a quelqu'un ici.
  const type = (id?: string) => (id ? carte.pages.get(id)?.type : undefined);
  const relie = [x.faction, x.origine, x.motivation.cible, x.secret.cible, ...out.map((r) => r.id)].some((id) => type(id) === "pnj" || type(id) === "faction");
  if (!relie || (!out.length && alea.suivant() < 0.5)) {
    const tables = zone.filter((e) => ["auberge", "taverne"].includes(carte.genre(e)) && e.id !== x.poste).flatMap((e) => carte.patron(e.id) ?? []);
    const verre = tables.filter((p) => !connu.has(p.id) && !out.some((r) => r.id === p.id));
    const voisins = (x.lieu ? carte.habitants(x.lieu) : []).filter((p) => !connu.has(p.id) && !out.some((r) => r.id === p.id));
    if (verre.length) out.push({ id: alea.choisir(verre).id, regle: "verre" });
    else if (voisins.length) out.push({ id: alea.choisir(voisins).id, regle: "voisin" });
    else if (!relie) {
      // Seul ici : quelqu'un du pays le connaît au moins de vue.
      const pays = carte.pnjs.filter((p) => !pageReservee(p));
      if (pays.length) out.push({ id: alea.choisir(pays).id, regle: "vue" });
    }
  }
  return out;
}

function tirerNom(cx: Contexte, x: Pick<ChoixPnj, "peuple" | "genre" | "origine" | "role">, alea: Alea, famille?: string): { prenom: string; famille: string } {
  const entites = cx.d.contenu.entites;
  const pris = nomsPris(entites);
  const complets = new Set(entites.map((e) => e.nom.toLowerCase()));
  const { culture } = PEUPLES_5E[x.peuple];
  const region = cx.d.contenu.monde.graine;
  const autre = x.origine ? cx.carte.pages.get(x.origine) : undefined;
  if (!famille && autre && x.role && ROLES[x.role]?.parent) famille = nomDeFamille(autre);
  for (let i = 0; ; i++) {
    const prenom = genererNom({ region, culture, sorte: x.genre, alea, pris });
    const f = famille ?? genererNom({ region, culture, sorte: "famille", alea, pris });
    if (f !== prenom && !complets.has(`${prenom} ${f}`.toLowerCase())) return { prenom, famille: f };
    if (i > 200) throw new Error("Plus de nom libre dans ce carnet.");
  }
}

/** « Bastien Lorge » donne « Lorge » ; « Fréwin le passeur » n'a pas de nom de famille. */
function nomDeFamille(e: Entite): string | undefined {
  const c = e.donnees.pnj;
  if (c) return c.famille;
  const mots = e.nom.split(" ");
  return mots.length > 1 && /^\p{Lu}/u.test(mots.at(-1)!) ? mots.at(-1) : undefined;
}

// ---------- nouveau tirage d'un seul élément ----------

/**
 * Tire à nouveau un élément sans toucher aux autres. Un nouveau passé amène son propre secret :
 * les deux changent ensemble. Le profil de stats suit s'il en dépend.
 */
export function retirer(contenu: ContenuMonde, entite: Entite, element: Element): ChoixPnj {
  const x = entite.donnees.pnj;
  if (!x || !METIERS[x.metier] || !PASSES_PAR_ID[x.passe.id] || !SECRETS[x.secret.id])
    throw new ContrainteImpossible("element-epuise", "element", "Cette page n'a pas été écrite par le générateur, ou par une version trop ancienne.");
  const cx = new Contexte({ contenu, page: x.origine, role: x.role, lieu: x.poste ?? x.lieu }, entite.id);
  const n = (x.tirages[element] ?? 0) + 1;
  const alea = creerAlea(entite.graine).derive(`${element}#${n}`);
  const ici = x.poste ? cx.carte.pages.get(x.poste) : undefined;
  const k: Cadre = {
    cx,
    metier: METIERS[x.metier]!,
    rang: x.rang,
    ageH: ageHumain(PEUPLES_5E[x.peuple], x.age),
    peuple: x.peuple,
    tags: ici ? cx.carte.etiquettes(ici) : new Set(),
    faction: x.faction,
    sauf: x.origine && cx.carte.pages.get(x.origine)?.type === "pnj" ? [x.origine] : [],
  };
  const epuise = (quoi: string) => new ContrainteImpossible("element-epuise", "element", `Les tables n'ont pas d'autre ${quoi} qui convienne à ce PNJ.`);
  const y: ChoixPnj = { ...x, tirages: { ...x.tirages, [element]: n } };
  switch (element) {
    case "nom":
      // Un parent garde le nom de famille.
      Object.assign(y, tirerNom(cx, x, alea, x.role && ROLES[x.role]?.parent ? x.famille : undefined));
      return y;
    case "maniere":
      y.maniere = tirerManiere(k, x.attitude, x.passe.id, alea, x.maniere);
      return y;
    case "motivation": {
      const m = tirerMotivation(k, x.attitude, x.passe.id, x.secret.id, alea, x.motivation.id);
      if (!m) throw epuise("motivation");
      y.motivation = m;
      return y;
    }
    case "secret": {
      const s = tirerSecret(k, x.passe, alea, { motivation: x.motivation.id, sauf: x.secret.id });
      if (!s) throw epuise("secret");
      y.secret = s;
      break;
    }
    case "passe": {
      const s = tirerPasse(k, alea, alea.derive("secret"), { motivation: x.motivation.id, sauf: x.passe.id });
      if (!s) throw epuise("passé");
      Object.assign(y, s);
      break;
    }
  }
  const { profil } = choisirProfil(y);
  if (profil !== x.profil || element === "passe") {
    y.profil = profil;
    y.alignement = choisirAlignement(PASSES_PAR_ID[y.passe.id]!, profil, alea.derive("alignement"));
  }
  return y;
}

/** Préfixe stable des identifiants posés par une page générée. */
export const empreinte = (mondeId: string, graine: string): string => hacher(`${mondeId}|${graine}`).toString(36) + hacher(`${graine}|${mondeId}`).toString(36);

/**
 * Vrai si la page peut être citée devant les joueurs. Un donjon ne l'est jamais : dire qui y travaille,
 * c'est dire qu'il est occupé.
 */
export const citable = (e: Entite | undefined): boolean => !!e && !pageReservee(e) && e.type !== "donjon";
