// Du PNJ aux proportions : peuple d'abord, puis carrure, genre et âge ; le reste (« traits libres ») est tiré au sort.
// Repère de la tête : u de -1 (côté du regard) à 1 (côté de l'oreille), v de 0 (sommet du crâne) à 1 (menton).
import type { Alea } from "../../core/alea";
import type { Apparence, IdPeuple } from "../../core/pnj";
import { ENCRE, GRIS, INDIGO, OCRE, SIENNE, VESSIE, type Point } from "./pinceau";

export type Couleur = readonly [teinte: string, opacite: number];

export interface Morpho {
  /** Tête : axe, sommet, hauteur, demi-largeur. */
  cx: number;
  top: number;
  h: number;
  w: number;
  /** Hauteurs du visage (v). */
  vOeil: number;
  vNez: number;
  vBouche: number;
  front: number;
  pommette: number;
  joue: number;
  machoire: number;
  menton: number;
  mentonLong: number;
  arcade: number;
  oeil: { larg: number; ouvert: number; incline: number; couleur: string };
  sourcil: { epais: number; arque: number };
  nez: { type: Nez; long: number; large: number };
  bouche: { large: number; levres: number };
  oreille: { type: "ronde" | "elfe" | "gnome" | "halfelin" | "orc" | "naine"; k: number };
  barbe?: Barbe;
  crocs: boolean;
  taches: boolean;
  /** Écart des yeux, hauteur et pointe de la racine des cheveux, fossette au menton, paupière lourde. */
  ecart: number;
  implant: number;
  pointe: number;
  fossette: boolean;
  lourde: number;
  jeune: number;
  /** Cou et épaules, en px. */
  cou: { x: number; y: number; long: number; demi: number };
  ep: { demi: number; pente: number; baisse: number };
  voute: number;
  peau: { couches: Couleur[]; ombre: Couleur; rouge: Couleur };
  age: number;
  femme: boolean;
  peuple: IdPeuple;
  cheveux: { teinte: Couleur; trait: string; boucles: boolean; meches: boolean };
}

export const NEZ = ["droit", "busque", "retrousse", "epate", "pointu", "rond", "bosse"] as const;
export type Nez = (typeof NEZ)[number];
export const BARBES = ["chaume", "moustache", "bouc", "courte", "pleine", "naine", "tresses", "fourche", "favoris", "pointe"] as const;
export type Barbe = (typeof BARBES)[number];

type Plage = [number, number];
interface Type {
  h: number; w: Plage; top: number; vOeil: number; vNez: number; vBouche: number; front: Plage; pommette: Plage; joue: Plage; machoire: Plage; menton: Plage; mentonLong: Plage; arcade: Plage;
  oeil: { larg: Plage; ouvert: Plage; incline: Plage; couleurs: string[] };
  sourcil: { epais: Plage; arque: Plage };
  nez: { types: Nez[]; long: Plage; large: Plage };
  bouche: { large: Plage; levres: Plage };
  oreille: Morpho["oreille"]["type"];
  cou: number; couDemi: number; epaules: number; pente: number;
  peaux: { couches: Couleur[]; ombre: Couleur; rouge: Couleur }[];
  barbes: (Barbe | undefined)[];
  formes: Forme[];
}

/** Formes de visage : elles s'ajoutent aux proportions du peuple. */
const FORMES = {
  ovale: { w: 1, h: 1, front: 0, pommette: 0, joue: 0, machoire: 1, menton: 1, long: 0 },
  ronde: { w: 1.05, h: 0.96, front: 0.01, pommette: -0.02, joue: 0.09, machoire: 1.03, menton: 0.95, long: -0.02 },
  carree: { w: 1.03, h: 0.98, front: 0.03, pommette: 0, joue: 0.02, machoire: 1.17, menton: 1.3, long: -0.008 },
  longue: { w: 0.92, h: 1.07, front: -0.01, pommette: 0, joue: -0.03, machoire: 0.99, menton: 1, long: 0.022 },
  coeur: { w: 1.02, h: 0.99, front: 0.06, pommette: 0.05, joue: -0.05, machoire: 0.84, menton: 0.72, long: 0.008 },
  poire: { w: 1, h: 1, front: -0.06, pommette: -0.02, joue: 0.1, machoire: 1.13, menton: 1.1, long: 0 },
  anguleuse: { w: 0.97, h: 1.03, front: 0, pommette: 0.07, joue: -0.1, machoire: 1.03, menton: 0.82, long: 0.022 },
} as const;
type Forme = keyof typeof FORMES;

