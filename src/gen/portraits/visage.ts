// Le visage de trois quarts : peau, oreille, yeux, sourcils, nez, bouche, rides.
import type { Mine } from "../../core/pnj";
import type { Corps, Couleur, Morpho } from "./morphologie";
import { ellipse, ENCRE, GRIS, le_long, PAPIER, type Pinceau, type Point, SIENNE } from "./pinceau";

export interface Expression {
  /** Sourcils : hauteur du bout intérieur et du bout extérieur, en px vers le haut. */
  sInt: number;
  sExt: number;
  /** Ouverture des paupières, et remontée de la paupière du bas. */
  haut: number;
  bas: number;
  /** Regard, de -1 à 1. */
  rx: number;
  ry: number;
  /** Coins de la bouche vers le haut : côté lointain, côté proche. */
  coinL: number;
  coinP: number;
  bouche: "fermee" | "entrouverte" | "rire" | "serree";
  plis?: boolean;
}

export const EXPRESSIONS: Record<Mine, Expression> = {
  ouverte: { sInt: 1.6, sExt: 0.6, haut: 1, bas: 0.25, rx: -0.15, ry: 0, coinL: 3, coinP: 4.2, bouche: "fermee", plis: true },
  rieuse: { sInt: 2.4, sExt: 1.2, haut: 0.66, bas: 0.6, rx: -0.1, ry: 0, coinL: 4.4, coinP: 5.6, bouche: "rire", plis: true },
  calme: { sInt: 0, sExt: 0, haut: 0.88, bas: 0, rx: -0.35, ry: 0.05, coinL: 0.2, coinP: 0.6, bouche: "fermee" },
  douce: { sInt: 1.8, sExt: -0.6, haut: 0.84, bas: 0.12, rx: -0.05, ry: 0.05, coinL: 1.4, coinP: 2, bouche: "fermee" },
  songeuse: { sInt: 1.4, sExt: 0, haut: 0.86, bas: 0, rx: -0.6, ry: -0.5, coinL: -0.4, coinP: -0.4, bouche: "fermee" },
  fermee: { sInt: -1.6, sExt: -0.2, haut: 0.62, bas: 0.16, rx: 0.5, ry: 0, coinL: -1.6, coinP: -2, bouche: "serree" },
  dure: { sInt: -4, sExt: 1, haut: 0.66, bas: 0.24, rx: 0.05, ry: 0, coinL: -2.6, coinP: -3, bouche: "serree", plis: true },
  narquoise: { sInt: -1.4, sExt: 2.6, haut: 0.68, bas: 0.3, rx: 0.1, ry: 0, coinL: -0.8, coinP: 4.6, bouche: "fermee" },
  inquiete: { sInt: 4.4, sExt: -1.6, haut: 1.12, bas: -0.05, rx: 0.65, ry: 0.05, coinL: -1.8, coinP: -1.4, bouche: "entrouverte" },
  lasse: { sInt: 2.4, sExt: -1.8, haut: 0.6, bas: 0, rx: -0.4, ry: 0.35, coinL: -1.6, coinP: -1.8, bouche: "fermee" },
};

/** Ce que les marques changent sur le visage lui-même. */
export interface Effets {
  /** Regard forcé (« le regard qui revient toujours à la porte »). */
  regard?: [number, number];
  sursaut?: boolean;
  sourcilFendu?: boolean;
  nezCasse?: boolean;
  /** Oreille du côté proche. */
  encoche?: boolean;
  defenseLimee?: boolean;
  cernes?: boolean;
  farine?: boolean;
}

const HACHURE = { w: 0.6, o: 0.55 } as const;

/** Contour du visage, du haut du front au dessous de l'oreille, en passant par le menton. */
export function contour(c: Corps): Point[] {
  const { m, t } = c;
  const { machoire: M, menton: K, mentonLong: L, pommette: P, joue: J, arcade: A } = m;
  const vo = m.vOeil;
  return [
    t(-0.34, 0.035), t(-0.7 * m.front, 0.14), t(-0.86 * m.front, 0.27), t(-0.85 - A, vo - 0.1), t(-0.79 - A * 0.2, vo - 0.015),
    t(-0.84 - P, vo + 0.085), t(-0.79 - J * 0.7 - P * 0.3, vo + 0.2), t(-0.68 * M ** 0.6 - J * 0.45, 0.84), t(-0.53 * Math.sqrt(M), 0.925 + L * 0.4),
    t(-0.2 - 0.18 * K, 0.985 + L), t(-0.18, 1.006 + L), t(-0.18 + 0.25 * K, 0.99 + L), t(0.36 * M, 0.925 + L * 0.4), t(0.67 * M + J * 0.5, 0.79), t(0.78 + J * 0.45 + (M - 1) * 0.25, 0.64),
  ];
}

