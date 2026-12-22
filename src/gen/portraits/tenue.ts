// Les vêtements : une forme de base, une encolure, des pièces rapportées. Chaque tenue des tables a sa recette.
// Coordonnées du buste : a de -1 à 1 d'une épaule à l'autre, y en px sous la base du cou.
import type { Corps } from "./morphologie";
import { ellipse, ENCRE, GRIS, INDIGO, LAQUE, le_long, melanger, OCRE, PAPIER, type Pinceau, type Point, SIENNE, VESSIE } from "./pinceau";

const LIN = "#cdb98d";
const NOIR = "#2b2a2e";
const BAS = 150;

type Col = "v" | "rond" | "haut" | "revers" | "croise" | "lacet" | "tricot";
type Piece =
  | "tablier" | "tablier-cuir" | "tablier-double" | "tablier-poches" | "gilet" | "gilets" | "chale" | "cape" | "capuche" | "fleece" | "tabard" | "cuir" | "etole" | "hermine" | "velours" | "bras-nus" | "manches-roulees" | "boutons" | "col-blanc"
  | "pieces" | "vin" | "farine" | "paille" | "sciure" | "feu" | "colle" | "terre" | "cire" | "suie" | "carreaux" | "verdi" | "lichen" | "boue" | "poches" | "sel" | "coutures" | "tan";
/** Ce qui se porte trop bas pour le buste : dessiné à part, en petit croquis. */
export type Hors = "cuissardes" | "bottes" | "bottes-ressemelees" | "guetres" | "sabots" | "manche-brulee" | "manchette" | "bandes";

export interface Tenue {
  teinte: string;
  o?: number;
  col: Col;
  pieces?: Piece[];
  /** Teinte de la pièce principale (tablier, gilet, cape…). */
  t2?: string;
  o2?: number;
  hors?: Hors;
  chapeau?: "voile" | "calotte" | "foulard";
  farine?: boolean;
}

/** Tenues telles que les tables les écrivent. */
export const TENUES: Record<string, Tenue> = {
  "un tablier de lin épais": { teinte: SIENNE, o: 0.3, col: "lacet", pieces: ["tablier"], t2: LIN, o2: 0.55 },
  "un gilet taché de vin": { teinte: LIN, o: 0.34, col: "lacet", pieces: ["gilet", "vin"], t2: SIENNE, o2: 0.46 },
  "un tablier noué deux fois": { teinte: OCRE, o: 0.22, col: "rond", pieces: ["tablier-double"], t2: SIENNE, o2: 0.4 },
  "des manches roulées, un tablier fariné": { teinte: OCRE, o: 0.3, col: "lacet", pieces: ["manches-roulees", "tablier", "farine"], t2: LIN, o2: 0.34 },
  "une blouse pleine de paille": { teinte: OCRE, o: 0.4, col: "rond", pieces: ["paille"] },
  "une veste rapiécée de couleurs": { teinte: LAQUE, o: 0.46, col: "revers", pieces: ["pieces"] },
  "un manteau trop long": { teinte: INDIGO, o: 0.44, col: "revers", pieces: ["boutons"] },
  "un manteau de bonne laine": { teinte: INDIGO, o: 0.56, col: "revers", pieces: ["boutons"] },
  "un tablier à grandes poches": { teinte: LIN, o: 0.34, col: "lacet", pieces: ["tablier-poches"], t2: OCRE, o2: 0.44 },
  "trois gilets l'un sur l'autre": { teinte: LIN, o: 0.32, col: "lacet", pieces: ["gilets"], t2: SIENNE, o2: 0.46 },
  "une cape cirée, des guêtres": { teinte: LIN, o: 0.34, col: "lacet", pieces: ["cape"], t2: VESSIE, o2: 0.5, hors: "guetres" },
  "un tablier de cuir criblé de points de feu": { teinte: GRIS, o: 0.26, col: "lacet", pieces: ["tablier-cuir", "feu"], t2: "#7a4524", o2: 0.62 },
  "une veste de toile pleine de sciure": { teinte: OCRE, o: 0.42, col: "revers", pieces: ["sciure"] },
  "un tablier raide de colle": { teinte: SIENNE, o: 0.26, col: "lacet", pieces: ["tablier-cuir", "colle"], t2: OCRE, o2: 0.44 },
  "un tablier brun, raide de tan": { teinte: LIN, o: 0.36, col: "lacet", pieces: ["tablier-cuir", "tan"], t2: "#6b3f22", o2: 0.6 },
  "un châle de sa propre laine": { teinte: LIN, o: 0.32, col: "rond", pieces: ["chale"], t2: INDIGO, o2: 0.46 },
  "une blouse grise de terre sèche": { teinte: "#8b8272", o: 0.4, col: "rond", pieces: ["terre"] },
  "un tablier noir de cire": { teinte: SIENNE, o: 0.3, col: "lacet", pieces: ["tablier-cuir", "cire"], t2: NOIR, o2: 0.66 },
  "des manches blanches de farine": { teinte: LIN, o: 0.18, col: "lacet", pieces: ["tablier", "farine"], t2: OCRE, o2: 0.34 },
  "une chemise de laine, des sabots ferrés": { teinte: VESSIE, o: 0.44, col: "lacet", pieces: ["carreaux"], hors: "sabots" },
  "un foulard sur les cheveux, plein de sciure": { teinte: OCRE, o: 0.34, col: "lacet", pieces: ["sciure"], chapeau: "foulard" },
  "des habits noirs jusqu'aux coutures": { teinte: NOIR, o: 0.66, col: "revers", pieces: ["suie"] },
  "un manteau vert délavé": { teinte: VESSIE, o: 0.38, col: "revers", pieces: ["boutons"] },
  "des bottes cirées jusqu'aux cuisses": { teinte: LIN, o: 0.36, col: "lacet", pieces: ["gilet"], t2: INDIGO, o2: 0.5, hors: "cuissardes" },
  "un tricot bleu passé au sel": { teinte: INDIGO, o: 0.46, col: "tricot", pieces: ["sel"] },
  "une vareuse qui sent la vase": { teinte: "#3f5058", o: 0.5, col: "haut", pieces: ["boue"] },
  "un gilet sans manches, des bandes aux poignets": { teinte: SIENNE, o: 0.46, col: "v", pieces: ["bras-nus"], hors: "bandes" },
  "une blouse de toile bise": { teinte: "#b09a6c", o: 0.44, col: "rond" },
  "une peau de mouton sur les épaules": { teinte: "#8a6a44", o: 0.42, col: "lacet", pieces: ["fleece"] },
  "des habits blancs de farine jusqu'aux sourcils": { teinte: LIN, o: 0.16, col: "lacet", pieces: ["farine"], farine: true },
  "un voile relevé sur un chapeau de paille": { teinte: LIN, o: 0.34, col: "rond", chapeau: "voile" },
  "des poches cousues partout": { teinte: VESSIE, o: 0.36, col: "revers", pieces: ["poches"] },
  "une calotte de cuir bouilli": { teinte: "#4a4038", o: 0.52, col: "lacet", pieces: ["suie"], chapeau: "calotte" },
  "un manteau court, des bottes graissées": { teinte: INDIGO, o: 0.48, col: "revers", pieces: ["boutons"], hors: "bottes" },
  "un tabard délavé sur la maille": { teinte: "#7b8288", o: 0.4, col: "haut", pieces: ["tabard"], t2: INDIGO, o2: 0.34 },
  "un habit sombre, boutonné jusqu'au cou": { teinte: "#262e42", o: 0.68, col: "haut", pieces: ["boutons"] },
  "un manteau de feutre à capuche": { teinte: "#45434a", o: 0.56, col: "v", pieces: ["capuche"] },
  "une armure de cuir recousue": { teinte: "#6b4326", o: 0.34, col: "haut", pieces: ["cuir", "coutures"], t2: "#7a4524", o2: 0.58 },
  "une robe sombre à col d'hermine usé": { teinte: "#2b3350", o: 0.68, col: "croise", pieces: ["hermine"] },
  "une étole rapiécée avec soin": { teinte: LIN, o: 0.4, col: "rond", pieces: ["etole"], t2: LAQUE, o2: 0.56 },
  "une robe de laine brute": { teinte: "#a88c5c", o: 0.46, col: "croise" },
  "un manteau noir verdi aux épaules": { teinte: NOIR, o: 0.6, col: "revers", pieces: ["verdi"] },
  "une blouse propre, la seule du coin": { teinte: "#9aa3ab", o: 0.14, col: "haut" },
  "des manchettes de lustrine": { teinte: LIN, o: 0.26, col: "haut", pieces: ["gilet"], t2: "#3a3a42", o2: 0.54, hors: "manchette" },
  "un habit noir, un col blanc": { teinte: NOIR, o: 0.68, col: "haut", pieces: ["boutons", "col-blanc"] },
  "une veste courte, crottée": { teinte: VESSIE, o: 0.46, col: "revers", pieces: ["boutons", "boue"] },
  "des bottes ressemelées trois fois": { teinte: VESSIE, o: 0.4, col: "lacet", pieces: ["gilet"], t2: "#6b4a2c", o2: 0.48, hors: "bottes-ressemelees" },
  "une robe de feutre vert, cousue de lichen": { teinte: VESSIE, o: 0.52, col: "croise", pieces: ["lichen"] },
  "un habit sobre, très bien coupé": { teinte: INDIGO, o: 0.58, col: "revers", pieces: ["boutons"] },
  "du velours retaillé dans un plus vieux": { teinte: LAQUE, o: 0.6, col: "haut", pieces: ["velours"] },
  "une robe brûlée aux manches": { teinte: INDIGO, o: 0.54, col: "croise", hors: "manche-brulee" },
};

