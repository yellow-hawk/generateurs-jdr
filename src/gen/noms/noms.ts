// Noms par culture. Même région (même graine de monde) = même accent.
import { creerAlea, sousGraine, type Alea } from "../../core/alea";
import type { Entite } from "../../core/types";
import { LISTES, type Culture, type SorteNom } from "./listes";
import { distance, entrainer, tirerMot, type Chaine } from "./markov";

const VOYELLES = "aeiouyàâäéèêëîïôöûüùœæ";
const estVoyelle = (l: string) => VOYELLES.includes(l);
/** Consonnes qu'on accepte par trois : attaques et groupes courants du français et des autres cultures. */
const TROIS = /^(?:.?(?:ch|ph|th|gh|sh|zh|gn|qu|ck).?|[^h][ptcbdgfv][rl]|[nrlms][^h]h|(.)\1[rl]|[rnl](.)\2|.*[nr]st.*)$/;
/** Suites qui font mal lire, ou mots français malheureux. */
const REBUTS = /(.)\1\1|[jqvwxz]$|q[^u]|[bcdfgjkpqtvz]{2}$|^[^aeiouyàâéèêîïôûœh]{3}|^(.)\2|con$|cul|v[eé]rol|merd|puta?|salop|bite|chie|pisse|nazi|viol(?!in|e)|mort$|caca|sein$|couill/;

/** Se prononce-t-il ? Règles simples : voyelles présentes, pas d'amas de consonnes ni de voyelles. */
export function prononcable(mot: string, culture: Culture): boolean {
  const m = mot.toLowerCase();
  if (m.length < 3 || ![...m].some(estVoyelle)) return false;
  // Les finales rauques font partie de la langue des orcs et des gnomes.
  const essai = culture === "orc" || culture === "gnome" || culture === "nain" ? m.replace(/(ck|rg|sk|rk|zk|kh|gg|rz|rd|kk|g|k|z)$/, "r") : m;
  if (REBUTS.test(essai)) return false;
  let c = "";
  let v = 0;
  for (const l of `${m} `) {
    if (l !== " " && !estVoyelle(l)) {
      c += l;
      v = 0;
      continue;
    }
    if (c.length > 3 || (c.length === 3 && !TROIS.test(c))) return false;
    c = "";
    if (l !== " " && ++v > (culture === "elfe" ? 3 : 2) && !/eau|ieu|oui|uie|aie|oie/.test(m)) return false;
  }
  // Une syllabe redoublée (« Tinetine ») sonne comme une erreur.
  return !/(.{2,4})\1/.test(m);
}

/** Mots courants et noms célèbres de fiction que la chaîne peut retrouver par hasard : écartés, à une lettre près pour les noms longs. */
const ECARTES = `basse biche cloche guille rille pelle perre harse lentille fantine cosette ariel aurel laurel minette fandine lardent
  cochon crotte fesse pomme poire soupe tarte tache tasse vache vesse gueuse gourde garce greluche nichon poubelle bidule morveau
  aiguille fusille brouette cuvette toilette lunette culotte bobine chaudière tartine navet patate
  legolas gimli frodon bilbon gandalf aragorn elrond arwen galadriel earendil erendil isildur boromir faramir thorin durin balin
  dwalin sauron morgoth melkor eowyn thranduil celeborn thrall durotan garrosh grommash drizzt bruenor geralt yennefer triss daenerys
  tyrion cersei arya sansa bran hodor hermione drago dumbledore gorbag shagrat ugluk grishnakh azog bolg lurtz nazgul ashnagul gimble dimble thrash niche quette brick brelle fibrin trash mialee tordek lidda krusk regdar ulfgar fargrim erevan`.trim().split(/\s+/);
const ecarte = (mot: string) => ECARTES.some((e) => e === mot || (e.length > 5 && distance(e, mot) < 2));

/** Taille minimale : les noms trop courts tombent sur des mots courants. */
const MIN: Record<SorteNom, number> = { f: 5, m: 5, famille: 6, lieu: 6 };

const modeles = new Map<string, Chaine>();

/** Chaîne d'une culture dans une région : un tiers de la liste, choisi par la graine du monde, pèse quatre fois plus. */
function chaine(region: string, culture: Culture, sorte: SorteNom): Chaine {
  const cle = `${region}|${culture}|${sorte}`;
  let c = modeles.get(cle);
  if (!c) {
    const alea = creerAlea(sousGraine(region, `accent/${culture}/${sorte}`));
    const liste = LISTES[culture][sorte];
    c = entrainer(liste.flatMap((m) => (alea.suivant() < 1 / 3 ? [m, m, m, m] : [m])));
    if (modeles.size > 200) modeles.clear();
    modeles.set(cle, c);
  }
  return c;
}

export interface OptionsNom {
  /** Graine du monde : elle donne l'accent de la région. */
  region: string;
  culture: Culture;
  sorte: SorteNom;
  alea: Alea;
  /** Noms déjà employés dans le monde (en minuscules) : évités tant qu'il en reste d'autres. */
  pris?: ReadonlySet<string>;
}

/** Un nom prononçable, différent de la liste d'entraînement et des noms déjà pris. */
export function genererNom({ region, culture, sorte, alea, pris }: OptionsNom): string {
  const c = chaine(region, culture, sorte);
  for (let essai = 0; essai < 400; essai++) {
    const mot = tirerMot(c, alea);
    if (!mot || mot.length < MIN[sorte] || !prononcable(mot, culture) || ecarte(mot)) continue;
    if (essai < 150 && pris?.has(mot)) continue;
    if (!finaleAccordee(mot, culture, sorte)) continue;
    // Trop proche d'un nom source : à une lettre près, ou nom source avec un bout collé.
    if ([...c.sources].some((s) => distance(s, mot) < 2 || (mot.startsWith(s) && mot.length - s.length < 3))) continue;
    return mot.charAt(0).toUpperCase() + mot.slice(1);
  }
  throw new Error(`Aucun nom libre pour ${culture}/${sorte} après 400 essais.`);
}

/** En français, une finale muette dit le genre : on l'exige pour les cultures dont les noms sont francisés. */
function finaleAccordee(mot: string, culture: Culture, sorte: SorteNom): boolean {
  if (culture !== "marche" && culture !== "halfelin") return true;
  if (sorte === "f") return /(e|ie|on|y)$/.test(mot);
  if (sorte === "m") return !/(e|a)$/.test(mot);
  return true;
}

/** Mots déjà employés dans les noms de pages : « Odile Varenne » réserve « odile » et « varenne ». */
export function nomsPris(entites: Iterable<Pick<Entite, "nom">>): Set<string> {
  const pris = new Set<string>();
  for (const e of entites) for (const m of e.nom.toLowerCase().split(/[\s,']+/)) if (m.length > 2) pris.add(m);
  return pris;
}

/** Nom de lieu ; les humains de la Marche composent volontiers (« Gué-… », « Val-… »). */
export function genererNomLieu(region: string, culture: Culture, alea: Alea, pris?: ReadonlySet<string>): string {
  const nom = genererNom({ region, culture, sorte: "lieu", alea, pris });
  if (culture !== "marche" || alea.suivant() < 0.65) return nom;
  return `${alea.choisir(["Gué", "Val", "Pont", "Mont"])}-${nom}`;
}