const BRUN = "#6b4326";
const YEUX = ["#5a3c22", "#5a3c22", "#6f7f2c", "#4d6480", "#7a6a4a", "#3c2a1c"];
const ombreFroide: Couleur = [GRIS, 0.24];
const rougeur: Couleur = [SIENNE, 0.2];
// Peaux humaines, de la plus claire à la plus foncée ; elfes, nains et halfelins y puisent aussi.
const CLAIRE = { couches: [["#c26a3c", 0.21]] as Couleur[], ombre: ombreFroide, rouge: rougeur };
const HALEE = { couches: [["#b85f30", 0.25], [OCRE, 0.14]] as Couleur[], ombre: ombreFroide, rouge: rougeur };
const OLIVE = { couches: [[OCRE, 0.3], [SIENNE, 0.2]] as Couleur[], ombre: [GRIS, 0.28] as Couleur, rouge: rougeur };
const BRUNE = { couches: [["#96501f", 0.46]] as Couleur[], ombre: ["#4a3226", 0.24] as Couleur, rouge: ["#8a3a22", 0.18] as Couleur };
const FONCEE = { couches: [["#7d421c", 0.62]] as Couleur[], ombre: ["#3a241a", 0.26] as Couleur, rouge: ["#7a2f1c", 0.18] as Couleur };
const EBENE = { couches: [["#5f3018", 0.72]] as Couleur[], ombre: ["#2e1d18", 0.28] as Couleur, rouge: ["#6a2a1c", 0.16] as Couleur };
const ROUGEAUDE = { couches: [["#bd5c34", 0.31]] as Couleur[], ombre: ombreFroide, rouge: [SIENNE, 0.32] as Couleur };