const PIGMENTS: Record<string, string> = { sienne: SIENNE, ocre: OCRE, vessie: VESSIE, indigo: INDIGO, garance: LAQUE, encre: NOIR };

/** Recette d'une tenue ; un texte écrit à la main est lu par ses mots, sinon une chemise à la couleur du métier. */
export function lireTenue(t: { texte: string; pigment: string }): Tenue {
  const connue = TENUES[t.texte];
  if (connue) return connue;
  const x = t.texte.toLowerCase();
  const teinte = PIGMENTS[t.pigment] ?? SIENNE;
  const pieces: Piece[] = [];
  if (/tablier/.test(x)) pieces.push(/cuir/.test(x) ? "tablier-cuir" : "tablier");
  if (/gilet/.test(x)) pieces.push("gilet");
  if (/châle/.test(x)) pieces.push("chale");
  if (/cape/.test(x)) pieces.push("cape");
  if (/capuche/.test(x)) pieces.push("capuche");
  if (/armure|cuir bouilli/.test(x)) pieces.push("cuir");
  if (/rapiéc|pièce/.test(x)) pieces.push("pieces");
  if (/tach|sale/.test(x)) pieces.push("vin");
  if (/crott|boue/.test(x)) pieces.push("boue");
  const double = pieces.some((p) => ["tablier", "tablier-cuir", "gilet", "chale", "cape", "cuir"].includes(p));
  const col: Col = /manteau|veste|habit/.test(x) ? "revers" : /robe/.test(x) ? "croise" : /blouse/.test(x) ? "rond" : /tricot/.test(x) ? "tricot" : "lacet";
  return { teinte: double ? LIN : teinte, o: double ? 0.34 : 0.42, col, pieces, t2: teinte, o2: 0.46 };
}

export const profondeur = (t: Tenue): number => ({ v: 34, rond: 9, haut: 4, revers: 44, croise: 26, lacet: 24, tricot: 7 })[t.col];

export function silhouette(c: Corps): { g: Point[]; d: Point[] } {
  const { b, m } = c;
  const p = m.ep.pente;
  const bosse = m.voute > 9 ? 5 : 0;
  return {
    g: [b(-0.2, -4), b(-0.46, 5 + p * 0.4), b(-0.78, 12 + p), b(-0.94, 28 + p), b(-1, 62), b(-1.05, BAS)],
    d: [b(0.22, -7 - bosse), b(0.48, 3 + p * 0.4 - bosse), b(0.8, 11 + p), b(0.95, 27 + p), b(1.01, 62), b(1.07, BAS)],
  };
}

