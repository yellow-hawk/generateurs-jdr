// Marques et objets qui se voient sur le buste lui-même : visage, cou, épaules, poitrine, dos.
import { epingles, racinesClaires, tempe, tempeRase } from "./cheveux";
import type { Corps } from "./morphologie";
import { ellipse, ENCRE, FER, GRIS, INDIGO, LAQUE, le_long, lire, OCRE, type Pinceau, type Point, SIENNE } from "./pinceau";
import { type Effets, EXPRESSIONS, lieuEntaille, planBouche, sourcil } from "./visage";

const CUIR = "#7a4524";
const BOIS = "#a06a34";

export interface Contexte {
  p: Pinceau;
  c: Corps;
  /** Cheveux cachés par un foulard ou un chapeau. */
  couvert: boolean;
  /** Hauteur (px sous le cou) où pendent les objets, sous le col et la barbe. */
  poitrine: number;
  /** Rang du pendentif : deux objets au cou ne se recouvrent pas. */
  rang: number;
  /** L'épaule proche porte déjà autre chose : le torchon passe sur l'autre. */
  epaulePrise?: boolean;
}

export interface SurCorps {
  effets?: Effets;
  epauleBasse?: boolean;
  /** Oreille droite : le visage regarde alors vers la droite de la feuille. */
  cote?: "droite";
  /** Passe derrière la tête et les épaules. */
  derriere?: boolean;
  /** Se porte au cou ou sur la poitrine : la barbe se fait plus courte. */
  poitrine?: boolean;
  chapeau?: "feutre";
  dessin: (x: Contexte) => void;
  ancre: (x: Contexte) => Point;
}

/** Où pend l'objet, selon son rang. */
const pendant = (x: Contexte): Point => { const r = x.rang % 3; return x.c.b([-0.06, 0.3, -0.36][r]!, x.poitrine + [8, 24, 26][r]!); };
function cordon(x: Contexte, w = 1.2, teinte?: string): Point {
  const { p, c } = x;
  const q = pendant(x);
  const nl = c.m.cou.demi / c.m.ep.demi;
  const g = c.b(-nl * 1.3, 0);
  const d = c.b(nl * 1.35, -4);
  const o = { w, taper: 0.7, ...(teinte ? { c: teinte } : {}) };
  p.plume([g, [g[0] + (q[0] - g[0]) * 0.35, g[1] + (q[1] - g[1]) * 0.6], q], o);
  p.plume([d, [d[0] + (q[0] - d[0]) * 0.35, d[1] + (q[1] - d[1]) * 0.6], q], o);
  return q;
}
const forme = (p: Pinceau, f: readonly Point[], teinte: string, o = 0.5, droit = false, w = 1.2) => {
  p.reserve(f, { droit });
  p.lavis(f, teinte, o, { jit: 0.3, dx: 0.6, dy: 0.5 });
  if (droit) p.droites(f, { w }, true);
  else p.plume([...f, f[0]!], { w });
};
const rond = (p: Pinceau, x: number, y: number, rx: number, ry: number, teinte: string, o = 0.6, w = 1.1) => {
  const e = ellipse(x, y, rx, ry, 11);
  p.reserve(e.slice(0, 11));
  p.lavis(e.slice(0, 10), teinte, o, { jit: 0.15, dx: 0.4, dy: 0.3 });
  p.plume(e, { w, jit: 0.12, taper: 0.6 });
};
const autour = (q: Point, s: string): Point[] => lire(s).map(([x, y]) => [q[0] + x, q[1] + y] as const);