const TYPES: Record<IdPeuple, Type> = {
  humain: {
    h: 104, w: [40, 45], top: 24, vOeil: 0.5, vNez: 0.695, vBouche: 0.805, front: [0.94, 1.02], pommette: [0, 0.07], joue: [-0.04, 0.05], machoire: [0.86, 1.08], menton: [0.85, 1.15], mentonLong: [-0.01, 0.035], arcade: [0, 0.04],
    oeil: { larg: [0.92, 1.08], ouvert: [0.85, 1.05], incline: [-1.2, 1.6], couleurs: YEUX }, sourcil: { epais: [2, 3.4], arque: [0.6, 1.6] },
    nez: { types: ["droit", "busque", "retrousse", "epate", "pointu", "rond", "bosse"], long: [0.85, 1.15], large: [0.85, 1.2] }, bouche: { large: [0.85, 1.12], levres: [0.75, 1.3] },
    formes: ["ovale", "ronde", "carree", "longue", "coeur", "poire", "anguleuse"],
    oreille: "ronde", cou: 14, couDemi: 17, epaules: 88, pente: 6,
    peaux: [CLAIRE, CLAIRE, HALEE, HALEE, OLIVE, BRUNE, FONCEE, EBENE],
    barbes: [undefined, undefined, undefined, "chaume", "chaume", "moustache", "courte", "courte", "pleine", "bouc"],
  },
  nain: {
    h: 98, w: [50, 54], top: 40, vOeil: 0.485, vNez: 0.715, vBouche: 0.835, front: [0.94, 1], pommette: [0.04, 0.1], joue: [0.03, 0.1], machoire: [1.12, 1.26], menton: [1.25, 1.5], mentonLong: [-0.03, 0], arcade: [0.05, 0.09],
    oeil: { larg: [0.82, 0.92], ouvert: [0.72, 0.88], incline: [-1.6, 0], couleurs: ["#4d6480", "#5a3c22", "#6d6a66", "#3c2a1c"] }, sourcil: { epais: [4, 5.6], arque: [0.2, 0.9] },
    nez: { types: ["rond", "epate", "bosse", "busque"], long: [1.1, 1.3], large: [1.4, 1.75] }, bouche: { large: [0.95, 1.12], levres: [0.7, 1] },
    formes: ["ronde", "carree", "poire", "ovale", "anguleuse"],
    oreille: "naine", cou: 3, couDemi: 25, epaules: 98, pente: 2,
    peaux: [ROUGEAUDE, ROUGEAUDE, HALEE, CLAIRE, BRUNE, FONCEE],
    barbes: ["naine", "tresses", "fourche", "pleine"],
  },
  elfe: {
    h: 105, w: [37.5, 41], top: 22, vOeil: 0.505, vNez: 0.69, vBouche: 0.79, front: [0.98, 1.06], pommette: [0.02, 0.07], joue: [-0.07, -0.02], machoire: [0.8, 0.9], menton: [0.68, 0.86], mentonLong: [0.01, 0.035], arcade: [-0.01, 0.01],
    oeil: { larg: [1.22, 1.36], ouvert: [0.95, 1.1], incline: [2.6, 4], couleurs: ["#6f7f2c", "#4d6480", "#c99a3c", "#5c3a5a", "#5a3c22"] }, sourcil: { epais: [1.2, 1.8], arque: [1.6, 2.6] },
    nez: { types: ["droit", "pointu", "busque", "retrousse", "bosse"], long: [0.92, 1.18], large: [0.62, 0.78] }, bouche: { large: [0.78, 0.92], levres: [0.9, 1.25] },
    formes: ["ovale", "longue", "coeur", "anguleuse", "ronde"],
    oreille: "elfe", cou: 25, couDemi: 12, epaules: 74, pente: 12,
    peaux: [{ couches: [[SIENNE, 0.1], [INDIGO, 0.05]], ombre: [INDIGO, 0.17], rouge: [SIENNE, 0.12] }, CLAIRE, { couches: [[OCRE, 0.24], [SIENNE, 0.1]], ombre: [GRIS, 0.22], rouge: [SIENNE, 0.14] }, BRUNE, EBENE],
    barbes: [undefined],
  },
  halfelin: {
    h: 92, w: [45, 48], top: 50, vOeil: 0.535, vNez: 0.71, vBouche: 0.82, front: [0.98, 1.04], pommette: [0.01, 0.05], joue: [0.05, 0.12], machoire: [0.98, 1.08], menton: [0.85, 1.05], mentonLong: [-0.045, -0.015], arcade: [-0.01, 0.01],
    oeil: { larg: [1, 1.12], ouvert: [1.08, 1.25], incline: [-0.8, 1.2], couleurs: ["#5a3c22", "#7a6a4a", "#6f7f2c", "#5a3c22"] }, sourcil: { epais: [2, 3.2], arque: [1.2, 2.2] },
    nez: { types: ["rond", "retrousse", "epate", "droit", "busque"], long: [0.72, 0.88], large: [1.05, 1.3] }, bouche: { large: [1, 1.2], levres: [0.8, 1.1] },
    formes: ["ronde", "poire", "ovale", "coeur", "carree"],
    oreille: "halfelin", cou: 8, couDemi: 15, epaules: 70, pente: 10,
    peaux: [ROUGEAUDE, HALEE, HALEE, CLAIRE, OLIVE, BRUNE, FONCEE],
    barbes: [undefined, undefined, "favoris"],
  },
  gnome: {
    h: 106, w: [42, 45], top: 38, vOeil: 0.575, vNez: 0.765, vBouche: 0.86, front: [1.1, 1.18], pommette: [0.04, 0.1], joue: [-0.03, 0.05], machoire: [0.88, 1], menton: [0.74, 0.95], mentonLong: [-0.01, 0.02], arcade: [0, 0.03],
    oeil: { larg: [1.08, 1.22], ouvert: [1.12, 1.32], incline: [-0.5, 1.6], couleurs: ["#4d6480", "#6f7f2c", "#c99a3c", "#5c3a5a", "#5a3c22"] }, sourcil: { epais: [2.6, 4.4], arque: [1.8, 3.2] },
    nez: { types: ["pointu", "rond", "busque", "bosse", "retrousse"], long: [1.35, 1.65], large: [1.15, 1.45] }, bouche: { large: [0.9, 1.15], levres: [0.6, 0.85] },
    formes: ["ovale", "coeur", "longue", "poire", "ronde", "anguleuse"],
    oreille: "gnome", cou: 8, couDemi: 11, epaules: 58, pente: 9,
    peaux: [{ couches: [[OCRE, 0.34], [SIENNE, 0.14]], ombre: ombreFroide, rouge: [SIENNE, 0.3] }, { couches: [["#9a6a3c", 0.4]], ombre: [GRIS, 0.26], rouge: [SIENNE, 0.26] }, ROUGEAUDE, BRUNE],
    barbes: [undefined, "pointe", "pointe", "moustache", "favoris"],
  },
  orc: {
    h: 104, w: [50, 54], top: 38, vOeil: 0.455, vNez: 0.645, vBouche: 0.79, front: [0.82, 0.9], pommette: [0.05, 0.1], joue: [0, 0.06], machoire: [1.28, 1.42], menton: [1.35, 1.6], mentonLong: [0, 0.03], arcade: [0.05, 0.08],
    oeil: { larg: [0.84, 0.94], ouvert: [0.7, 0.84], incline: [0.4, 2], couleurs: ["#c99a3c", "#8a4d2a", "#5a3c22", "#c99a3c"] }, sourcil: { epais: [3.4, 4.8], arque: [-0.3, 0.5] },
    nez: { types: ["epate", "bosse", "epate", "rond", "busque"], long: [0.7, 0.9], large: [1.45, 1.75] }, bouche: { large: [1.25, 1.42], levres: [0.7, 1] },
    formes: ["carree", "poire", "ovale", "anguleuse", "longue"],
    oreille: "orc", cou: 2, couDemi: 31, epaules: 100, pente: 12,
    peaux: [
      { couches: [[VESSIE, 0.4], [GRIS, 0.16]], ombre: ["#3c4630", 0.26], rouge: [SIENNE, 0.14] },
      { couches: [["#5e7350", 0.5]], ombre: ["#33402c", 0.26], rouge: [SIENNE, 0.14] },
      { couches: [["#66727a", 0.46], [VESSIE, 0.1]], ombre: [INDIGO, 0.24], rouge: [SIENNE, 0.14] },
      { couches: [["#7d6a42", 0.5], [VESSIE, 0.14]], ombre: ["#40371f", 0.26], rouge: [SIENNE, 0.16] },
    ],
    barbes: [undefined, undefined, undefined, "bouc", "tresses"],
  },
};