export function vetements(p: Pinceau, c: Corps, t: Tenue): void {
  const { b, m } = c;
  const { g, d } = silhouette(c);
  const o = t.o ?? 0.4;
  const prof = profondeur(t);
  const nl = m.cou.demi / m.ep.demi;
  const G = b(-nl * 1.12, -3);
  const D = b(nl * 1.08, -7);
  const P = b(-0.05, prof);
  const col: Point[] = t.col === "rond" || t.col === "tricot" ? [G, b(-nl * 0.8, prof * 0.7), P, b(nl * 0.8, prof * 0.5), D] : [G, melanger(G, P, 0.5), P, melanger(D, P, 0.5), D];
  p.couche("tenue");
  const has = (x: Piece) => t.pieces?.includes(x) ?? false;
  const corps: Point[] = [...col, ...d.slice(1), ...[...g].reverse()];

  p.reserve(corps);
  if (has("bras-nus")) {
    for (const [cc, oo] of m.peau.couches) p.lavis(corps, cc, oo, { jit: 0.5 });
    const gilet: Point[] = [...col, b(0.56, 6), b(0.66, 30), b(0.7, 62), b(0.74, BAS), b(-0.76, BAS), b(-0.72, 62), b(-0.68, 32), b(-0.56, 8)];
    p.reserve(gilet);
    p.lavis(gilet, t.teinte, o);
    p.lavis([b(0.3, 20), b(0.66, 30), b(0.72, 62), b(0.74, BAS), b(0.34, BAS)], t.teinte, o * 0.45);
    p.plume([b(0.5, 5), b(0.66, 30), b(0.7, 62), b(0.74, BAS)], { w: 1.4 });
    p.plume([b(-0.5, 7), b(-0.68, 32), b(-0.72, 62), b(-0.76, BAS)], { w: 1.4 });
    p.plume([b(0.8, 30), b(0.86, 46), b(0.85, 60)], { w: 0.8, o: 0.6 });
    p.plume([P, b(-0.06, 80), b(-0.07, BAS)], { w: 1.2 });
  } else {
    p.lavis(corps, t.teinte, o);
    // ombres : bras proche, flanc, sous le menton
    p.lavis([b(0.55, 30), b(0.86, 24), b(1.02, 66), b(1.05, BAS), b(0.62, BAS), b(0.6, 80)], t.teinte, o * 0.5);
    p.lavis([b(-1, 60), b(-0.8, 48), b(-0.7, 90), b(-0.72, BAS), b(-1.05, BAS)], t.teinte, o * 0.35);
    p.lavis([G, P, D, b(nl * 1.7, 12), b(0, prof + 16), b(-nl * 1.6, 12)], GRIS, 0.16);
    if (t.col === "lacet" || t.col === "v" || t.col === "rond" || t.col === "tricot") {
      p.plume([b(0.7, 52), b(0.66, 78), b(0.67, BAS)], { w: 1.2 });
      p.plume([b(-0.74, 54), b(-0.7, 80), b(-0.73, BAS)], { w: 1.1 });
    } else {
      p.plume([b(0.74, 46), b(0.68, 78), b(0.69, BAS)], { w: 1.3 });
      p.plume([b(-0.78, 50), b(-0.73, 80), b(-0.76, BAS)], { w: 1.2 });
    }
    p.plumes([[b(0.9, 58), b(0.8, 64), b(0.74, 62)], [b(0.94, 76), b(0.84, 84), b(0.76, 82)], [b(-0.93, 66), b(-0.84, 70), b(-0.8, 66)]], { w: 0.7, o: 0.55 });
  }
  // contour des épaules
  p.plume(g, { w: 1.6 });
  p.plume(d, { w: 1.6 });

  encolure(p, c, t, { G, D, P, nl, prof });
  for (const x of t.pieces ?? []) piece(p, c, t, x, { G, D, P, nl, prof });
}

interface Enc { G: Point; D: Point; P: Point; nl: number; prof: number }

function encolure(p: Pinceau, c: Corps, t: Tenue, { G, D, P, nl, prof }: Enc): void {
  const { b } = c;
  const o = t.o ?? 0.4;
  switch (t.col) {
    case "v":
    case "lacet": {
      p.plume([G, melanger(G, P, 0.5), P], { w: 1.5 });
      p.plume([D, melanger(D, P, 0.5), P], { w: 1.5 });
      if (t.col === "lacet") {
        // col mou rabattu
        const g: Point[] = [G, b(-nl * 1.9, 5), b(-nl * 1.5, 17), melanger(G, P, 0.52)];
        const d: Point[] = [D, b(nl * 2, 1), b(nl * 1.75, 16), melanger(D, P, 0.5)];
        for (const f of [g, d]) { p.reserve(f); p.lavis(f, t.teinte, o * 0.8, { jit: 0.4 }); p.plume([f[0]!, f[1]!, f[2]!, f[3]!], { w: 1.2 }); }
        p.plume([P, b(-0.055, prof + 16)], { w: 1 });
        p.plumes([[b(-0.09, prof + 3), b(0, prof + 7)], [b(-0.02, prof + 3), b(-0.1, prof + 8)], [b(-0.09, prof + 10), b(0, prof + 13)]], { w: 0.8 });
      }
      break;
    }
    case "rond":
      p.plume([G, b(-nl * 0.8, prof * 0.7), P, b(nl * 0.8, prof * 0.5), D], { w: 1.6 });
      p.plume([[G[0] - 3, G[1] + 3], b(-nl * 0.95, prof * 0.7 + 5), [P[0], P[1] + 6], b(nl, prof * 0.5 + 5), [D[0] + 3, D[1] + 3]], { w: 1 });
      p.plumes([-0.5, -0.2, 0.12, 0.45].map((a) => [b(a * nl * 1.5, prof + 7 - Math.abs(a) * 4), b(a * nl * 2.4, prof + 28)]), { w: 0.7, o: 0.55 });
      break;
    case "tricot": {
      const f: Point[] = [[G[0] - 2, G[1] - 6], b(-nl * 0.8, prof * 0.5 - 6), [P[0], P[1] - 6], b(nl * 0.8, prof * 0.4 - 6), [D[0] + 2, D[1] - 6], [D[0] + 4, D[1] + 5], b(nl, prof * 0.5 + 6), [P[0], P[1] + 7], b(-nl, prof * 0.7 + 6), [G[0] - 4, G[1] + 5]];
      p.reserve(f); p.lavis(f, t.teinte, o * 1.2, { jit: 0.4 });
      p.plume(f.slice(0, 5), { w: 1.4 }); p.plume(f.slice(5), { w: 1.4 });
      for (let i = 0; i <= 9; i++) p.plume([le_long(f.slice(0, 5), i / 9), le_long(f.slice(5), 1 - i / 9)], { w: 0.7, o: 0.6 });
      for (let i = 0; i < 6; i++) p.plume([b(-0.62, 38 + i * 15), b(-0.05, 44 + i * 15), b(0.6, 36 + i * 15)], { w: 0.6, o: 0.4 });
      break;
    }
    case "haut": {
      const h = Math.min(11, 5 + c.m.cou.long * 0.6);
      const f: Point[] = [[G[0] + 1, G[1] - h * 0.5], [P[0] - 4, P[1] - h * 0.35], [P[0], P[1]], [P[0] + 5, P[1] - h * 0.5], [D[0] - 1, D[1] - h * 0.6], [D[0] + 4, D[1] + 5], b(nl * 0.6, prof + 5), [P[0], P[1] + 9], b(-nl * 0.8, prof + 5), [G[0] - 4, G[1] + 6]];
      p.reserve(f); p.lavis(f, t.teinte, o * 1.15, { jit: 0.4 });
      p.plume(f.slice(0, 3), { w: 1.4 }); p.plume(f.slice(2, 5), { w: 1.4 }); p.plume(f.slice(5), { w: 1.3 });
      p.plume([P, b(-0.05, 60), b(-0.06, BAS)], { w: 1.1 });
      break;
    }
    case "revers": {
      // chemise visible, puis deux revers
      const ch: Point[] = [G, b(-nl * 0.9, 12), [P[0], P[1] + 1], b(nl * 0.7, 10), D];
      p.reserve(ch); p.lavis(ch, LIN, 0.3, { jit: 0.4 });
      p.plume([G, b(-nl * 0.5, 8), b(-0.04, 13), b(nl * 0.55, 5), D], { w: 1.1 });
      p.plume([b(-0.04, 13), P], { w: 0.8 });
      const r = (s: 1 | -1, H: Point): Point[] => [H, b(s * nl * 1.9, 2), b(s * nl * 2.1, 17), b(s * nl * 1.62, 20), b(s * nl * 1.8, 27), P];
      for (const [s, H] of [[-1, G], [1, D]] as const) { const f = r(s, H); p.reserve([...f, melanger(H, P, 0.5)], { droit: true }); p.lavis([...f, melanger(H, P, 0.5)], t.teinte, o * 1.2, { jit: 0.4 }); p.droites(f, { w: 1.3 }); p.plume([H, melanger(H, P, 0.5), P], { w: 1.2 }); }
      p.plume([P, b(-0.05, 80), b(-0.06, BAS)], { w: 1.3 });
      break;
    }
    case "croise": {
      p.plume([D, melanger(D, P, 0.5), P, b(-0.32, 74), b(-0.5, BAS)], { w: 1.5 });
      p.plume([G, melanger(G, P, 0.5), P], { w: 1.4 });
      const l = (q: Point, k: number): Point => [q[0] + k * 6, q[1] + 6];
      p.plume([l(D, 1), l(melanger(D, P, 0.5), 1), [P[0] + 6, P[1] + 7], b(-0.24, 78), b(-0.42, BAS)], { w: 0.9, o: 0.75 });
      p.plume([l(G, -1), l(melanger(G, P, 0.5), -1), [P[0] - 7, P[1] + 4]], { w: 0.9, o: 0.75 });
      p.plumes([[b(0.4, 40), b(0.34, 80), b(0.36, BAS)], [b(0.12, 60), b(0.06, 100), b(0.06, BAS)]], { w: 0.7, o: 0.5 });
      break;
    }
  }
}

