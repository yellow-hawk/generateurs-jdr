// Petite grammaire : accords en genre, élisions, articles contractés.
// Sert aux générateurs et aux titres de l'interface (« Renvois d'Odile Varenne »).
import type { Entite } from "../core/types";

export type Genre = "f" | "m";

/** Un nom de page tel qu'on le cite dans une phrase. */
export interface NomCite {
  /** Texte affiché (« Auberge du Bac »). */
  texte: string;
  /** Article à mettre devant, s'il en faut un. */
  article?: "le" | "la" | "les";
}

/** Noms communs qui ouvrent un nom de lieu ou de faction, avec leur genre. */
const COMMUNS: Record<string, "le" | "la" | "les"> = {};
const ranger = (article: "le" | "la" | "les", mots: string) => mots.split(" ").forEach((m) => (COMMUNS[m] = article));
ranger("le", "bois bourg camp château cercle clan col comptoir conseil culte domaine donjon fort gouffre hameau manoir marais monastère moulin ordre palais plateau pont port puits quai relais sanctuaire syndicat temple tombeau val village");
ranger("la", "abbaye académie auberge bande boutique caserne caverne chapelle charbonnière combe compagnie confrérie crypte ferme forêt forge fosse fraternité garde garnison grange grotte guilde halle lande ligue loge main maison mine ruine scierie société taverne tour vallée ville");
ranger("les", "archives bains carrières caves docks écuries entrepôts frères grottes halles landes marais mines ruines sœurs thermes");

const sansAccent = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** H muet : liste courte ; tous les autres H (Hache, Hameau, Hordan) sont traités comme aspirés. */
const H_MUET = /^h(abit|elen|eloi|erb|erm|eur|ipp|irond|iv|omm|onor|opit|orten|ortic|otel|uil|umain)/;

/** Le mot commence-t-il par un son voyelle ? */
export function commenceParVoyelle(texte: string): boolean {
  const t = sansAccent(texte.replace(/^\[\[[^|\]]+\|/, "").trim());
  if (/^y/.test(t)) return !/^y[aeiou]/.test(t);
  if (/^h/.test(t)) return H_MUET.test(t);
  return /^[aeiouœæ]/.test(t) && !/^(onz|oui|ouist)/.test(t);
}

/** Nom court et article d'une page : « La Gaffe, taverne du quai » donne « La Gaffe ». */
export function citer(e: Pick<Entite, "nom" | "type">): NomCite {
  const texte = e.type === "amelioration" ? `« ${e.nom} »` : e.nom.split(",")[0]!.trim();
  if (e.type === "pnj" || e.type === "amelioration") return { texte };
  const pluriel = /^Les\s+(.+)$/.exec(texte);
  if (pluriel) return { texte: pluriel[1]!, article: "les" };
  const premier = texte.split(/[\s-]/)[0]!.toLowerCase();
  // « Pont-Brûlé » est un nom propre, « Pont de Brume » un nom commun.
  const compose = /^[^\s]+-/.test(texte);
  return compose ? { texte } : { texte, article: COMMUNS[premier] };
}

export type Preposition = "" | "de" | "à";

/** « de » + nom : « d'Odile », « de la Compagnie du Charbon », « du Bois de Vieille-Coupe », « des Écorces ». */
export function avec(prep: Preposition, n: NomCite, enveloppe: (t: string) => string = (t) => t): string {
  const nom = enveloppe(n.texte);
  const elide = commenceParVoyelle(n.texte);
  if (n.article === "les") return `${{ "": "les", de: "des", à: "aux" }[prep]} ${nom}`;
  if (n.article && elide) return `${prep ? `${prep} ` : ""}l'${nom}`;
  if (n.article === "le") return `${{ "": "le", de: "du", à: "au" }[prep]} ${nom}`;
  if (n.article === "la") return `${prep ? `${prep} ` : ""}la ${nom}`;
  if (prep === "de" && elide) return `d'${nom}`;
  return prep ? `${prep} ${nom}` : nom;
}

export const de = (e: Pick<Entite, "nom" | "type">): string => avec("de", citer(e));
export const a = (e: Pick<Entite, "nom" | "type">): string => avec("à", citer(e));

export function majuscule(t: string): string {
  // Une phrase peut s'ouvrir sur un renvoi [[id|Nom]] : le nom porte déjà sa majuscule.
  return t.startsWith("[[") ? t : t.charAt(0).toUpperCase() + t.slice(1);
}

/**
 * Remplit un modèle de phrase :
 * - `{masculin|féminin}` : accord en genre (« venu{|e} », « {Il|Elle} ») ;
 * - `{X}`, `{de X}`, `{à X}` : page citée, avec article et élision, sous forme de renvoi [[id|Nom]].
 */
export function remplir(modele: string, genre: Genre, pages: Record<string, Entite | undefined> = {}, renvois = true): string {
  const rempli = modele.replace(/\{([^{}]*)\}/g, (_, brut: string) => {
    if (brut.includes("|")) return brut.split("|")[genre === "m" ? 0 : 1]!;
    const m = /^(?:(de|à) )?([A-Z])$/.exec(brut);
    const page = m && pages[m[2]!];
    if (!m || !page) throw new Error(`Modèle incomplet : {${brut}} dans « ${modele} »`);
    return avec((m[1] ?? "") as Preposition, citer(page), renvois ? (t) => `[[${page.id}|${t}]]` : undefined);
  });
  // « ce que Odile lui doit » : la conjonction s'élide aussi devant un nom.
  return rempli.replace(/\b([Qq]u|jusqu|lorsqu|puisqu)e (?=(\[\[[^|\]]+\|)?(\p{L}+))/gu, (tout, q: string, _r, mot: string) => (commenceParVoyelle(mot) ? `${q}'` : tout));
}