/** Peau grise des gnomes des profondeurs. */
const SVIRFNEBLIN = { couches: [["#6d7076", 0.5]] as Couleur[], ombre: [INDIGO, 0.24] as Couleur, rouge: ["#5c3a5a", 0.14] as Couleur };

/** Ce que chaque carrure change. w : visage, ep : épaules, cou, joue, top : place de la tête. */
const CARRURES: Record<string, { w?: number; ep?: number; cou?: number; couL?: number; joue?: number; mach?: number; top?: number; voute?: number }> = {
  sec: { w: 0.94, ep: 0.9, cou: 0.88, joue: -0.09, mach: 0.96 },
  trapu: { w: 1.04, ep: 1.07, cou: 1.18, couL: -5, joue: 0.03, mach: 1.06, top: 5 },
  grand: { w: 0.96, ep: 1, cou: 0.98, couL: 7, top: -4 },
  large: { w: 1.03, ep: 1.14, cou: 1.18, couL: -2, joue: 0.02, mach: 1.08 },
  menu: { w: 0.95, ep: 0.8, cou: 0.84, joue: -0.03, mach: 0.93, top: 5 },
  voûté: { ep: 0.95, cou: 0.98, joue: -0.05, top: 8, couL: -4, voute: 13 },
  robuste: { w: 1.02, ep: 1.1, cou: 1.22, joue: 0.02, mach: 1.08 },
  élancé: { w: 0.94, ep: 0.92, cou: 0.9, couL: 6, joue: -0.05, mach: 0.95, top: -3 },
  rond: { w: 1.09, ep: 1.05, cou: 1.15, couL: -5, joue: 0.14, mach: 1.04, top: 3 },
  vif: { w: 0.96, ep: 0.88, cou: 0.9, joue: -0.04 },
  massif: { w: 1.05, ep: 1.18, cou: 1.32, couL: -3, joue: 0.04, mach: 1.1 },
};
export const CARRURES_DESSINEES = Object.keys(CARRURES);