export const SUR_CORPS = {
  // ---------- marques du visage et du corps
  "sourcil-fendu": {
    effets: { sourcilFendu: true },
    ancre: ({ c }) => c.t(0.24, c.m.vOeil - 0.1),
    dessin: ({ p, c }) => {
      const s = sourcil(c, EXPRESSIONS.calme, false);
      const q = le_long(s, 0.62);
      const h = c.m.sourcil.epais;
      const f: Point[] = [[q[0] - 2, q[1] - h - 1.5], [q[0] + 1, q[1] - h - 1.5], [q[0] + 2.8, q[1] + h + 1], [q[0] - 0.4, q[1] + h + 1]];
      p.reserve(f, { droit: true });
      for (const [t, o] of c.m.peau.couches) p.lavis(f, t, o, { jit: 0.1, dx: 0, dy: 0 });
      p.plume([[q[0] - 1.4, q[1] - h - 5], [q[0] + 0.4, q[1]], [q[0] + 1.8, q[1] + h + 2.4]], { w: 1.25, c: "#8a3a28", taper: 0.15 });
    },
  },
  "encoche-oreille": {
    effets: { encoche: true },
    cote: "droite",
    ancre: ({ c }) => lieuEntaille(c),
    dessin: ({ p, c }) => { const [x, y] = lieuEntaille(c); p.plume([[x - 3, y - 1.4], [x - 5, y - 0.4], [x - 3.4, y + 1.6]], { w: 1.1, c: "#9a3a24" }); },
  },
  "epaule-basse": {
    epauleBasse: true,
    ancre: ({ c }) => c.b(0.8, 12 + c.m.ep.pente),
    dessin: ({ p, c }) => {
      // Ligne de construction au crayon : le niveau de l'autre épaule.
      const y = c.b(-0.78, 12 + c.m.ep.pente)[1] - 5;
      const [x0, x1] = [c.b(0.42, 0)[0], c.b(1.06, 0)[0]];
      for (let x = x0; x < x1; x += 9) p.plume([[x, y], [x + 5, y]], { w: 0.9, c: "#8b8a86" });
      const [q, z] = c.b(0.92, 24 + c.m.ep.pente);
      p.plume([[q + 3, y + 3], [q + 3, z - 6]], { w: 0.9, c: "#8b8a86" });
      p.plume([[q, z - 11], [q + 3, z - 6], [q + 6, z - 11]], { w: 0.9, c: "#8b8a86" });
    },
  },
  "joues-grelees": {
    ancre: ({ c }) => c.t(0.42, c.m.vNez + 0.02),
    dessin: ({ p, c }) => {
      const v = c.m.vNez;
      for (const [u, d, r] of [[0.2, -0.05, 1.7], [0.36, -0.03, 2.1], [0.28, 0.015, 1.8], [0.46, 0.02, 1.6], [0.5, -0.06, 1.5], [0.36, 0.06, 1.9], [0.12, 0.0, 1.4], [0.52, 0.08, 1.6], [-0.62, -0.03, 1.5], [-0.7, 0.01, 1.4], [-0.6, 0.05, 1.5]] as const) {
        const [x, y] = c.t(u, v + d);
        p.lavis(ellipse(x, y, r, r * 0.9, 7), "#8a2f1e", 0.42, { jit: 0.2, dx: 0.3, dy: 0.2 });
        p.plume(ellipse(x, y, r, r * 0.9, 8).slice(1, 6), { w: 0.7, jit: 0.1 });
      }
    },
  },
  "griffes-cou": {
    ancre: ({ c }) => { const { x, y, demi } = c.m.cou; return [x + demi * 0.8, y - 2]; },
    dessin: ({ p, c }) => {
      const { x, y, demi } = c.m.cou;
      const h = Math.max(9, c.m.cou.long * 0.7);
      const court = c.m.cou.long < 10;
      if (court) {
        // Cou court : le col bâille de ce côté, sinon la marque tomberait sur le tissu.
        const f: Point[] = [[x - demi * 0.35, y - h - 4], [x + demi * 1.02, y - h - 6], [x + demi * 1.12, y + 5], [x + demi * 0.72, y + 17], [x + demi * 0.05, y + 10]];
        p.reserve(f);
        for (const [t, o] of c.m.peau.couches) p.lavis(f, t, o, { jit: 0.2, dx: 0, dy: 0 });
        p.plume([f[1]!, f[2]!, f[3]!, f[4]!], { w: 0.8, o: 0.6 });
      }
      for (const i of [0, 1, 2]) {
        const l: Point[] = [[x + demi * (0.2 + i * 0.29), y - h + i * 1.4], [x + demi * (0.12 + i * 0.29), y - h * 0.4 + 3], [x + demi * (0.02 + i * 0.27), y + (court ? 10 : 2)]];
        p.plume(l, { w: 3.2, c: "#f9ebe1", taper: 0.1 });
        p.plume(l.map(([a, b]) => [a + 1.7, b] as const), { w: 1.05, c: "#7a2f1e", o: 0.9 });
      }
    },
  },
  "bleu-pommette": {
    ancre: ({ c }) => c.t(0.4, c.m.vOeil + 0.11),
    dessin: ({ p, c }) => {
      const [x, y] = c.t(0.3, c.m.vOeil + 0.115);
      p.lavis(ellipse(x, y, c.m.w * 0.24, c.m.h * 0.05, 9), "#4a3f7a", 0.5, { jit: 1.2 });
      p.lavis(ellipse(x + 1, y, c.m.w * 0.15, c.m.h * 0.032, 9), "#5c2a4a", 0.45, { jit: 0.8 });
      p.lavis(ellipse(x + 4, y + 5, c.m.w * 0.15, c.m.h * 0.026, 8), "#8a8a2a", 0.3, { jit: 1 });
    },
  },
  cernes: {
    effets: { cernes: true },
    ancre: ({ c }) => c.t(0.2, c.m.vOeil + 0.075),
    dessin: ({ p, c }) => { const { t, m } = c; p.plume([t(-0.04, m.vOeil + 0.07), t(0.1, m.vOeil + 0.084), t(0.25, m.vOeil + 0.07)], { w: 0.8, o: 0.6 }); p.plume([t(-0.68, m.vOeil + 0.066), t(-0.57, m.vOeil + 0.078), t(-0.46, m.vOeil + 0.068)], { w: 0.7, o: 0.55 }); },
  },
  sursaut: {
    effets: { sursaut: true },
    ancre: ({ c }) => c.b(0.98, 14),
    dessin: ({ p, c }) => { for (const [a, y, dx, dy] of [[0.72, 0, 5, -11], [0.9, 8, 9, -9], [1.03, 22, 11, -4], [-0.76, 2, -5, -11], [-0.94, 12, -9, -7]] as const) { const [x, z] = c.b(a, y + c.m.ep.pente - 1); p.plume([[x, z], [x + dx, z + dy]], { w: 1.4 }); } },
  },
  "dos-mur": {
    derriere: true,
    ancre: ({ c }) => { const [x, y] = c.b(0.9, 0); return [x + 4, y - 26]; },
    dessin: ({ p, c }) => {
      const [, y0] = c.b(0, 0);
      const xg = Math.max(4, c.b(-1.02, 0)[0] - 10); const xd = Math.min(204, c.b(1.02, 0)[0] + 10);
      const mur: Point[] = [[xg - 2, y0 - 100], [c.m.cx, y0 - 110], [xd + 4, y0 - 96], [xd + 8, y0 + 70], [xg - 4, y0 + 70]];
      p.lavis(mur, GRIS, 0.24, { jit: 5 });
      for (let j = 0; j < 12; j++) { const y = y0 - 94 + j * 13; p.plume([[xg + 2, y], [c.m.cx, y - 1.4], [xd + 3, y]], { w: 0.9, o: 0.6 }); for (let i = 0; i < 9; i++) { const x = xg + 6 + i * 24 + (j % 2) * 12; if (x < xd) p.plume([[x, y + 1], [x, y + 12]], { w: 0.8, o: 0.55 }); } }
    },
  },
  "cheveux-racines": {
    ancre: ({ c, couvert }) => (couvert ? c.t(0.7, 0.4) : c.t(0.5, 0.17)),
    dessin: ({ p, c, couvert }) => { if (couvert) for (const u of [0.6, 0.66, 0.72]) p.plume([c.t(u, 0.3), c.t(u + 0.05, 0.38)], { w: 2.6, c: "#d9c9a0", taper: 0.2 }); else racinesClaires(p, c); },
  },
  "tempe-rase": {
    ancre: ({ c, couvert }) => (couvert ? c.t(0.74, 0.42) : c.t(0.84, 0.28)),
    dessin: ({ p, c, couvert }) => {
      if (!couvert) return tempeRase(p, c);
      const f: Point[] = [c.t(0.56, 0.3), c.t(0.74, 0.31), c.t(0.81, 0.45), c.t(0.79, 0.6), c.t(0.69, 0.56)];
      p.reserve(f);
      for (const [t, o] of c.m.peau.couches) p.lavis(f, t, o, { jit: 0.2, dx: 0, dy: 0 });
      p.semis(...c.t(0.71, 0.42), c.m.w * 0.09, c.m.h * 0.1, 26, 0.55, c.m.cheveux.trait, 0.85);
      p.plume([c.t(0.57, 0.31), c.t(0.67, 0.45), c.t(0.7, 0.58)], { w: 0.9 });
    },
  },
  "defense-limee": {
    effets: { defenseLimee: true },
    ancre: ({ c }) => { const b = planBouche(c, EXPRESSIONS.calme); return [b.m[0] + (b.d[0] - b.m[0]) * 0.8, b.m[1] - 3]; },
    dessin: ({ p, c }) => { const b = planBouche(c, EXPRESSIONS.calme); const x = b.m[0] + (b.d[0] - b.m[0]) * 0.7; const y = b.m[1] - 5; p.plume([[x - 5, y - 4], [x + 5.4, y - 5]], { w: 0.8, o: 0.8 }); p.plume([[x - 3, y - 7], [x + 4, y - 7.6]], { w: 0.7, o: 0.6 }); },
  },
  "oreille-tendue": {
    ancre: ({ c }) => { const [x, y] = c.t(1.2 + (["elfe", "gnome", "orc"].includes(c.m.peuple) ? 0.36 : 0), c.m.vOeil + 0.03); return [x + 21, y]; },
    dessin: ({ p, c }) => { const [x, y] = c.t(1.2 + (["elfe", "gnome", "orc"].includes(c.m.peuple) ? 0.36 : 0), c.m.vOeil + 0.03); for (const r of [6, 12, 18]) p.plume([[x + r * 0.55, y - r * 0.95], [x + r, y - r * 0.4], [x + r * 1.08, y], [x + r, y + r * 0.4], [x + r * 0.55, y + r * 0.95]], { w: 1.5 }); },
  },
  // ---------- objets portés
  torchon: {
    ancre: ({ c, epaulePrise }) => c.b(epaulePrise ? -0.62 : 0.62, 26),
    dessin: ({ p, c, epaulePrise }) => p.dans({ x: 0, y: 0, ...(epaulePrise ? { miroir: c.m.cou.x * 2 } : {}) }, () => {
      const { b } = c;
      const f: Point[] = [b(0.34, -4), b(0.62, -5 + c.m.ep.pente), b(0.78, 12), b(0.8, 44), b(0.74, 74), b(0.5, 70), b(0.44, 40), b(0.36, 14)];
      forme(p, f, "#c9b98f", 0.4);
      for (const y of [54, 60, 66]) p.plume([b(0.47, y - 4), b(0.76, y)], { w: 1.4, c: LAQUE, o: 0.8 });
      p.plumes([[b(0.5, 4), b(0.56, 30), b(0.56, 52)], [b(0.64, 6), b(0.68, 34), b(0.68, 54)]], { w: 0.8, o: 0.6 });
    }),
  },
  "tire-bouchon": {
    poitrine: true, ancre: pendant,
    dessin: (x) => { const { p } = x; const q = cordon(x); forme(p, autour(q, "-9,-1 9,-1 9,4 -9,4"), BOIS, 0.65, true); const L = autour(q, "0,4 0,9 -3,11 3,13.4 -3,16 3,18.4 -3,21 2,23.4 0,27"); p.plume(L, { w: 1.6 }); },
  },
  ballot: {
    derriere: true, ancre: ({ c }) => { const [, y] = c.b(0, 0); return [Math.min(186, c.b(0.94, 0)[0]), y - 30]; },
    dessin: ({ p, c }) => {
      const x0 = Math.max(6, c.b(-0.96, 0)[0]); const x1 = Math.min(190, c.b(0.98, 0)[0]); const y = c.b(0, 0)[1];
      const h = y - 64;
      forme(p, [[x0, h], [x1, h - 4], [x1 + 2, y + 60], [x0 - 2, y + 60]], BOIS, 0.5, true, 1.7);
      for (const k of [0, 1, 2, 3]) { const z = h + 7 + k * 17; for (const [a, b] of [[x0 + 5, x0 + 27], [x1 - 28, x1 - 6]] as const) { forme(p, [[a, z], [b, z - 0.6], [b, z + 12], [a, z + 12.6]], "#8a5a2a", 0.4, true, 1); rond(p, (a + b) / 2, z + 6, 1.7, 1.7, OCRE, 0.8, 0.9); } }
      p.lavis([[x0, h - 6], [x1, h - 10], [x1, h + 3], [x0, h + 5]], CUIR, 0.5);
    },
  },
  "lame-oreille": {
    ancre: ({ c }) => c.t(1.02, 0.28),
    dessin: ({ p, c }) => { const [x, y] = c.t(0.9, c.m.vOeil - 0.07); forme(p, [[x - 9, y - 2], [x + 12, y - 15], [x + 14, y - 11.6], [x - 7, y + 1.6]], BOIS, 0.66, true); forme(p, [[x + 12, y - 15.4], [x + 24, y - 25], [x + 24.6, y - 19], [x + 14, y - 11.4]], FER, 0.4, true, 1.1); },
  },
  crible: {
    derriere: true, ancre: ({ c }) => { const [x0, y] = c.b(0.52, -4); return [Math.max(x0, c.t(1.14, 0)[0]) + 41, y - 22]; },
    dessin: ({ p, c }) => {
      const [x0, y] = c.b(0.52, -4);
      const x = Math.max(x0, c.t(1.14, 0)[0]);
      const r = 46;
      rond(p, x, y, r, r, BOIS, 0.55, 1.8);
      const e = ellipse(x, y, r - 6, r - 6, 16); p.reserve(e.slice(0, 16)); p.lavis(e, GRIS, 0.2, { jit: 0.4 }); p.plume(e, { w: 1.1 });
      for (let i = -5; i <= 5; i++) { const d = i * 7; const l = Math.sqrt((r - 6) ** 2 - d * d); p.plume([[x + d, y - l], [x + d, y + l]], { w: 0.7, o: 0.65 }); p.plume([[x - l, y + d], [x + l, y + d]], { w: 0.7, o: 0.65 }); }
    },
  },
  "couteau-corde": {
    poitrine: true, ancre: pendant,
    dessin: (x) => { const { p } = x; const q = cordon(x, 2, "#6a5638"); forme(p, autour(q, "-4,-2 4,-2 4.4,14 -4.4,14"), BOIS, 0.66, true); forme(p, autour(q, "-5.4,14 5.4,14 4.6,34 0,40 -4.4,33"), CUIR, 0.6, true); p.plume(autour(q, "0,18 0,33"), { w: 0.8, o: 0.6 }); },
  },
  hamecons: {
    chapeau: "feutre", ancre: ({ c }) => c.t(0.72, 0.13),
    dessin: ({ p, c }) => { for (const [u, v, k] of [[-0.5, 0.13, 1], [-0.1, 0.12, 1.1], [0.34, 0.12, 1], [0.72, 0.1, 1.15]] as const) { const q = c.t(u, v); const z = (s: string) => autour(q, s).map(([a, b]) => [q[0] + (a - q[0]) * k, q[1] + (b - q[1]) * k] as const); p.plume(z("0,-7 0,3 3,6.6 6.6,3.4 5.6,0"), { w: 1.5, c: "#23272c" }); p.plume(z("5.6,0 3.4,2.4"), { w: 1.1, c: "#23272c" }); p.lavis(ellipse(q[0] - 1, q[1] - 8 * k, 3, 2.4, 7), k > 1.05 ? LAQUE : INDIGO, 0.7, { jit: 0.4 }); } },
  },
  "lampe-col": {
    poitrine: true, ancre: ({ c }) => c.b(0.34, 24),
    dessin: ({ p, c }) => { const q = c.b(0.32, 18); p.plume([[q[0] - 2, q[1] - 11], [q[0] - 1, q[1] - 4]], { w: 2 }); p.lavis(ellipse(q[0] - 14, q[1] - 5, 17, 14, 9), "#e0a83a", 0.3, { jit: 2 }); forme(p, autour(q, "-13,-2 -4,-5 11,-4 12,6 -6,8"), FER, 0.62); p.plume(autour(q, "-13,-2 -17,-5 -15,-11 -11.6,-7 -13,-2"), { w: 1.1 }); p.lavis(autour(q, "-13,-2 -17,-6 -14.4,-12 -11,-7"), "#d8862a", 0.8, { jit: 0.2 }); p.plume(autour(q, "12,-2 17,0 15,5 11,5"), { w: 1.3 }); },
  },
  ecritoire: {
    poitrine: true, ancre: pendant,
    dessin: (x) => { const { p } = x; const q = cordon(x, 1.6, "#6a4524"); forme(p, autour(q, "-19,0 17,-2 19,17 -18,20"), BOIS, 0.62, true, 1.5); forme(p, autour(q, "-13,-1 6,-2 8,9 -12,11"), "#efe6cc", 0.4, true, 1); p.plumes([autour(q, "-9,3 2,2"), autour(q, "-9,6 4,5")], { w: 0.7 }); rond(p, q[0] + 12, q[1] + 8, 3.4, 3, "#1c1d2c", 0.9, 1); p.plume(autour(q, "9,8 16,-8 21,-14"), { w: 1.3 }); p.lavis(autour(q, "15,-6 22,-15 24,-12 18,-3"), GRIS, 0.24, { jit: 0.3 }); },
  },
  "collier-graines": {
    poitrine: true, ancre: ({ c }) => c.b(0.18, 26),
    dessin: ({ p, c, poitrine }) => { const nl = c.m.cou.demi / c.m.ep.demi; const L = [c.b(-nl * 1.5, 3), c.b(-0.3, poitrine * 0.55), c.b(-0.05, poitrine + 14), c.b(0.24, poitrine * 0.5), c.b(nl * 1.6, -1)]; for (let i = 0; i <= 26; i++) { const q = le_long(L, i / 26); rond(p, q[0], q[1], 2.9, 2.4, i % 3 ? "#7a4a24" : "#a83a24", 0.75, 0.9); } },
  },
  "cle-cou": {
    poitrine: true, ancre: pendant,
    dessin: (x) => { const { p } = x; const q = cordon(x); p.plume(ellipse(q[0], q[1] + 4, 4.4, 4.2, 10), { w: 1.8, jit: 0.1 }); p.plume([[q[0], q[1] + 8], [q[0] + 0.4, q[1] + 22]], { w: 2.2, taper: 0.8 }); for (const d of [17, 21.4]) p.plume([[q[0], q[1] + d], [q[0] + 5, q[1] + d]], { w: 1.8, taper: 0.8 }); },
  },
  "pendentif-caillou": {
    poitrine: true, ancre: pendant,
    dessin: (x) => { const { p } = x; const q = cordon(x); forme(p, autour(q, "-2,1 6,3 8,11 1,17 -7,13 -7,5"), "#7d8c9c", 0.55, true, 1.4); p.droites(autour(q, "-7,5 0,8 8,11"), { w: 0.8 }); p.droites(autour(q, "0,8 1,17"), { w: 0.8 }); p.point(q[0], q[1] + 3, 1.3); for (const s of ["12,1 17,-3", "13,8 19,8", "-12,2 -16,-2"]) p.plume(autour(q, s), { w: 1 }); },
  },
  "piece-coupee": {
    poitrine: true, ancre: pendant,
    dessin: (x) => { const { p } = x; const q = cordon(x); const e = ellipse(q[0], q[1] + 9, 9.4, 9.4, 16); const f = [...e.slice(4, 13), [q[0] + 1.6, q[1] + 3] as const, [q[0] - 1.4, q[1] + 8] as const, [q[0] + 1.4, q[1] + 13] as const]; forme(p, f, OCRE, 0.85, true, 1.3); p.plume(ellipse(q[0], q[1] + 9, 6.6, 6.6, 16).slice(5, 12), { w: 0.8 }); },
  },
  medaillon: {
    poitrine: true, ancre: pendant,
    dessin: (x) => { const { p } = x; const q = cordon(x); for (const d of [-8.6, 8.6]) { rond(p, q[0] + d, q[1] + 11, 8, 10, OCRE, 0.7, 1.4); rond(p, q[0] + d, q[1] + 11, 5.4, 7.2, "#efe2c0", 0.4, 0.8); rond(p, q[0] + d, q[1] + 9, 2.2, 2.6, "#b87a54", 0.5, 0.8); p.plume(autour(q, `${d - 3.6},16.6 ${d},13 ${d + 3.6},16.6`), { w: 1 }); } },
  },
  amulettes: {
    poitrine: true, ancre: pendant,
    dessin: (x) => { const { p } = x; const q = cordon(x); const [a, b] = q; rond(p, a - 13, b + 4, 5.4, 5.4, OCRE, 0.8, 1.2); p.plumes([autour(q, "-13,0 -13,8"), autour(q, "-17,4 -9,4")], { w: 1 }); forme(p, autour(q, "0,3 6,14 -6,14"), "#6a8a90", 0.7, true, 1.3); p.point(a, b + 10.4, 1.2); p.plume(autour(q, "16,-1 11,3 11,8 16,11 14,6 16,-1"), { w: 1.4 }); p.lavis(autour(q, "16,-1 11,3 11,8 16,11 14,6"), GRIS, 0.5, { jit: 0.1 }); p.plumes([autour(q, "0,0 -13,-1"), autour(q, "0,0 14,-3")], { w: 0.9 }); },
  },
  "fibule-envers": {
    poitrine: true, ancre: ({ c }) => c.b(0.4, 28),
    dessin: ({ p, c }) => { const q = c.b(0.38, 24); p.plume(ellipse(q[0], q[1], 9.6, 9.4, 16).slice(2, 16), { w: 3.4, c: "#7a5a24", taper: 0.8 }); p.plume(ellipse(q[0], q[1], 9.6, 9.4, 16).slice(2, 16), { w: 1 }); p.plume([[q[0] + 5, q[1] - 15], [q[0] - 4, q[1] + 15]], { w: 2 }); rond(p, q[0] + 4, q[1] + 9.6, 2.6, 2.6, OCRE, 0.9, 1); rond(p, q[0] + 9.6, q[1] + 3.6, 2.6, 2.6, OCRE, 0.9, 1); p.plume([[q[0] - 14, q[1] + 6], [q[0] - 10, q[1] + 3]], { w: 0.8 }); },
  },
  "doublure-raide": {
    ancre: ({ c }) => c.b(0.5, 58),
    dessin: ({ p, c }) => { const { b } = c; const f: Point[] = [b(0.22, 44), b(0.56, 40), b(0.6, 78), b(0.26, 84)]; p.lavis(f, "#e6d9b4", 0.4, { jit: 0.3 }); p.droites(f, { w: 1.2 }, true); p.droites([b(0.27, 48), b(0.53, 45)], { w: 0.8 }); for (let i = 0; i < 18; i++) { const q = le_long([...f, f[0]!], i / 18); p.plume([[q[0] - 1.8, q[1] - 1.4], [q[0] + 1.8, q[1] + 1.4]], { w: 0.8 }); } p.plumes([[b(0.32, 56), b(0.52, 53)], [b(0.32, 63), b(0.54, 60)], [b(0.33, 70), b(0.5, 68)]], { w: 0.7, o: 0.6 }); },
  },
  epingles: { ancre: ({ c, couvert }) => (couvert ? c.t(0.7, 0.38) : tempe(c)), dessin: ({ p, c }) => epingles(p, c) },
  // ---------- détails des PNJ écrits à la main
  "nez-casse": { effets: { nezCasse: true }, ancre: ({ c }) => c.t(-0.24, c.m.vOeil + 0.09), dessin: ({ p, c }) => { p.lavis(ellipse(...c.t(-0.36, c.m.vOeil + 0.085), 5, 3.4, 8), "#8a2f1e", 0.3, { jit: 0.4 }); p.plume([c.t(-0.42, c.m.vOeil + 0.085), c.t(-0.3, c.m.vOeil + 0.075)], { w: 0.9, o: 0.7 }); } },
  "cure-dent": { ancre: ({ c }) => { const b = planBouche(c, EXPRESSIONS.calme); return [b.d[0] + 13, b.d[1] - 5]; }, dessin: ({ p, c }) => { const b = planBouche(c, EXPRESSIONS.calme); p.plume([[b.d[0] - 5, b.d[1]], [b.d[0] + 16, b.d[1] - 7]], { w: 2.4, c: ENCRE, taper: 0.7 }); p.plume([[b.d[0] - 4, b.d[1]], [b.d[0] + 15, b.d[1] - 6.6]], { w: 1.3, c: "#e6cc8a", taper: 0.8 }); } },
  "suie-col": { ancre: ({ c }) => c.b(0.5, 16), dessin: ({ p, c }) => { p.lavis([c.b(0.2, 0), c.b(0.5, 6), c.b(0.66, 20), c.b(0.5, 32), c.b(0.24, 20)], "#1d1a19", 0.55, { jit: 2 }); p.semis(...c.b(0.44, 18), 15, 11, 22, 0.8, "#1d1a19", 0.8); } },
  "chapeau-paille": { ancre: ({ c }) => c.t(1, 0.02), dessin: () => {} },
  "cicatrice-joue": { ancre: ({ c }) => c.t(0.36, c.m.vNez), dessin: ({ p, c }) => { const L = [c.t(0.46, c.m.vOeil + 0.1), c.t(0.34, c.m.vNez), c.t(0.3, c.m.vBouche - 0.02)]; p.plume(L, { w: 2, c: "#9a3a24" }); for (const k of [0.2, 0.5, 0.8]) { const [x, y] = le_long(L, k); p.plume([[x - 3, y - 0.6], [x + 3, y + 0.6]], { w: 0.8 }); } } },
} satisfies Record<string, SurCorps>;
export type IdCorps = keyof typeof SUR_CORPS;
export { SIENNE };