const crane = (c: Corps): Point[] => [c.t(0.82, 0.46), c.t(0.84, 0.3), c.t(0.7, 0.12), c.t(0.3, 0.02)];

export function posPeau(p: Pinceau, pts: readonly Point[], couches: readonly Couleur[], jit = 0.6): void {
  for (const [c, o] of couches) p.lavis(pts, c, o, { jit });
}

export function cou(p: Pinceau, c: Corps, basse: number): void {
  const { m, t } = c;
  const { x, y, demi } = m.cou;
  const pts: Point[] = [t(-0.32, 0.9), [x - demi * 0.94, y - 4], [x - demi * 1.25, y + 8], [x - 4, y + basse], [x + demi * 1.35, y + 6], [x + demi, y - 8], t(0.72 * Math.min(1.1, m.machoire), 0.7)];
  p.couche("cou").reserve(pts);
  posPeau(p, pts, m.peau.couches);
  // ombre du menton
  p.lavis([t(-0.3, 0.97), t(0.1, 1.02), t(0.5, 0.9), t(0.72, 0.74), [x + demi, y - 6], [x + demi * 0.4, y + 3], [x - demi * 0.7, y + 1]], m.peau.ombre[0], m.peau.ombre[1] + 0.06, { jit: 0.6 });
  if (m.cou.long > -2) {
    p.plume([t(-0.3, 0.985), [x - demi, y - 5], [x - demi * 1.3, y + 5]], { w: 1.2 });
    p.plume([t(0.64 * Math.min(1.12, m.machoire), 0.82), [x + demi * 0.98, y - 8], [x + demi * 1.35, y + 3]], { w: 1.2 });
  }
  // clavicules et tendons
  p.plume([t(0.42, 0.98), [x + demi * 0.42, y - 1], [x + 1, y + 11]], { ...HACHURE, o: 0.5 });
  if (m.age >= 52) {
    p.plume([[x - demi * 0.35, t(0, 1.06)[1]], [x - demi * 0.25, y + 4]], { ...HACHURE });
    p.plume([[x - demi * 0.7, y - 5], [x, y - 2], [x + demi * 0.6, y - 8]], { ...HACHURE, o: 0.4 });
  }
}

/** Forme de l'oreille proche ; le premier et le dernier point touchent la joue. */
export function formeOreille(c: Corps, encoche = false): { bord: Point[]; plis: Point[][]; pointe: Point } {
  const { m, t } = c;
  const k = m.oreille.k;
  const v = m.vOeil;
  const o = (u: number, dv: number) => t(0.78 + u * k, v + dv * k);
  switch (m.oreille.type) {
    case "elfe":
      return { bord: [o(0, -0.02), o(0.16, -0.11), o(0.44, -0.24), o(0.74, -0.36), o(0.56, -0.17), o(0.34, 0.02), o(0.2, 0.13), o(0.05, 0.17), o(-0.02, 0.1)], plis: [[o(0.1, -0.03), o(0.3, -0.14), o(0.54, -0.24)], [o(0.1, 0.09), o(0.16, 0.01), o(0.1, -0.02)]], pointe: o(0.74, -0.36) };
    case "gnome":
      return { bord: [o(0, -0.05), o(0.16, -0.17), o(0.46, -0.24), o(0.78, -0.25), o(0.7, -0.08), o(0.46, 0.08), o(0.24, 0.17), o(0.06, 0.18), o(-0.02, 0.1)], plis: [[o(0.1, -0.05), o(0.3, -0.13), o(0.6, -0.16)], [o(0.1, 0.1), o(0.2, 0.02), o(0.12, -0.03)], [o(0.3, 0.06), o(0.44, -0.02)]], pointe: o(0.78, -0.25) };
    case "orc":
      return { bord: [o(0, -0.03), o(0.14, -0.12), o(0.34, -0.17), o(0.52, -0.2), o(0.44, -0.05), o(0.3, 0.08), o(0.16, 0.15), o(0.03, 0.15), o(-0.02, 0.08)], plis: [[o(0.08, -0.02), o(0.24, -0.1), o(0.4, -0.13)], [o(0.08, 0.08), o(0.15, 0.01), o(0.09, -0.02)]], pointe: o(0.52, -0.2) };
    case "halfelin":
      return { bord: [o(0, -0.01), o(0.1, -0.08), o(0.25, -0.13), o(0.34, -0.14), o(0.32, -0.02), o(0.24, 0.1), o(0.12, 0.16), o(0.02, 0.15), o(-0.03, 0.08)], plis: [[o(0.07, 0), o(0.18, -0.06), o(0.24, 0)], [o(0.07, 0.09), o(0.14, 0.03)]], pointe: o(0.34, -0.14) };
    default: {
      const g = m.oreille.type === "naine" ? 1.15 : 1;
      const p = (u: number, dv: number) => o(u * g, dv * g);
      const bord = encoche
        ? [p(0, 0), p(0.09, -0.065), p(0.2, -0.06), p(0.27, 0), p(0.13, 0.03), p(0.25, 0.065), p(0.2, 0.13), p(0.1, 0.175), p(0.01, 0.16), p(-0.03, 0.09)]
        : [p(0, 0), p(0.09, -0.065), p(0.2, -0.06), p(0.27, 0.01), p(0.25, 0.09), p(0.17, 0.155), p(0.08, 0.18), p(0, 0.15), p(-0.03, 0.09)];
      return { bord, plis: [[p(0.06, 0.01), p(0.14, -0.03), p(0.2, 0.01), p(0.17, 0.08)], [p(0.05, 0.1), p(0.11, 0.06), p(0.09, 0.02)]], pointe: p(0.27, 0.02) };
    }
  }
}

