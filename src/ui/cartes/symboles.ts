// Petits dessins à la plume posés sur les cartes : maisons, collines, arbres, entrées de donjon.
import { ellipse, Main, type El, type Point } from "./toile";

const L = (m: Main, lignes: Point[][], w = 1.1, jit = 0.5): string => lignes.map((l) => m.plume(l, { w, jit })).join("");

/** Une maison vue de trois quarts : pignon, toit, porte. */
function maison(m: Main, x: number, y: number, s: number): { trait: string; toit: Point[]; mur: Point[] } {
  const [a, b, h, t] = [7 * s, 11 * s, 6 * s, 6 * s];
  const toit: Point[] = [[x, y - h], [x + a / 2, y - h - t], [x + a / 2 + b, y - h - t], [x + a + b, y - h], [x + a, y - h]];
  const mur: Point[] = [[x, y], [x, y - h], [x + a / 2, y - h - t], [x + a, y - h], [x + a + b, y - h], [x + a + b, y], [x + a, y]];
  return {
    toit, mur,
    trait: L(m, [[[x, y], [x, y - h]], [[x - 0.8, y - h + 0.6], [x + a / 2, y - h - t], [x + a + 0.8, y - h + 0.8]], [[x + a, y - h], [x + a, y]], [[x + a / 2, y - h - t], [x + a / 2 + b, y - h - t]], [[x + a / 2 + b, y - h - t], [x + a + b + 1, y - h + 0.6]], [[x + a, y - h], [x + a + b, y - h]], [[x + a + b, y - h], [x + a + b, y]], [[x, y], [x + a, y + 0.4], [x + a + b, y]], [[x + a * 0.38, y], [x + a * 0.38, y - h * 0.55], [x + a * 0.68, y - h * 0.55], [x + a * 0.68, y]]], 0.95 * Math.sqrt(s), 0.35),
  };
}

export interface Symbole {
  els: El[];
  /** Demi-encombrement. */
  rx: number;
  ry: number;
}