function piece(p: Pinceau, c: Corps, t: Tenue, x: Piece, { G, D, P, nl, prof }: Enc): void {
  const { b, m } = c;
  const t2 = t.t2 ?? t.teinte;
  const o2 = t.o2 ?? 0.45;
  const poser = (f: Point[], teinte = t2, o = o2, droit = false) => { p.reserve(f, { droit }); p.lavis(f, teinte, o, { jit: 0.6 }); };
  const haut = Math.max(32, prof + 14);
  switch (x) {
    case "tablier":
    case "tablier-poches":
    case "tablier-double":
    case "tablier-cuir": {
      const cuir = x === "tablier-cuir";
      const f: Point[] = [b(-0.44, haut), b(-0.05, haut + 3), b(0.4, haut - 1), b(0.44, 74), b(0.6, 96), b(0.62, BAS), b(-0.66, BAS), b(-0.63, 96), b(-0.48, 74)];
      // bretelles
      for (const [a, z] of [[G, b(-0.42, haut + 1)], [D, b(0.37, haut)]] as const) {
        const s = z[0] < P[0] ? -1 : 1;
        const br: Point[] = [[a[0] + s * 3, a[1] + 2], [a[0] + s * 9, a[1] + 3], [z[0] + s * 2, z[1]], [z[0] - s * 5, z[1]]];
        poser(br, t2, o2, true);
        p.droites([br[1]!, br[2]!], { w: 1.1 }); p.droites([br[0]!, br[3]!], { w: 1.1 });
      }
      poser(f, t2, o2, true);
      p.lavis([b(0.12, haut + 6), b(0.4, haut), b(0.44, 74), b(0.6, 96), b(0.62, BAS), b(0.2, BAS)], t2, o2 * 0.4);
      p.droites(f.slice(0, 5), { w: cuir ? 1.8 : 1.5 });
      p.droites([f[0]!, f[8]!, f[7]!, f[6]!], { w: cuir ? 1.8 : 1.5 });
      p.droites([f[4]!, f[5]!], { w: 1.4 });
      if (cuir) { p.plume([b(-0.4, haut + 5), b(-0.05, haut + 8), b(0.36, haut + 4)], { w: 0.7, o: 0.6 }); for (const q of [b(-0.39, haut + 5), b(0.35, haut + 4)]) { p.point(q[0], q[1], 1.6); } }
      else p.plumes([[b(-0.2, haut + 12), b(-0.24, 80)], [b(0.14, haut + 14), b(0.18, 90)], [b(-0.34, 92), b(-0.4, BAS)]], { w: 0.7, o: 0.5 });
      if (x === "tablier-double") {
        // deux cordons, deux nœuds
        for (const y of [66, 76]) { p.plume([b(-0.5, y), b(-0.05, y + 4), b(0.47, y - 1)], { w: 1.7 }); }
        for (const [a, y] of [[-0.12, 70], [0.14, 79]] as const) {
          const [nx, ny] = b(a, y);
          p.plume([[nx, ny], [nx - 9, ny - 5], [nx - 10, ny + 3], [nx, ny], [nx + 9, ny - 6], [nx + 10, ny + 2], [nx, ny]], { w: 1.2 });
          p.plumes([[[nx, ny], [nx - 5, ny + 13]], [[nx, ny], [nx + 6, ny + 12]]], { w: 1.2 });
        }
      }
      if (x === "tablier-poches")
        for (const [a0, a1] of [[-0.42, -0.08], [0, 0.36]] as const) {
          const q: Point[] = [b(a0, haut + 18), b(a1, haut + 19), b(a1, haut + 48), b((a0 + a1) / 2, haut + 53), b(a0, haut + 47)];
          p.lavis(q, t2, 0.22); p.droites(q, { w: 1.2 }, true); p.plume([b(a0, haut + 23), b(a1, haut + 24)], { w: 0.8 });
        }
      break;
    }
    case "gilet":
    case "gilets": {
      const couches = x === "gilets" ? [["#6f7f2c", 0.42, 1, 0], ["#33415e", 0.44, 1.35, 7], [t2, o2, 1.75, 15]] as const : [[t2, o2, 1.25, 0]] as const;
      for (const [teinte, oo, k, dy] of couches) {
        const bas = b(-0.05, prof + 22 + dy * 1.7);
        const gg: Point[] = [b(-nl * 1.15 * k, 0), b(-0.62, 9), b(-0.72, 36), b(-0.74, 70), b(-0.78, BAS), b(-0.08, BAS), bas, b(-nl * 1.1 * k, 16 + dy)];
        const dd: Point[] = [b(nl * 1.2 * k, -3), b(0.6, 7), b(0.7, 34), b(0.72, 70), b(0.76, BAS), b(-0.03, BAS), bas, b(nl * 1.2 * k, 14 + dy)];
        for (const f of [gg, dd]) { poser(f, teinte, oo); }
        p.lavis([b(0.4, 24), b(0.7, 34), b(0.74, 90), b(0.76, BAS), b(0.42, BAS)], teinte, oo * 0.4);
        p.plume([...gg.slice(0, 5)], { w: 1.4 }); p.plume([gg[0]!, gg[7]!, bas], { w: 1.5 });
        p.plume([...dd.slice(0, 5)], { w: 1.4 }); p.plume([dd[0]!, dd[7]!, bas], { w: 1.5 });
        p.plume([bas, b(-0.06, 100), b(-0.06, BAS)], { w: 1.3 });
        for (let i = 0; i < 4; i++) { const [q, y] = b(0.02, prof + 32 + dy * 1.7 + i * 15); p.plume(ellipse(q, y, 2, 2, 7), { w: 1, jit: 0.1 }); }
      }
      break;
    }
    case "chale": {
      const f: Point[] = [b(-nl * 1.1, -4), b(-0.6, 4), b(-0.98, 28), b(-1.06, 60), b(-0.7, 70), b(-0.3, 64), b(-0.05, 72), b(0.04, 88), b(0.12, 70), b(0.4, 62), b(0.76, 68), b(1.08, 56), b(1, 26), b(0.6, 0), b(nl * 1.1, -8), b(nl * 0.8, 10), b(-0.05, 26), b(-nl * 0.9, 10)];
      poser(f);
      p.lavis([b(0.1, 50), b(0.6, 30), b(1, 30), b(1.06, 56), b(0.76, 68), b(0.4, 62), b(0.12, 70)], t2, o2 * 0.45);
      p.plume([f[0]!, f[17]!, f[16]!, f[15]!, f[14]!], { w: 1.5 }); p.plume(f.slice(0, 8), { w: 1.5 }); p.plume(f.slice(7, 15), { w: 1.5 });
      const lis = f.slice(2, 12);
      for (let i = 0; i <= 20; i++) { const [q, y] = le_long(lis, i / 20); p.plume([[q, y], [q + p.hasard(1.4), y + 9]], { w: 0.9, o: 0.8 }); }
      for (const k of [0.3, 0.55, 0.8]) { p.plume([melanger(f[17]!, f[3]!, k), melanger(b(-0.2, 26), b(-0.5, 66), k), melanger(b(-0.05, 26), b(0, 74), k)], { w: 0.8, o: 0.6 }); p.plume([melanger(f[15]!, f[11]!, k), melanger(b(0.2, 22), b(0.5, 62), k), melanger(b(-0.05, 26), b(0.06, 74), k)], { w: 0.8, o: 0.6 }); }
      break;
    }
    case "cape": {
      const gg: Point[] = [b(-nl * 1.2, -5), b(-0.6, 3), b(-1, 24), b(-1.12, 70), b(-1.18, BAS), b(-0.62, BAS), b(-0.5, 90), b(-0.34, 50), b(-0.1, 22)];
      const dd: Point[] = [b(nl * 1.2, -9), b(0.62, 0), b(1.02, 22), b(1.14, 70), b(1.2, BAS), b(0.56, BAS), b(0.44, 90), b(0.26, 50), b(0.02, 22)];
      for (const f of [gg, dd]) poser(f);
      p.lavis([b(0.5, 30), b(1, 26), b(1.14, 70), b(1.2, BAS), b(0.66, BAS)], t2, o2 * 0.4);
      for (const f of [gg, dd]) { p.plume(f.slice(0, 5), { w: 1.6 }); p.plume([f[5]!, f[6]!, f[7]!, f[8]!, f[0]!], { w: 1.4 }); }
      p.plumes([[b(-0.4, 24), b(-0.7, 70), b(-0.8, BAS)], [b(0.42, 22), b(0.7, 70), b(0.8, BAS)], [b(0.7, 30), b(0.92, 80), b(0.98, BAS)]], { w: 0.8, o: 0.6 });
      const q = b(-0.04, 23);
      p.reserve(ellipse(...q, 5, 4.4, 8).slice(0, 8)); p.lavis(ellipse(...q, 5, 4.4, 8), GRIS, 0.4, { jit: 0.2 }); p.plume(ellipse(...q, 5, 4.4, 9), { w: 1.2 });
      break;
    }
    case "capuche": {
      // capuche rabattue : un gros bourrelet autour du cou
      const f: Point[] = [b(-nl * 1.05, -3), b(-nl * 2.1, 2), b(-nl * 2.5, 14), b(-nl * 1.5, 26), b(-0.05, 42), b(nl * 1.6, 24), b(nl * 2.8, 9), b(nl * 2.6, -8), b(nl * 1.5, -14), b(nl * 1.05, -8), b(nl * 0.8, 9), b(-0.05, 24), b(-nl * 0.85, 10)];
      poser(f, t.teinte, (t.o ?? 0.5) * 1.1);
      p.plume(f.slice(0, 10), { w: 1.6 }); p.plume([f[9]!, f[10]!, f[11]!, f[12]!, f[0]!], { w: 1.3 });
      p.plumes([[b(-nl * 1.5, 4), b(-nl * 1.5, 14), b(-0.1, 33)], [b(nl * 1.7, -6), b(nl * 2, 6), b(nl * 0.9, 20), b(0, 33)]], { w: 0.8, o: 0.6 });
      p.plume([b(-0.05, 42), b(-0.05, 90), b(-0.06, BAS)], { w: 1.3 });
      for (const y of [56, 76]) { const [q, r] = b(-0.05, y); p.plume([[q - 6, r], [q + 6, r + 1]], { w: 2.2 }); }
      break;
    }
    case "fleece": {
      const f: Point[] = [b(-nl * 1.2, -5), b(-0.6, 0), b(-1.04, 20), b(-1.12, 50), b(-0.8, 60), b(-0.4, 48), b(-0.1, 34), b(0.2, 46), b(0.6, 56), b(1.12, 48), b(1.06, 18), b(0.62, -4), b(nl * 1.2, -9), b(nl * 0.7, 8), b(-0.05, 24), b(-nl * 0.7, 12)];
      const g: Point[] = Array.from({ length: 48 }, (_, i) => { const [q, y] = le_long([...f, f[0]!], i / 48); return [q + p.hasard(1) + (i % 2 ? 2.4 : -1), y + (i % 2 ? 2.4 : -1)] as const; });
      poser(g, "#c8b58c", 0.3);
      p.plume([...g, g[0]!], { w: 1.2 });
      for (let i = 0; i < 26; i++) { const k = (i % 13) / 12; const q = melanger(le_long(f.slice(0, 7), 0.12 + k * 0.8), le_long([f[0]!, f[15]!, f[14]!], k), i < 13 ? 0.3 : 0.62); p.plume([[q[0] - 3, q[1]], [q[0], q[1] - 2.6], [q[0] + 2.4, q[1] + 0.8], [q[0] - 0.6, q[1] + 1.8]], { w: 0.8, o: 0.7 }); }
      for (let i = 0; i < 26; i++) { const k = (i % 13) / 12; const q = melanger(le_long(f.slice(6, 13).reverse(), 0.12 + k * 0.8), le_long([f[12]!, f[13]!, f[14]!], k), i < 13 ? 0.3 : 0.62); p.plume([[q[0] - 3, q[1]], [q[0], q[1] - 2.6], [q[0] + 2.4, q[1] + 0.8], [q[0] - 0.6, q[1] + 1.8]], { w: 0.8, o: 0.7 }); }
      break;
    }
    case "tabard": {
      // mailles sur les épaules, puis le tabard
      for (let j = 0; j < 9; j++) for (let i = 0; i < 9; i++) for (const s of [-1, 1]) {
        const a = s * (0.5 + i * 0.062); const y = 10 + j * 9 + (i % 2) * 4 + Math.max(0, Math.abs(a) - 0.7) * 26;
        if (Math.abs(a) < 0.95) { const [q, r] = b(a, y); p.plume([[q - 2.4, r], [q, r + 2.6], [q + 2.4, r]], { w: 0.75, o: 0.75, jit: 0.2 }); }
      }
      const f: Point[] = [b(-nl * 1.1, 2), b(-0.5, 7), b(-0.56, 40), b(-0.58, BAS), b(0.54, BAS), b(0.52, 40), b(0.48, 5), b(nl * 1.1, -2), b(0.06, 14), b(-0.14, 14)];
      poser(f, t2, o2);
      p.lavis([b(-0.05, 14), b(0.48, 5), b(0.54, BAS), b(-0.05, BAS)], t2, 0.3);
      p.plume(f.slice(0, 4), { w: 1.5 }); p.plume(f.slice(4, 8), { w: 1.5 }); p.plume([b(-0.05, 15), b(-0.05, 80), b(-0.05, BAS)], { w: 1 });
      break;
    }
    case "cuir": {
      const f: Point[] = [b(-nl * 1.3, 5), b(-0.6, 12), b(-0.64, 44), b(-0.7, BAS), b(0.68, BAS), b(0.62, 44), b(0.58, 10), b(nl * 1.3, 2), b(0.1, 15), b(-0.18, 15)];
      poser(f, t2, o2);
      p.lavis([b(0.1, 15), b(0.58, 10), b(0.64, 60), b(0.68, BAS), b(0.2, BAS)], t2, o2 * 0.4);
      p.plume([...f.slice(0, 4)], { w: 1.6 }); p.plume(f.slice(4, 8), { w: 1.6 }); p.plume([f[7]!, f[8]!, f[9]!, f[0]!], { w: 1.4 });
      for (const y of [44, 72, 100]) p.plume([b(-0.64, y), b(-0.05, y + 7), b(0.62, y - 2)], { w: 1.2 });
      // épaulières
      for (const s of [-1, 1]) for (const k of [0, 1]) { const q: Point[] = [b(s * 0.6, 8 + k * 13), b(s * 0.84, 13 + k * 13), b(s * 1.03, 30 + k * 14), b(s * 0.86, 34 + k * 14), b(s * 0.66, 28 + k * 13)]; poser(q); p.plume([...q, q[0]!], { w: 1.3 }); }
      break;
    }
    case "coutures": {
      const L: Point[] = [b(-0.36, 30), b(-0.2, 52), b(-0.3, 82)];
      p.plume(L, { w: 1.2 });
      for (let i = 0; i < 9; i++) { const [q, y] = le_long(L, i / 8); p.plume([[q - 4, y - 1.6], [q + 4, y + 1.6]], { w: 1, c: ENCRE }); }
      const M: Point[] = [b(0.2, 74), b(0.44, 90)];
      p.plume(M, { w: 1.2 });
      for (let i = 0; i < 5; i++) { const [q, y] = le_long(M, i / 4); p.plume([[q + 2, y - 3.4], [q - 2, y + 3.4]], { w: 1 }); }
      break;
    }
    case "etole": {
      for (const [s, H] of [[-1, G], [1, D]] as const) {
        const f: Point[] = [[H[0] + s * 1, H[1] + 1], [H[0] + s * 13, H[1] + 4], b(s * 0.42, 40), b(s * 0.4, BAS), b(s * 0.14, BAS), b(s * 0.16, 44), b(s * nl * 0.7, 14)];
        poser(f); p.plume(f.slice(1, 4), { w: 1.4 }); p.plume([f[0]!, f[6]!, f[5]!, f[4]!], { w: 1.4 });
        const [q, y] = b(s * 0.28, 60);
        p.plumes([[[q, y - 7], [q, y + 9]], [[q - 6, y - 1], [q + 6, y - 1]]], { w: 1.6, c: "#e9d7a6" });
        // pièce cousue avec soin
        const [u, v] = b(s * 0.28, s < 0 ? 84 : 30);
        const c1: Point[] = [[u - 7, v - 6], [u + 6, v - 7], [u + 7, v + 6], [u - 6, v + 7]];
        poser(c1, s < 0 ? OCRE : SIENNE, 0.42, true); p.droites(c1, { w: 0.9 }, true);
        for (let i = 0; i < 12; i++) { const [a, z] = le_long([...c1, c1[0]!], i / 12); p.plume([[a - 1.4, z - 1.4], [a + 1.4, z + 1.4]], { w: 0.7 }); }
      }
      break;
    }
    case "hermine": {
      const f: Point[] = [b(-nl * 1.05, -5), b(-nl * 2.1, 2), b(-nl * 2.4, 24), b(-0.24, 58), b(-0.05, 66), b(0.14, 56), b(nl * 2.3, 20), b(nl * 2.2, -3), b(nl * 1.05, -9), b(nl * 0.8, 12), b(-0.05, 34), b(-nl * 0.8, 14)];
      p.reserve(f); p.lavis(f, OCRE, 0.12, { jit: 0.5 });
      const g = Array.from({ length: 40 }, (_, i) => { const [q, y] = le_long([...f, f[0]!], i / 40); return [q + p.hasard(1.6), y + p.hasard(1.6)] as const; });
      p.plume([...g, g[0]!], { w: 1.2 });
      for (const [s, L] of [[-1, [b(-nl * 1.5, 4), b(-nl * 1.55, 22), b(-0.14, 50)]], [1, [b(nl * 1.6, 0), b(nl * 1.6, 18), b(0.06, 48)]]] as const)
        for (let i = 0; i < 6; i++) { const [q, y] = le_long(L, i / 5.4); p.plume([[q + s * (i % 2 ? 4 : -2), y - 2.4], [q + s * (i % 2 ? 4 : -2) + 0.6, y + 3.4]], { w: 2, taper: 0.2 }); }
      break;
    }
    case "velours": {
      p.plumes([-0.42, -0.24, 0.16, 0.36].map((a) => [b(a * 0.8, 20), b(a, 60), b(a * 1.06, BAS)]), { w: 2.4, o: 0.2 });
      // crevés aux épaules, et la reprise de l'ancien velours
      for (const s of [-1, 1]) for (const k of [0, 1, 2]) { const q = b(s * (0.72 + k * 0.1), 24 + k * 6); const e: Point[] = [[q[0] - 2.4, q[1] - 8], [q[0] + 2, q[1]], [q[0] - 1, q[1] + 10], [q[0] - 4.4, q[1]]]; p.reserve(e); p.lavis(e, OCRE, 0.3, { jit: 0.2 }); p.plume([...e, e[0]!], { w: 1 }); }
      const L: Point[] = [b(-0.7, 52), b(-0.1, 60), b(0.66, 50)];
      p.lavis([...L, b(0.68, BAS), b(-0.72, BAS)], "#4a2a3a", 0.26);
      p.plume(L, { w: 1.2 });
      for (let i = 0; i < 15; i++) { const [q, y] = le_long(L, i / 14); p.plume([[q, y - 2.6], [q + 0.6, y + 2.6]], { w: 0.8 }); }
      for (const y of [18, 32, 46, 74, 90]) { const q = b(-0.05, y); p.reserve(ellipse(...q, 2.7, 2.7, 8).slice(0, 8)); p.lavis(ellipse(...q, 2.7, 2.7, 8), OCRE, 0.6, { jit: 0.1, dx: 0, dy: 0 }); p.plume(ellipse(...q, 2.7, 2.7, 8), { w: 1, jit: 0.1 }); }
      break;
    }
    case "manches-roulees":
      for (const s of [-1, 1]) {
        const f: Point[] = [b(s * 1.03, 74), b(s * 0.72, 70), b(s * 0.72, 84), b(s * 1.05, 90)];
        const bras: Point[] = [b(s * 1.03, 88), b(s * 0.72, 84), b(s * 0.74, BAS), b(s * 1.04, BAS)];
        p.reserve(bras); for (const [cc, oo] of m.peau.couches) p.lavis(bras, cc, oo, { jit: 0.4 });
        p.plume([b(s * 1.02, 88), b(s * 1.03, BAS)], { w: 1.4 });
        poser(f, t.teinte, (t.o ?? 0.3) * 1.3); p.plume([...f, f[0]!], { w: 1.2 }); p.plume([melanger(f[0]!, f[3]!, 0.5), melanger(f[1]!, f[2]!, 0.5)], { w: 0.8 });
      }
      break;
    case "boutons":
      for (let i = 0; i < 6; i++) { const y = (t.col === "haut" ? 18 : prof + 14) + i * 16; const q = b(t.col === "haut" ? -0.04 : 0.04, y); p.reserve(ellipse(...q, 2.3, 2.3, 8).slice(0, 8)); p.plume(ellipse(...q, 2.3, 2.3, 8), { w: 1.1, jit: 0.1 }); }
      break;
    case "col-blanc": {
      const h = 4;
      for (const f of [[[G[0], G[1] - h], b(-0.06, prof - 4), b(-0.16, 26), b(-nl * 1.7, 10)], [[D[0], D[1] - h], b(-0.03, prof - 4), b(0.12, 25), b(nl * 1.8, 5)]] as Point[][]) { p.reserve(f, { droit: true, c: "#faf9f3" }); p.droites(f, { w: 1.3 }, true); }
      break;
    }
    case "pieces":
      for (const [a, y, r, teinte] of [[-0.5, 58, 9, OCRE], [0.42, 72, 10, INDIGO], [0.8, 36, 8, VESSIE], [-0.34, 92, 8, SIENNE], [-0.84, 40, 7, INDIGO]] as const) {
        const [q, z] = b(a, y);
        const f: Point[] = [[q - r, z - r * 0.8], [q + r * 0.9, z - r], [q + r, z + r * 0.8], [q - r * 0.8, z + r]];
        poser(f, teinte, 0.5, true); p.droites(f, { w: 1 }, true);
        for (let i = 0; i < 12; i++) { const [u, v] = le_long([...f, f[0]!], i / 12); p.plume([[u - 1.6, v - 1.2], [u + 1.6, v + 1.2]], { w: 0.7 }); }
      }
      break;
    case "vin":
      for (const [a, y, r] of [[-0.42, 52, 8], [-0.3, 66, 4], [0.36, 74, 10], [0.3, 60, 3]] as const) { const q = b(a, y); p.lavis(ellipse(...q, r, r * 0.86, 9), "#5e2038", 0.42, { jit: 1.2 }); }
      break;
    case "farine":
      for (const [a, y] of [[-0.86, 50], [0.86, 48], [-0.3, 70], [0.24, 60], [0, 90]] as const) { p.reserve(ellipse(...b(a, y), 15, 11, 9).slice(0, 9), { c: "#fcfbf6", o: 0.6 }); p.semis(...b(a, y), 20, 15, 34, 0.8, "#ffffff", 0.95); }
      p.semis(...b(0, 60), 60, 40, 40, 0.6, GRIS, 0.35);
      break;
    case "paille":
      for (let i = 0; i < 26; i++) { const q = b(p.hasard(0.85), 40 + p.hasard(26) + (i % 3) * 18); const a = p.hasard(2.4); p.plume([q, [q[0] + Math.cos(a) * 11, q[1] + Math.sin(a) * 7]], { w: 1.4, c: i % 3 ? "#a77a22" : "#7a5a22" }); }
      break;
    case "sciure":
      p.semis(...b(-0.6, 20), 26, 12, 34, 0.9, "#b98a3a", 0.95); p.semis(...b(0.6, 20), 28, 14, 44, 0.9, "#b98a3a", 0.95); p.semis(...b(0, 64), 60, 34, 50, 0.8, "#8a6326", 0.8);
      break;
    case "feu":
      for (let i = 0; i < 24; i++) { const q = b(-0.05 + p.hasard(0.38), 66 + p.hasard(30)); p.point(q[0], q[1], 1.1 + (i % 3) * 0.45, "#1f1712", 0.9); if (i % 4 === 0) p.plume(ellipse(q[0], q[1], 2.8, 2.6, 7), { w: 0.6, o: 0.6 }); }
      break;
    case "colle":
      for (const [a, y, l] of [[-0.3, 50, 22], [0.1, 56, 30], [0.28, 48, 16]] as const) { const q = b(a, y); const f: Point[] = [[q[0] - 4, q[1]], [q[0] + 4, q[1]], [q[0] + 3, q[1] + l], [q[0], q[1] + l + 4], [q[0] - 3, q[1] + l]]; p.lavis(f, "#8a6326", 0.36, { jit: 0.4 }); p.plume([f[1]!, f[2]!, f[3]!, f[4]!, f[0]!], { w: 0.8, o: 0.7 }); }
      p.droites([b(-0.42, 84), b(-0.1, 80), b(0.2, 86), b(0.5, 82)], { w: 0.8, o: 0.6 });
      break;
    case "tan":
      for (const [a, y, r] of [[-0.2, 60, 14], [0.24, 76, 12]] as const) p.lavis(ellipse(...b(a, y), r, r * 0.8, 9), "#3a2114", 0.36, { jit: 1.5 });
      p.droites([b(-0.42, 80), b(-0.14, 76), b(0.12, 82), b(0.48, 78)], { w: 0.9, o: 0.6 });
      break;
    case "terre":
      for (const [a, y, r] of [[-0.3, 60, 15], [0.3, 72, 17], [0.84, 60, 9]] as const) { const q = b(a, y); p.lavis(ellipse(...q, r, r * 0.7, 9), "#6b6252", 0.36, { jit: 1.6 }); p.droites([[q[0] - r * 0.5, q[1]], [q[0], q[1] - 3], [q[0] + r * 0.4, q[1] + 3]], { w: 0.7, o: 0.6 }); p.droites([[q[0], q[1] - 3], [q[0] + 2, q[1] - r * 0.5]], { w: 0.7, o: 0.6 }); }
      break;
    case "cire":
      for (const [a, y] of [[-0.26, 58], [0.14, 72], [0.3, 54]] as const) { const q = b(a, y); p.plume([[q[0] - 4, q[1]], [q[0] + 4, q[1] - 5]], { w: 2.4, c: "#d8d5cc", o: 0.6 }); }
      break;
    case "suie":
      for (const [a, y, r] of [[-0.6, 34, 13], [0.5, 60, 15], [-0.3, 84, 12]] as const) p.lavis(ellipse(...b(a, y), r, r * 0.8, 9), "#1d1a19", 0.3, { jit: 2 });
      p.semis(...b(0, 56), 66, 36, 40, 0.8, "#1d1a19", 0.55);
      break;
    case "carreaux":
      for (let i = 0; i < 6; i++) p.plume([b(-0.94, 24 + i * 18), b(-0.05, 34 + i * 18), b(0.95, 22 + i * 18)], { w: 1.6, o: 0.32, jit: 0.6 });
      for (const a of [-0.8, -0.55, -0.3, 0.2, 0.45, 0.7]) p.plume([b(a * 0.86, 22 + Math.abs(a) * 8), b(a, 70), b(a * 1.02, BAS)], { w: 1.6, o: 0.32, jit: 0.6 });
      break;
    case "verdi":
      for (const f of [[b(-0.3, 4), b(-0.76, 12), b(-0.98, 34), b(-0.74, 40), b(-0.4, 24)], [b(0.32, 2), b(0.78, 11), b(1, 34), b(0.72, 40), b(0.4, 22)]]) { p.reserve(f, { o: 0.3 }); p.lavis(f, "#5f8a2e", 0.62, { jit: 1.5 }); }
      break;
    case "lichen":
      for (const [a, y, r] of [[-0.66, 26, 8], [-0.4, 46, 6], [0.5, 30, 9], [0.78, 40, 7], [0.36, 70, 8], [-0.56, 76, 7], [-0.12, 88, 6]] as const) {
        const [q, z] = b(a, y);
        const f = Array.from({ length: 11 }, (_, i) => { const u = (i / 11) * Math.PI * 2; const k = i % 2 ? 1 : 0.62; return [q + Math.cos(u) * r * k, z + Math.sin(u) * r * k * 0.85] as const; });
        poser(f, "#a9b48c", 0.5); p.plume([...f, f[0]!], { w: 0.9 }); p.semis(q, z, r * 0.5, r * 0.4, 6, 0.6);
      }
      break;
    case "boue":
      for (const [a, y, r] of [[-0.9, 86, 10], [0.9, 90, 12], [-0.3, 92, 13], [0.3, 96, 14], [0.1, 78, 4]] as const) p.lavis(ellipse(...b(a, y), r, r * 0.8, 9), "#5c4a30", 0.46, { jit: 2.2 });
      p.semis(...b(0, 74), 70, 22, 26, 1.1, "#4a3a24", 0.75);
      break;
    case "poches":
      for (const [a, y, w, h] of [[-0.52, 50, 15, 17], [0.4, 46, 16, 18], [-0.46, 84, 17, 16], [0.42, 82, 17, 18], [0.84, 46, 10, 13], [-0.88, 52, 9, 13]] as const) {
        const [q, z] = b(a, y);
        const f: Point[] = [[q - w / 2, z - h / 2], [q + w / 2, z - h / 2], [q + w / 2 - 1, z + h / 2], [q, z + h / 2 + 2], [q - w / 2 + 1, z + h / 2]];
        poser(f, a > 0.6 || y > 70 ? "#8a7a44" : t.teinte, 0.36, true); p.droites(f, { w: 1.1 }, true); p.plume([[q - w / 2, z - h / 2 + 5], [q, z - h / 2 + 7], [q + w / 2, z - h / 2 + 5]], { w: 0.9 }); p.point(q, z - h / 2 + 6, 1);
      }
      break;
    case "sel":
      for (const y of [30, 58, 86]) { p.plume([b(-0.86, y + 10), b(-0.4, y), b(0, y + 5), b(0.5, y - 3), b(0.9, y + 8)], { w: 2.4, c: "#eceae0", o: 0.55 }); }
      break;
    case "bras-nus":
      break;
  }
}

/** Croquis de ce qui se porte sous le cadre. Boîte de 56 sur 70. */
export { GRIS, PAPIER };