/** Entaille rapportée sur les oreilles pointues : un coin manquant au bord supérieur. */
const entaille = (c: Corps): Point[] => {
  const b = formeOreille(c).bord;
  const haut = b.slice(1, 4);
  const [g, d] = [le_long(haut, 0.4), le_long(haut, 0.7)];
  const bas = b[5]!;
  const m: Point = [(g[0] + d[0]) / 2, (g[1] + d[1]) / 2];
  return [g, [m[0] + (bas[0] - m[0]) * 0.5, m[1] + (bas[1] - m[1]) * 0.5], d];
};
export const lieuEntaille = (c: Corps): Point => (["ronde", "naine"].includes(c.m.oreille.type) ? formeOreille(c, true).bord[4]! : entaille(c)[1]!);

export function tete(p: Pinceau, c: Corps): void {
  const { m, t } = c;
  const bas = contour(c);
  const forme = [...bas, ...crane(c)];
  p.couche("peau").reserve(forme);
  posPeau(p, forme, m.peau.couches);
  // ombre du côté proche, orbites, sous le nez
  const [oc, oo] = m.peau.ombre;
  p.lavis([t(0.72, 0.36), t(0.84, 0.42), t(0.8, 0.62), t(0.66 * m.machoire, 0.8), t(0.3 * m.machoire, 0.94), t(0.05, 0.985), t(0.36, 0.86), t(0.56, 0.7), t(0.6, 0.52)], oc, oo * 0.85, { jit: 0.8, dx: 0.5 });
  p.lavis([t(-0.44, m.vOeil - 0.07), t(-0.1, m.vOeil - 0.055), t(-0.16, m.vOeil + 0.05), t(-0.3, m.vNez - 0.03), t(-0.4, m.vOeil)], oc, oo * 0.55, { jit: 0.5, dx: 1 });
  // rougeurs : nez, joues
  const [rc, ro] = m.peau.rouge;
  p.lavis(ellipse(...t(0.28, m.vNez - 0.03), m.w * 0.24, m.h * 0.05), rc, ro, { jit: 1 });
  p.lavis(ellipse(...t(-0.66, m.vNez - 0.03), m.w * 0.12, m.h * 0.045), rc, ro, { jit: 0.8 });
  if (ro > 0.17) p.lavis(ellipse(...t(-0.36, m.vNez - 0.02), m.w * 0.15, m.h * 0.035), rc, ro, { jit: 0.6 });
  p.plume(bas.slice(1), { w: 1.6, taper: 0.4 });
}

/** L'oreille proche, posée après les cheveux : elle les écarte. */
export function oreille(p: Pinceau, c: Corps, fx: Effets): void {
  const { m } = c;
  const ronde = ["ronde", "naine"].includes(m.oreille.type);
  const or = formeOreille(c, fx.encoche && ronde);
  // Oreille pointue entaillée : le coin manque vraiment, on voit ce qui est derrière.
  const e = !ronde && fx.encoche ? entaille(c) : [];
  const [avant, apres] = e.length ? [[...or.bord.slice(0, 2), e[0]!], [e[2]!, ...or.bord.slice(3)]] : [or.bord, []];
  const plein = [...avant, ...e.slice(1, 2), ...apres];
  p.couche("oreille").reserve(plein, { droit: e.length > 0 });
  posPeau(p, plein, m.peau.couches);
  p.lavis([or.bord[0]!, ...or.plis[0]!, or.bord.at(-2)!], m.peau.ombre[0], m.peau.ombre[1] * 0.7, { jit: 0.3 });
  p.plume(avant, { w: 1.35 });
  if (e.length) {
    p.droites(e, { w: 1.5 });
    p.plume(apres, { w: 1.35 });
  }
  p.plumes(or.plis, { w: 0.75, o: 0.75 });
}