/** Symbole d'un lieu, centré sur (x, y). */
export function symbole(m: Main, genre: string, donjon: string | undefined, x: number, y: number): Symbole {
  const lav = (pts: Point[], c: "sienne" | "ocre" | "indigo" | "gris" | "vessie", o: number): El => ({ k: "lavis", d: m.lavis(pts, { jit: 0.6, dx: 1, dy: 1 }), c, o, f: m.filtre() });
  const maisons = (l: [number, number, number][]): Symbole => {
    const M = l.map(([dx, dy, s]) => maison(m, x + dx, y + dy, s));
    return { els: [...M.map((q) => lav(q.toit, "sienne", 0.55)), ...M.map((q) => lav(q.mur, "ocre", 0.12)), { k: "trait", d: M.map((q) => q.trait).join("") }], rx: 24, ry: 17 };
  };
  if (donjon || genre === "mine" || genre === "ruine") {
    const type = donjon ?? (genre === "mine" ? "mine" : "tombeau");
    switch (type) {
      case "mine":
        return { els: [lav([[x - 16, y + 8], [x - 11, y - 9], [x, y - 14], [x + 12, y - 8], [x + 16, y + 8]], "ocre", 0.45), { k: "trait", d: L(m, [[[x - 18, y + 8], [x - 12, y - 9], [x, y - 15], [x + 13, y - 8], [x + 18, y + 8]]], 1.7) + L(m, [[[x - 6, y + 8], [x - 5, y - 4]], [[x + 6, y + 8], [x + 5, y - 4]], [[x - 8, y - 4], [x + 8, y - 5]], [[x - 3, y + 8], [x - 5, y + 14]], [[x + 3, y + 8], [x + 4, y + 14]], [[x - 5, y + 11], [x + 5, y + 11]]], 1.2) + m.hachures(x - 4, y - 3, x + 4, y + 8, 2.2, 0).join("") }], rx: 19, ry: 16 };
      case "grotte":
        return { els: [lav([[x - 16, y + 8], [x - 10, y - 10], [x + 3, y - 14], [x + 14, y - 5], [x + 17, y + 8]], "gris", 0.32), { k: "trait", d: L(m, [[[x - 18, y + 8], [x - 11, y - 8], [x - 2, y - 14], [x + 8, y - 11], [x + 18, y + 8]], [[x - 7, y + 8], [x - 6, y - 1], [x, y - 5], [x + 6, y], [x + 7, y + 8]]], 1.6) + m.hachures(x - 5, y - 2, x + 6, y + 8, 1.9, -0.2).join("") }], rx: 19, ry: 15 };
      case "fort":
        return { els: [lav([[x - 14, y + 8], [x - 14, y - 8], [x + 14, y - 8], [x + 14, y + 8]], "gris", 0.3), { k: "trait", d: L(m, [[[x - 14, y + 8], [x - 14, y - 9], [x - 10, y - 9], [x - 10, y - 6], [x - 6, y - 6], [x - 6, y - 9], [x - 2, y - 9], [x - 2, y - 6], [x + 3, y - 6], [x + 5, y - 2], [x + 9, y - 3], [x + 14, y + 1], [x + 14, y + 8]], [[x - 15, y + 8], [x + 15, y + 8]], [[x - 4, y + 8], [x - 4, y + 2], [x, y - 1], [x + 4, y + 2], [x + 4, y + 8]]], 1.3, 0.3) }], rx: 17, ry: 13 };
      case "temple":
        return { els: [lav([[x - 14, y - 4], [x, y - 14], [x + 14, y - 4]], "gris", 0.32), { k: "trait", d: L(m, [[[x - 15, y - 4], [x, y - 14], [x + 9, y - 8]], [[x - 14, y - 4], [x + 6, y - 4]], [[x - 11, y - 3], [x - 11, y + 7]], [[x - 4, y - 3], [x - 4, y + 7]], [[x + 3, y - 3], [x + 3, y + 7]], [[x + 10, y + 1], [x + 10, y + 7]], [[x - 15, y + 8], [x + 15, y + 8]]], 1.3) }], rx: 17, ry: 13 };
      case "repaire":
        return maisons([[-8, 7, 1.1]]);
      default:
        return { els: [lav([[x - 17, y + 7], [x - 10, y - 5], [x, y - 10], [x + 10, y - 5], [x + 17, y + 7]], "vessie", 0.35), { k: "trait", d: L(m, [[[x - 19, y + 7], [x - 10, y - 6], [x, y - 11], [x + 10, y - 6], [x + 19, y + 7]], [[x - 4, y + 7], [x - 4, y - 1], [x + 4, y - 1], [x + 4, y + 7]], [[x - 6, y - 2], [x + 6, y - 2]], [[x - 13, y + 2], [x - 10, y - 1]], [[x + 11, y - 1], [x + 14, y + 3]]], 1.3) }], rx: 20, ry: 13 };
    }
  }
  switch (genre) {
    case "ville":
      return { ...maisons([[-28, 2, 1], [-6, -6, 1.15], [12, 4, 1], [-16, 14, 1.05]]), rx: 31, ry: 21 };
    case "hameau":
      return { ...maisons([[-18, 6, 0.85], [2, 2, 0.9]]), rx: 20, ry: 13 };
    case "ferme": case "auberge": case "taverne": case "boutique": case "forge": case "temple":
      return { ...maisons([[-9, 7, 1.05]]), rx: 13, ry: 11 };
    case "moulin":
      return { els: [...maisons([[-12, 7, 1]]).els, { k: "trait", d: m.plume(ellipse(x + 11, y + 2, 6, 6, 12), { w: 1.1, jit: 0.3 }) + L(m, [[[x + 5, y + 2], [x + 17, y + 2]], [[x + 11, y - 4], [x + 11, y + 8]]], 0.9) }], rx: 18, ry: 12 };
    case "camp":
      return { els: [lav([[x - 12, y + 6], [x - 5, y - 8], [x + 2, y + 6]], "ocre", 0.4), { k: "trait", d: L(m, [[[x - 13, y + 6], [x - 4, y - 10]], [[x - 6, y - 10], [x + 3, y + 6]], [[x - 13, y + 6], [x + 3, y + 6]], [[x - 5, y - 6], [x - 5, y + 6]], [[x + 8, y + 6], [x + 14, y + 2]], [[x + 8, y + 2], [x + 14, y + 6]], [[x + 11, y + 2], [x + 10, y - 4], [x + 13, y - 1]]], 1.2) }], rx: 15, ry: 10 };
    case "tour": case "chateau":
      return { els: [lav([[x - 5, y + 8], [x - 5, y - 10], [x + 5, y - 10], [x + 5, y + 8]], "gris", 0.3), { k: "trait", d: L(m, [[[x - 5, y + 8], [x - 5, y - 9]], [[x + 5, y - 9], [x + 5, y + 8]], [[x - 7, y - 9], [x - 7, y - 13], [x - 3, y - 13], [x - 3, y - 11], [x + 3, y - 11], [x + 3, y - 13], [x + 7, y - 13], [x + 7, y - 9], [x - 7, y - 9]], [[x - 7, y + 8], [x + 7, y + 8]], [[x - 1, y - 3], [x - 1, y]]], 1.3) }], rx: 10, ry: 14 };
    default:
      return maisons([[-24, 3, 0.95], [-3, -3, 1.05], [-13, 13, 0.95]]);
  }
}