/** Carrure écrite à la main, au féminin ou dans une phrase (« menue, peau grise »). */
export function lireCarrure(texte: string): string {
  if (CARRURES[texte]) return texte;
  const mots = texte.toLowerCase().split(/[^\p{L}]+/u);
  return CARRURES_DESSINEES.find((k) => mots.some((x) => x === k || x === `${k}e`)) ?? (mots.includes("sèche") ? "sec" : mots.includes("vive") ? "vif" : mots.includes("massive") ? "massif" : "");
}

/** Couleurs de cheveux des tables : lavis, puis couleur du trait des mèches. */
const CHEVEUX: Record<string, [Couleur, string]> = {
  bruns: [["#6a3812", 0.74], "#33221a"],
  noirs: [["#26211f", 0.92], "#1c1816"],
  châtains: [["#96561c", 0.66], "#4a2f1c"],
  "châtain foncé": [["#6f3f18", 0.7], "#3a261a"],
  blonds: [[OCRE, 0.52], "#7a5a22"],
  roux: [["#b85a24", 0.6], "#6e3014"],
  "gris fer": [["#5f6468", 0.56], "#33363a"],
  "blond pâle": [["#d6b566", 0.36], "#8a7238"],
  auburn: [["#8c3c20", 0.6], "#4e2012"],
  argentés: [["#7f8c9e", 0.32], "#5a6474"],
  "bruns bouclés": [["#6a3812", 0.74], "#33221a"],
  "châtains bouclés": [["#96561c", 0.66], "#4a2f1c"],
  "blonds bouclés": [[OCRE, 0.52], "#7a5a22"],
  "roux bouclés": [["#b85a24", 0.6], "#6e3014"],
  "blond paille": [["#d8ac48", 0.46], "#86672a"],
  "blancs dès l'enfance": [["#8f959c", 0.13], "#777c84"],
  "noir de suie": [["#202126", 0.95], "#17181a"],
  "brun sombre": [["#44280f", 0.84], "#241811"],
  grisonnants: [["#6e5a48", 0.5], "#4a4038"],
  gris: [["#7b7f83", 0.36], "#55595d"],
  blancs: [["#8f959c", 0.12], "#7b8087"],
};
export const COULEURS_DESSINEES = Object.keys(CHEVEUX);
const NOMS_COULEUR = Object.keys(CHEVEUX).sort((a, b) => b.length - a.length);
/** Couleur connue des tables, sinon la plus proche par le mot (« brune », « rousse », « poivre et sel »). */
export const couleurCheveux = (texte: string): string => couleurDite(texte) ?? "bruns";
/** undefined si le texte ne dit aucune couleur. */
export function couleurDite(texte: string): string | undefined {
  if (CHEVEUX[texte]) return texte;
  const t = texte.toLowerCase();
  const direct = NOMS_COULEUR.find((c) => t.includes(c.replace(/s$/, "")));
  if (direct) return direct;
  const mots: [RegExp, string][] = [[/bru/, "bruns"], [/noir|jais/, "noirs"], [/châtain/, "châtains"], [/blond|paille/, "blonds"], [/rou(x|ss)/, "roux"], [/argent/, "argentés"], [/poivre|grison/, "grisonnants"], [/gris/, "gris"], [/blanc/, "blancs"]];
  return mots.find(([r]) => r.test(t))?.[1];
}