export interface PlanOeil {
  /** Coin gauche, coin droit. */
  g: Point;
  d: Point;
  haut: (s: number) => number;
  bas: (s: number) => number;
  centre: Point;
  larg: number;
}

export function plansYeux(c: Corps, x: Expression): { loin: PlanOeil; pres: PlanOeil } {
  const { m, t } = c;
  const faire = (u: number, demi: number, incG: number, incD: number, k: number): PlanOeil => {
    const [cx, cy] = t(u, m.vOeil);
    const a = demi * m.w * m.oeil.larg;
    const g: Point = [cx - a, cy - incG];
    const d: Point = [cx + a, cy - incD];
    const ouv = 0.052 * m.h * m.oeil.ouvert * k;
    const ligne = (s: number) => g[1] + (d[1] - g[1]) * s;
    return {
      g, d, larg: a, centre: [cx, cy],
      haut: (s) => ligne(s) - ouv * (2 * x.haut - 0.72) * Math.sin(Math.PI * Math.min(1, Math.max(0, s))) ** 0.75,
      bas: (s) => ligne(s) + ouv * 0.62 * (1 - x.bas * 1.35) * Math.sin(Math.PI * Math.min(1, Math.max(0, s))) ** 0.85,
    };
  };
  const i = m.oeil.incline;
  return { loin: faire(-0.565 - m.ecart * 0.7, 0.145, i, -i * 0.3, 0.95), pres: faire(0.1 + m.ecart, 0.192, -i * 0.3, i, 1) };
}

const courbe = (o: PlanOeil, f: (s: number) => number, a = 0, b = 1, n = 8): Point[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const s = a + ((b - a) * i) / n;
    return [o.g[0] + (o.d[0] - o.g[0]) * s, f(s)] as const;
  });

function oeil(p: Pinceau, c: Corps, o: PlanOeil, x: Expression, regard: [number, number], loin: boolean): void {
  const { m } = c;
  const haut = courbe(o, o.haut);
  const bas = courbe(o, o.bas);
  p.reserve([...haut, ...bas.slice(1, -1).reverse()], { droit: true, c: "#f8f6ee", o: 0.92 });
  // Iris : un disque rogné par les paupières.
  const r = 0.046 * m.h * Math.min(1.12, m.oeil.ouvert + 0.12) * (loin ? 0.94 : 1);
  const cx = o.centre[0] + regard[0] * (o.larg - r * 0.72);
  const cy = o.centre[1] - 0.012 * m.h * x.haut + regard[1] * 2.2;
  const rogner = (rr: number, ex = 0): Point[] =>
    ellipse(cx + ex, cy, rr * (loin ? 0.88 : 1), rr, 20).slice(0, 20).map(([px, py]) => {
      const qx = Math.min(o.d[0] - 0.4, Math.max(o.g[0] + 0.4, px));
      const s = (qx - o.g[0]) / (o.d[0] - o.g[0]);
      return [qx, Math.min(o.bas(s) - 0.1, Math.max(o.haut(s) + 0.1, py))] as const;
    });
  p.plein(rogner(r), { c: m.oeil.couleur, o: 0.85, droit: true });
  p.plein(rogner(r * 0.56), { c: "#1f1712", droit: true });
  const eclat: Point = [cx - r * 0.35, cy - r * 0.35];
  const s = (eclat[0] - o.g[0]) / (o.d[0] - o.g[0]);
  if (s > 0 && s < 1 && o.haut(s) < eclat[1] - 0.6 && o.bas(s) > eclat[1] + 0.6) p.point(eclat[0], eclat[1], 0.75, "#ffffff", 0.95);
  // Paupières
  const debord: Point = loin ? [o.g[0] - 0.8, o.g[1] + 0.3] : [o.d[0] + 1.4, o.d[1] + 0.2];
  p.plume(loin ? [debord, ...haut.slice(1)] : [...haut.slice(0, -1), debord], { w: m.femme ? 2.1 : 1.8, jit: 0.12, taper: 0.4 });
  p.plume(courbe(o, o.bas, 0.12, 0.92, 5), { w: 0.75, jit: 0.12, o: 0.8 });
  // Pli de la paupière : il s'affaisse avec l'âge.
  const pli = (s2: number) => o.haut(s2) - (m.age > 55 || m.lourde ? 1.5 : 2.8) * (0.55 + 0.45 * Math.sin(Math.PI * s2));
  p.plume(courbe(o, pli, loin ? 0.1 : 0.12, loin ? 0.85 : 1.02, 5), { w: 0.7, jit: 0.15, o: 0.7 });
  if (m.femme && m.age < 60) {
    const [bx, by] = debord;
    const k = loin ? -1 : 1;
    p.plume([[bx - 1.5 * k, by - 0.5], [bx + 1.8 * k, by - 2]], { w: 1, jit: 0.1 });
  }
}