/** Colline : dos arrondi, hachures du côté de l'ombre. */
export function colline(m: Main, x: number, y: number, s: number): string {
  const w = 17 * s;
  const h = 12 * s;
  let d = m.plume([[x - w, y], [x - w * 0.55, y - h * 0.75], [x, y - h], [x + w * 0.5, y - h * 0.7], [x + w, y]], { w: 1.25, jit: 0.7 });
  for (let k = 0; k < 5; k++) {
    const t = 0.12 + k * 0.17;
    const X = x + w * t;
    const Y = y - h * (1 - t * t * 0.95);
    d += m.plume([[X, Y + 1.5], [X + 2.2 * s, Y + (4 + k * 0.3) * s], [X + 3 * s, Y + (6.5 - k * 0.8) * s]], { w: 0.7, jit: 0.3 });
  }
  return d;
}

/** Arbre feuillu : couronne ouverte, tronc, une touche d'ombre. */
export function arbre(m: Main, x: number, y: number, s: number): string {
  const c: Point[] = [];
  for (let i = 0; i <= 9; i++) {
    const a = 2.2 + (i / 9) * 5.5;
    c.push([x + Math.cos(a) * 6 * s, y - 7 * s + Math.sin(a) * 5.4 * s]);
  }
  return m.plume(c, { w: 1, jit: 0.8 * s }) + m.plume([[x, y - 2 * s], [x + 0.4, y + 4 * s]], { w: 1, jit: 0.3 }) + m.plume([[x + 1.5 * s, y - 5 * s], [x + 4 * s, y - 6.5 * s]], { w: 0.6, jit: 0.3 });
}
/** Conifère. */
export function sapin(m: Main, x: number, y: number, s: number): string {
  return m.plume([[x, y - 13 * s], [x - 3 * s, y - 7 * s], [x - 1.6 * s, y - 7 * s], [x - 5 * s, y]], { w: 0.95, jit: 0.4 }) + m.plume([[x, y - 13 * s], [x + 3 * s, y - 7 * s], [x + 1.6 * s, y - 7 * s], [x + 5 * s, y]], { w: 0.95, jit: 0.4 }) + m.plume([[x - 4.5 * s, y], [x + 4.5 * s, y - 0.3]], { w: 0.8, jit: 0.3 }) + m.plume([[x, y], [x, y + 3 * s]], { w: 1, jit: 0.2 });
}
/** Souche et cendre. */
export const souche = (m: Main, x: number, y: number, s: number): string =>
  m.plume([[x - 2.4 * s, y], [x - 1.8 * s, y - 4 * s]], { w: 0.9, jit: 0.3 }) + m.plume([[x + 2.4 * s, y], [x + 1.9 * s, y - 4.5 * s]], { w: 0.9, jit: 0.3 }) + m.plume(ellipse(x, y - 4.3 * s, 2 * s, 0.9 * s, 7), { w: 0.7, jit: 0.2 });
/** Touffe de lande, ou roseau. */
export const touffe = (m: Main, x: number, y: number, s: number): string =>
  m.plume([[x - 3 * s, y - 3 * s], [x - 0.6 * s, y]], { w: 0.75, jit: 0.3 }) + m.plume([[x, y - 5 * s], [x, y]], { w: 0.75, jit: 0.3 }) + m.plume([[x + 3 * s, y - 3.4 * s], [x + 0.6 * s, y]], { w: 0.75, jit: 0.3 });