const borne = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Avant 21 ans, pas de barbe ; ensuite elle pousse. Les nains commencent plus tôt et vont plus loin. */
function barbeSelonAge(b: Barbe | undefined, age: number, peuple: IdPeuple): Barbe | undefined {
  const fournie = b && !["chaume", "moustache", "favoris"].includes(b);
  if (peuple === "nain") return !fournie ? b : age < 24 ? "chaume" : age < 32 ? "courte" : b;
  return age < 21 ? undefined : age < 27 && fournie ? "chaume" : b;
}

export function morphologie(a: Apparence, alea: Alea, options: { epauleBasse?: boolean; barbe?: Barbe | "aucune"; peau?: "svirfneblin" } = {}): Morpho {
  const T = TYPES[a.peuple];
  const femme = a.genre === "f";
  const age = a.ageHumain;
  const c = CARRURES[lireCarrure(a.carrure)] ?? {};
  // Tirages dans un ordre fixe : chaque trait a sa place, quoi que dise le reste.
  const t = alea.derive("traits");
  const entre = ([x, y]: Plage) => t.entre(x, y);
  /** Tirage élargi : les visages d'un même peuple s'éloignent les uns des autres sans quitter leur famille. */
  const large = ([x, y]: Plage, k = 0.5) => t.entre(x - (y - x) * k, y + (y - x) * k);
  const vieux = borne((age - 34) / 41, 0, 1);
  const jeune = borne((34 - age) / 16, 0, 1);
  const F = FORMES[t.choisir(T.formes)];
  const w = entre(T.w) * (c.w ?? 1) * (femme ? 0.96 : 1) * F.w;
  const h = T.h * t.entre(0.98, 1.03) * (femme ? 0.98 : 1) * F.h * (1 - jeune * 0.035);
  const top = T.top + (c.top ?? 0) + vieux * 5;
  const demi = Math.min(99, T.epaules * (c.ep ?? 1) * (femme ? 0.9 : 1) * (1 - vieux * 0.06) * (1 - jeune * 0.07));
  const long = Math.max(0, T.cou + (c.couL ?? 0) - vieux * 3);
  const voute = (c.voute ?? 0) + vieux * 9;
  const cx = (a.peuple === "gnome" ? 90 : a.peuple === "orc" ? 93 : 98) - voute * 0.7;
  const barbes = t.choisir(T.barbes);
  const nez = t.choisir(T.nez.types);
  const peau = options.peau === "svirfneblin" ? SVIRFNEBLIN : t.choisir(T.peaux);
  const oeil = { larg: large(T.oeil.larg) * (1 + jeune * 0.05), ouvert: large(T.oeil.ouvert, 0.35) * (1 - vieux * 0.18) * (1 + jeune * 0.16), incline: large(T.oeil.incline, 0.4) - vieux * 1.4, couleur: t.choisir(T.oeil.couleurs) };
  const taches = t.suivant() < (a.peuple === "halfelin" ? 0.4 : 0.14) && peau !== FONCEE && peau !== EBENE;
  const nom = couleurCheveux(a.cheveux.couleur);
  const [teinte, trait] = CHEVEUX[nom]!;
  const barbe = options.barbe === "aucune" ? undefined : (options.barbe ?? barbeSelonAge(femme ? undefined : barbes, age, a.peuple));
  return {
    cx, top, h, w, age, femme, peuple: a.peuple,
    vOeil: T.vOeil + t.entre(-0.016, 0.016) + jeune * 0.012, vNez: T.vNez + vieux * 0.01 + t.entre(-0.014, 0.014), vBouche: T.vBouche + vieux * 0.008 + t.entre(-0.008, 0.01),
    front: entre(T.front) + F.front,
    pommette: entre(T.pommette) + vieux * 0.03 - jeune * 0.02 + F.pommette,
    joue: entre(T.joue) + (c.joue ?? 0) - vieux * 0.06 + jeune * 0.08 + F.joue,
    machoire: entre(T.machoire) * (c.mach ?? 1) * (femme ? 0.88 : 1) * F.machoire * (1 - jeune * 0.07),
    menton: entre(T.menton) * (femme ? 0.82 : 1) * F.menton,
    mentonLong: entre(T.mentonLong) + F.long - jeune * 0.012,
    arcade: entre(T.arcade) * (femme ? 0.6 : 1),
    oeil,
    sourcil: { epais: large(T.sourcil.epais, 0.45) * (femme ? 0.72 : 1) * (1 + vieux * 0.2) * (1 - jeune * 0.22), arque: large(T.sourcil.arque, 0.8) * (femme ? 1.25 : 1) },
    nez: { type: nez, long: large(T.nez.long, 0.7) * (1 + vieux * 0.18) * (1 - jeune * 0.16), large: large(T.nez.large, 0.5) * (femme ? 0.9 : 1) * (1 + vieux * 0.12) * (1 - jeune * 0.12) },
    bouche: { large: large(T.bouche.large, 0.35), levres: large(T.bouche.levres, 0.35) * (femme ? 1.25 : 1) * (1 - vieux * 0.38) * (1 + jeune * 0.12) },
    oreille: { type: T.oreille, k: t.entre(0.84, 1.14) * (1 + vieux * 0.16) },
    ...(barbe ? { barbe } : {}),
    crocs: a.peuple === "orc",
    taches,
    ecart: t.entre(-0.045, 0.045), implant: t.entre(-0.03, 0.028), pointe: t.suivant() < 0.3 ? t.entre(0.025, 0.05) : 0, fossette: t.suivant() < 0.22, lourde: t.suivant() < 0.3 ? 1 : 0, jeune,
    cou: { x: cx + w * 0.17 + voute * 0.7, y: top + h + long, long, demi: T.couDemi * (c.cou ?? 1) * (femme ? 0.84 : 1) * (1 - jeune * 0.12) },
    ep: { demi, pente: T.pente + vieux * 4 + (voute > 10 ? 4 : 0), baisse: options.epauleBasse ? 16 : 0 },
    voute,
    peau,
    cheveux: { teinte, trait, boucles: /boucl|fris/.test(`${nom} ${a.cheveux.couleur} ${a.cheveux.coupe}`), meches: nom === "grisonnants" },
  };
}

/** Repères du corps, tirés des proportions. */
export class Corps {
  constructor(readonly m: Morpho) {}
  /** Point de la tête. */
  t = (u: number, v: number, dx = 0, dy = 0): Point => [this.m.cx + u * this.m.w + dx, this.m.top + v * this.m.h + dy];
  /** Point du buste : a de -1 (épaule du côté du regard) à 1 (épaule proche), y en px sous la ligne du cou. */
  b = (a: number, y: number): Point => {
    const { cou, ep } = this.m;
    return [cou.x + a * ep.demi * (a < 0 ? 0.92 : 1), cou.y + y + (a > 0.2 ? ep.baisse * Math.min(1, (a - 0.2) / 0.5) : 0)];
  };
}

export const teintePeau = (m: Morpho): Couleur[] => m.peau.couches;
export { BRUN, ENCRE };