/** Bout intérieur, milieu et bout extérieur d'un sourcil. */
export function sourcil(c: Corps, x: Expression, loin: boolean): Point[] {
  const { m, t } = c;
  const v = m.vOeil - 0.088 + m.arcade * 0.16;
  const e = loin ? -m.ecart * 0.7 : m.ecart;
  const s = m.sourcil.arque;
  const chute = m.age > 60 ? 1 : 0;
  const pts: Point[] = loin
    ? [t(-0.39 + e, v, 0, -x.sInt), t(-0.55 + e, v - 0.012, 0, -s - (x.sInt + x.sExt) / 2 - 0.4), t(-0.76 + e * 0.5, v + 0.012, 0, -x.sExt - s * 0.4 + chute)]
    : [t(-0.13 + e, v, 0, -x.sInt), t(0.1 + e, v - 0.018, 0, -s - (x.sInt + x.sExt) / 2 - 0.6), t(0.26 + e, v - 0.014, 0, -s * 0.9 - x.sExt), t(0.42 + e, v + 0.02, 0, -x.sExt - s * 0.2 + chute)];
  return pts;
}

function dessinerNez(p: Pinceau, c: Corps, casse: boolean): Point {
  const { m, t } = c;
  const { type, long, large } = m.nez;
  const vN = m.vNez;
  const vO = m.vOeil;
  const av = 0.2 * long; // avancée du bout vers la joue lointaine
  const d = { droit: [0, 0, 0], busque: [0.075, 0.03, 0.012], retrousse: [-0.045, 0.005, -0.028], epate: [-0.02, -0.02, 0], pointu: [0.005, 0.06, 0.004], rond: [-0.03, 0.02, 0.004], bosse: [0.065, 0, 0.004] }[type];
  const racine = t(-0.31, vO - 0.045);
  const dos = t(-0.355 - d[0]! - av * 0.35, vO + (vN - vO) * 0.42);
  const bout = t(-0.25 - av - d[1]!, vN - 0.042 + d[2]!);
  const sous = t(-0.25 - av * 0.72 - d[1]! * 0.5, vN - 0.006 + d[2]! * 0.7);
  const cloison = t(-0.2, vN + 0.006);
  const aile = 0.17 * large;
  const arete: Point[] = casse ? [racine, t(-0.4 - av * 0.4, vO + 0.05), t(-0.31, vO + 0.1), bout, sous] : [racine, t(-0.33, vO + 0.025), dos, bout, sous];
  // ombre du côté proche du nez
  p.lavis([t(-0.26, vO + 0.03), t(-0.25, vN - 0.05), t(-0.2 + aile, vN - 0.03), t(-0.16 + aile * 0.6, vN + 0.004), cloison, sous, t(-0.33, vN - 0.05)], m.peau.ombre[0], m.peau.ombre[1] * 0.8, { jit: 0.3, dx: 0.5, dy: 0.5 });
  p.plume(arete, { w: 1.4, taper: 0.25, jit: 0.2 });
  p.plume([sous, t(-0.27, vN + 0.01), cloison, t(-0.13, vN + 0.004)], { w: 1.2, jit: 0.15 });
  const rond = type === "rond" || type === "epate" ? 1.12 : 1;
  p.plume([t(-0.2 + aile * 0.75, vN - 0.052 * rond), t(-0.2 + aile * rond, vN - 0.022), t(-0.2 + aile * 0.9, vN + 0.004), t(-0.12, vN + 0.002)], { w: 1.2, jit: 0.15 });
  p.plein([t(-0.24, vN + 0.002), t(-0.17, vN - 0.012), t(-0.1, vN - 0.002), t(-0.16, vN + 0.005)], { o: 0.75 });
  if (type === "epate" || m.peuple === "orc") p.plume([t(-0.25 - av - 0.1 * large, vN - 0.028), t(-0.27 - av - 0.13 * large, vN - 0.006), t(-0.3 - av * 0.5, vN + 0.004)], { w: 1.1, jit: 0.15 });
  if (casse) {
    p.plume([t(-0.4 - av * 0.2, vO + 0.075), t(-0.25, vO + 0.062)], { w: 0.8, jit: 0.1 });
    p.plume([t(-0.35, vO + 0.105), t(-0.24, vO + 0.1)], { w: 0.7, jit: 0.1 });
  }
  return bout;
}

/** Bouche : rend ses deux coins et son milieu. */
export function planBouche(c: Corps, x: Expression): { g: Point; m: Point; d: Point } {
  const { m, t } = c;
  const l = m.bouche.large * (x.bouche === "serree" ? 0.92 : x.bouche === "rire" ? 1.12 : 1);
  return { g: t(-0.25 - 0.23 * l, m.vBouche, 0, -x.coinL), m: t(-0.25, m.vBouche), d: t(-0.25 + 0.36 * l, m.vBouche, 0, -x.coinP) };
}

function bouche(p: Pinceau, c: Corps, x: Expression, fx: Effets): void {
  const { m, t } = c;
  const b = planBouche(c, x);
  const lv = m.bouche.levres * (x.bouche === "serree" ? 0.6 : 1);
  const v = m.vBouche;
  const pt = (s: number, dy: number): Point => {
    const [a, z] = s < 0 ? [b.m, b.g] : [b.m, b.d];
    const k = Math.abs(s);
    return [a[0] + (z[0] - a[0]) * k, a[1] + (z[1] - a[1]) * k ** 1.7 + dy];
  };
  const haut = 0.03 * m.h * lv;
  const bas = 0.04 * m.h * lv;
  const ouvert = x.bouche === "rire" ? 0.062 * m.h : x.bouche === "entrouverte" ? 0.022 * m.h : 0;
  const levres: Point[] = [b.g, pt(-0.5, -haut * 0.8), pt(-0.12, -haut), pt(0.05, -haut * 0.72), pt(0.22, -haut), pt(0.6, -haut * 0.7), b.d, pt(0.5, ouvert + bas * 0.8), pt(0, ouvert + bas), pt(-0.5, ouvert + bas * 0.8)];
  p.lavis(levres, m.peau.couches[0]![0] === "#5f3018" ? "#5e241c" : "#9a4030", m.femme ? 0.3 : 0.2, { jit: 0.2, dx: 0.4, dy: 0.3 });
  if (ouvert) {
    const dedans: Point[] = [b.g, pt(-0.5, 0.4), pt(0, 0.6), pt(0.5, 0.4), b.d, pt(0.55, ouvert * 0.72), pt(0, ouvert), pt(-0.55, ouvert * 0.72)];
    p.plein(dedans, { c: "#4a2320", o: 0.85 });
    if (x.bouche === "rire") p.plein([pt(-0.75, 0.6), pt(-0.3, 0.8), pt(0.3, 0.8), pt(0.75, 0.6), pt(0.55, ouvert * 0.42), pt(0, ouvert * 0.5), pt(-0.55, ouvert * 0.42)], { c: "#f6f2e6" });
    p.plume([b.g, pt(-0.5, ouvert * 0.76), pt(0, ouvert + 0.2), pt(0.5, ouvert * 0.76), b.d], { w: 1, jit: 0.15 });
  }
  p.plume([b.g, pt(-0.55, 0.5), pt(-0.14, 0.1), pt(0.04, 1), pt(0.24, 0.1), pt(0.6, 0.5), b.d], { w: x.bouche === "serree" ? 1.7 : 1.5, jit: 0.2, taper: 0.3 });
  p.plume([pt(-0.34, ouvert + bas), pt(0.05, ouvert + bas * 1.14), pt(0.42, ouvert + bas * 0.95)], { w: 0.8, jit: 0.2, o: 0.7 });
  if (lv > 0.85) p.plume([pt(-0.6, -haut * 0.6), pt(-0.14, -haut), pt(0.04, -haut * 0.7), pt(0.22, -haut), pt(0.62, -haut * 0.6)], { w: 0.6, jit: 0.15, o: 0.5 });
  // coins marqués
  p.plume([t(0, 0, b.d[0] - m.cx + 0.5, b.d[1] - m.top - 1.4), t(0, 0, b.d[0] - m.cx + 1.6, b.d[1] - m.top + 1)], { w: 0.9, jit: 0.1 });
  // creux du menton
  p.plume([t(-0.36, v + 0.092 + ouvert / m.h), t(-0.2, v + 0.1 + ouvert / m.h), t(-0.04, v + 0.09 + ouvert / m.h)], { w: 0.7, o: 0.5, jit: 0.2 });
  if (m.crocs) {
    // Défenses : elles partent de la lèvre du bas et recouvrent celle du haut.
    const croc = (s: number, l: number, larg: number, lime: boolean) => {
      const [x0, y0] = pt(s, bas * 0.5);
      const k = s < 0 ? -1 : 1;
      const forme: Point[] = lime
        ? [[x0 - larg / 2, y0], [x0 - larg / 2 + 0.2, y0 - 4.4], [x0 + larg / 2 - 0.2, y0 - 4.8], [x0 + larg / 2, y0]]
        : [[x0 - larg / 2, y0 + 0.5], [x0 - larg * 0.42 + k * 0.6, y0 - l * 0.55], [x0 + k * 2, y0 - l], [x0 + larg * 0.5 + k * 0.6, y0 - l * 0.5], [x0 + larg / 2, y0 + 0.5]];
      p.reserve(forme, { droit: lime, c: "#f4efdf" });
      p.plume(forme, { w: 1.1, jit: 0.12 });
      if (lime) p.plume([forme[1]!, forme[2]!], { w: 1.4, jit: 0.1, taper: 0.8 });
    };
    croc(-0.82, m.femme ? 9 : 12, 4.4, false);
    croc(0.7, m.femme ? 11 : 15, 5.6, !!fx.defenseLimee);
  }
}

function rides(p: Pinceau, c: Corps, x: Expression, fx: Effets): void {
  const { m, t } = c;
  const { age } = m;
  const vo = m.vOeil;
  const r = (pts: Point[], w = 0.7, o = 0.6) => p.plume(pts, { w, o, jit: 0.25, taper: 0.2 });
  const ext = (0.1 + m.ecart + 0.2 * m.oeil.larg) + 0.05;
  if (age >= 35 || x.plis) {
    r([t(ext, vo - 0.012), t(ext + 0.11, vo - 0.035)]);
    r([t(ext, vo + 0.012), t(ext + 0.12, vo + 0.022)]);
    if (age >= 50) r([t(ext - 0.02, vo + 0.03), t(ext + 0.08, vo + 0.062)]);
  }
  const { d, g } = planBouche(c, x);
  if (age >= 29 || x.plis || m.pommette > 0.1) {
    const k = age >= 55 ? 1 : age >= 42 ? 0.9 : age >= 35 ? 0.75 : 0.55;
    r([t(-0.2 + 0.19 * m.nez.large + 0.03, m.vNez - 0.03), t(0.2, m.vNez + 0.04), [d[0] + 4.5, d[1] - 2]], k, 0.65);
    r([t(-0.6, m.vNez - 0.005), [g[0] - 4, g[1] - 3]], k * 0.85, 0.55);
  }
  if (age >= 36) r([t(-0.56, 0.31 + m.implant * 0.5), t(-0.2, 0.298 + m.implant * 0.5), t(0.26, 0.31 + m.implant * 0.5)], 0.75, 0.55);
  if (age >= 38) p.lavis([t(0.3, 0.6), t(0.56, 0.58), t(0.5, 0.72), t(0.34, 0.76)], m.peau.ombre[0], m.peau.ombre[1] * Math.min(0.55, (age - 30) / 40), { jit: 0.4, dx: 0, dy: 0 });
  if (m.fossette && !m.barbe) r([t(-0.19, 0.952), t(-0.185, 0.985)], 0.9, 0.6);
  if (age >= 48) {
    r([t(-0.52, 0.27), t(-0.18, 0.258), t(0.26, 0.27)], 0.75, 0.5);
    r([t(-0.5, 0.335), t(-0.12, 0.325), t(0.2, 0.335)], 0.7, 0.45);
  }
  if (age >= 37 || fx.cernes) {
    const y = fx.cernes ? 0.062 : 0.056;
    r([t(-0.06, vo + y - 0.012), t(0.08, vo + y), t(0.26, vo + y - 0.014)], fx.cernes ? 0.95 : 0.7, 0.6);
    r([t(-0.7, vo + y - 0.014), t(-0.57, vo + y - 0.002), t(-0.44, vo + y - 0.012)], fx.cernes ? 0.9 : 0.6, 0.55);
  }
  if (age >= 58) {
    r([t(-0.52, 0.24), t(-0.16, 0.228), t(0.24, 0.24)], 0.65, 0.4);
    r([t(0.52, 0.6), t(0.46, 0.7), t(0.36, 0.78)], 0.8, 0.5); // joue creusée
    r([t(0.44, 0.63), t(0.38, 0.71)], 0.65, 0.4);
    r([[d[0] + 2, d[1] + 5], [d[0] + 3.5, d[1] + 11]], 0.75, 0.5); // bajoue
    r([[g[0] - 1.5, g[1] + 4], [g[0] - 2.5, g[1] + 8]], 0.65, 0.45);
  }
  if (age >= 60) {
    const [oc, oo] = m.peau.ombre;
    for (const u of [-0.57, 0.1]) p.lavis(ellipse(...t(u, vo + 0.05), m.w * (u < 0 ? 0.14 : 0.19), m.h * 0.022), oc, oo * 0.55, { jit: 0.3, dx: 0, dy: 0 });
  }
  if (age >= 66) {
    p.semis(...t(0.42, 0.33), m.w * 0.16, m.h * 0.06, 5, 1.3, "#7a4a2a", 0.4);
    r([t(0.02, vo + 0.105), t(0.2, vo + 0.1), t(0.36, vo + 0.08)], 0.6, 0.4);
    r([t(-0.4, 0.995), t(-0.2, 1.045), t(0.06, 1.035)], 0.8, 0.45);
    for (const s of [-0.38, -0.27, -0.12, 0]) r([t(s, m.vBouche - 0.052), t(s + 0.01, m.vBouche - 0.03)], 0.6, 0.45);
    r([t(0.14, vo + 0.085), t(0.3, vo + 0.075)], 0.6, 0.4);
    r([t(0.6, 0.66), t(0.56, 0.76)], 0.65, 0.4);
  }
  if (x.sInt <= -3 || age >= 52) {
    r([t(-0.24, vo - 0.13), t(-0.245, vo - 0.075)], 0.9, 0.7);
    r([t(-0.31, vo - 0.12), t(-0.3, vo - 0.075)], 0.75, 0.6);
  } else if (x.sInt >= 4) r([t(-0.34, vo - 0.165), t(-0.22, vo - 0.175), t(-0.08, vo - 0.165)], 0.7, 0.55);
}

export function traits(p: Pinceau, c: Corps, x0: Expression, fx: Effets): void {
  const { m, t } = c;
  const x: Expression = fx.sursaut ? { ...x0, sInt: Math.max(x0.sInt, 4), sExt: 2, haut: 1.24, bas: -0.1, bouche: "entrouverte", coinL: -0.6, coinP: -0.4 } : x0;
  const { loin, pres } = plansYeux(c, x);
  p.couche("traits");
  if (fx.cernes) for (const [u, k] of [[-0.57, 0.15], [0.1, 0.2]] as const) p.lavis(ellipse(...t(u, m.vOeil + 0.045), m.w * k, m.h * 0.024), "#5c4a5e", 0.26, { jit: 0.4 });
  const regard = fx.regard ?? [x.rx, x.ry];
  oeil(p, c, loin, x, regard, true);
  oeil(p, c, pres, x, regard, false);
  dessinerNez(p, c, !!fx.nezCasse);
  bouche(p, c, x, fx);
  rides(p, c, x, fx);
  if (m.taches) {
    p.semis(...t(0.22, m.vNez - 0.06), m.w * 0.24, m.h * 0.045, 13, 0.75, SIENNE, 0.6);
    p.semis(...t(-0.62, m.vNez - 0.06), m.w * 0.13, m.h * 0.04, 6, 0.7, SIENNE, 0.55);
  }
  // Sourcils, à la couleur des cheveux
  p.couche("sourcils");
  const clair = m.cheveux.teinte[1] < 0.2;
  const c1 = fx.farine ? "#d9d4c4" : clair ? "#8c9096" : m.cheveux.trait;
  const w = m.sourcil.epais;
  const pr = sourcil(c, x, false);
  const lo = sourcil(c, x, true);
  p.plume(lo, { w: w * 0.95, c: c1, taper: 0.35, jit: 0.2, o: 0.9 });
  p.plume(pr, { w: w * 1.1, c: c1, taper: 0.3, jit: 0.2, o: 0.9 });
  if (w > 3 || clair) {
    // Poils plus longs des sourcils épais
    for (const [i, s] of [0.15, 0.35, 0.55, 0.75].entries()) {
      const k = Math.min(pr.length - 2, Math.floor(s * (pr.length - 1)));
      const a = pr[k]!;
      const b = pr[k + 1]!;
      const f = s * (pr.length - 1) - k;
      const q: Point = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      p.plume([[q[0], q[1] + w * 0.4], [q[0] + 2.4 + i * 0.3, q[1] - w * 0.72]], { w: 0.8, c: c1, jit: 0.2 });
    }
  }
}

export { ENCRE, GRIS, PAPIER };
export type { Morpho };
