// Cheveux, barbes et couvre-chefs. Les mèches suivent une calotte paramétrée : s va du front (0) à la nuque (1),
// r de la racine (0) au bord extérieur de la coiffure (1).
import type { Corps } from "./morphologie";
import { catmull, ellipse, ENCRE, GRIS, INDIGO, le_long, melanger, OCRE, type Pinceau, type Point, SIENNE } from "./pinceau";

export type Coupe = "court" | "nuque" | "bataille" | "tresses" | "rases-cotes" | "longs" | "foulard" | "tires" | "rase";
/** Coiffures telles que les tables les écrivent. */
export const COUPES_DESSINEES: Record<string, Coupe> = {
  "coupés court": "court", "noués sur la nuque": "nuque", "en bataille": "bataille", tressés: "tresses", "rasés sur les côtés": "rases-cotes",
  "longs et lâchés": "longs", "sous un foulard": "foulard", "tirés en arrière": "tires", "le crâne rasé": "rase",
};
export function lireCoupe(texte: string): Coupe {
  if (COUPES_DESSINEES[texte]) return COUPES_DESSINEES[texte];
  const x = texte.toLowerCase();
  const mots: [RegExp, Coupe][] = [
    [/côtés/, "rases-cotes"],
    [/chauve|calvitie|dégarni|(crâne|tête) (rasée?|nue?|lisse)|rasés?(?!\p{L})/u, "rase"],
    [/foulard|fichu|turban/, "foulard"],
    [/tress|natte/, "tresses"],
    [/nuque|chignon|noué|attaché|queue de cheval|catogan/, "nuque"],
    [/en arrière|tirés|plaqués|lissés/, "tires"],
    [/bataille|ébouriff|hirsute|tignasse|épis|broussaill|décoiff/, "bataille"],
    [/(^|[^\p{L}])(longs?|longue|lâchés?|défaits?|dénoués)(?!\p{L})|sur les épaules|crinière/u, "longs"],
  ];
  return mots.find(([r]) => r.test(x))?.[1] ?? "court";
}

export type Chapeau = "paille" | "voile" | "feutre" | "calotte" | "foulard";
export interface OptionsCheveux {
  coupe: Coupe;
  chapeau?: Chapeau;
  /** « une mèche coupée ras sur la tempe » */
  tempeRase?: boolean;
  /** « des cheveux teints, plus clairs à la racine » */
  racines?: boolean;
  farine?: boolean;
  /** L'épaule proche porte un détail : aucune mèche devant. */
  degage?: boolean;
  /** Teinte du foulard. */
  tissu: string;
}

const racine = (c: Corps): Point[] => {
  const { m, t } = c;
  const f = m.front;
  const recul = m.femme ? 0 : Math.min(1, Math.max(0, m.age - 28) / 40);
  const i = m.implant;
  return [t(-0.87 * f, 0.31), t(-0.72 * f, 0.215 + i - recul * 0.03), t(-0.4, 0.165 + i + m.pointe * 0.5 - recul * 0.015), t(-0.08, 0.158 + i + m.pointe - recul * 0.01), t(0.36, 0.185 + i - recul * 0.085), t(0.63, 0.275 + i * 0.5 - recul * 0.06), t(0.73, 0.4), t(0.8, 0.5)];
};
const bord = (c: Corps, vol: number): Point[] => {
  const { m, t } = c;
  const o = t(0.1, 0.32);
  return ([t(-0.9 * m.front, 0.32), t(-0.94 * m.front, 0.2), t(-0.78 * m.front, 0.065), t(-0.4, -0.03), t(0.1, -0.06), t(0.56, -0.038), t(0.93, 0.07), t(1.09, 0.23), t(1.1, 0.41), t(1, 0.6)] as Point[]).map(([x, y], i) => {
    const n = Math.hypot(x - o[0], y - o[1]);
    const k = i === 0 ? 0.25 : i === 1 ? 0.7 : 1;
    return [x + ((x - o[0]) / n) * vol * k, y + ((y - o[1]) / n) * vol * k] as const;
  });
};

class Calotte {
  readonly R: Point[];
  readonly B: Point[];
  constructor(readonly c: Corps, vol: number) {
    this.R = racine(c);
    this.B = bord(c, vol);
  }
  p = (s: number, r: number): Point => melanger(le_long(this.R, Math.min(1, Math.max(0, s))), le_long(this.B, Math.min(1, Math.max(0, s))), r);
  forme = (): Point[] => [...this.R, ...[...this.B].reverse()];
}

function remplir(p: Pinceau, c: Corps, pts: readonly Point[], o = 1, reserve = true): void {
  const [teinte, op] = c.m.cheveux.teinte;
  if (reserve) p.reserve(pts);
  p.lavis(pts, teinte, op * o, { jit: 1, dx: 1, dy: 0.5 });
}

const meche = (p: Pinceau, c: Corps, pts: Point[], w = 0.9, o = 0.7) => p.plume(pts, { w, o, c: c.m.cheveux.trait, jit: 0.4, taper: 0.15 });

/** Tresse : deux bords festonnés, décalés d'un demi-brin, et les brins qui se croisent en travers. */
function tresse(p: Pinceau, c: Corps, trajet: Point[], larg: number, n: number, lien = SIENNE): void {
  const axe = catmull(trajet, 6);
  const cote = (t: number, e: number): Point => {
    const [x, y] = le_long(axe, Math.min(1, Math.max(0, t)));
    const g = le_long(axe, Math.max(0, t - 0.03));
    const d = le_long(axe, Math.min(1, t + 0.03));
    const l = Math.hypot(d[0] - g[0], d[1] - g[1]) || 1;
    const w = larg * (1 - t * 0.38) * e;
    return [x - ((d[1] - g[1]) / l) * w, y + ((d[0] - g[0]) / l) * w];
  };
  const brins = n / 2;
  const feston = (k: 1 | -1): Point[] =>
    Array.from({ length: n * 5 + 1 }, (_, i) => {
      const t = i / (n * 5);
      return cote(t, k * (0.7 + 0.36 * Math.abs(Math.sin(Math.PI * (t * brins + (k > 0 ? 0 : 0.5)))) ** 0.6));
    });
  const g = feston(1);
  const d = feston(-1);
  remplir(p, c, [...g, ...[...d].reverse()]);
  p.plume(g, { w: 1.25, jit: 0.15 });
  p.plume(d, { w: 1.25, jit: 0.15 });
  for (const k of [1, -1] as const)
    for (let i = 0; i <= brins; i++) {
      const t = (i + (k > 0 ? 0 : 0.5)) / brins;
      if (t > 0.98) continue;
      const u = 1 / brins;
      p.plume([cote(t, k * 0.72), cote(t + u * 0.3, k * 0.3), cote(t + u * 0.62, -k * 0.2), cote(t + u * 0.86, -k * 0.62)], { w: 1.05, jit: 0.15 });
      meche(p, c, [cote(t + u * 0.24, k * 0.86), cote(t + u * 0.5, k * 0.42), cote(t + u * 0.8, -k * 0.04)], 0.7, 0.65);
    }
  const pas = axe;
  const [x, y] = pas.at(-1)!;
  p.lavis(ellipse(x, y, larg * 0.62, 2.6, 8), lien, 0.6, { jit: 0.2, dx: 0 });
  p.plume([[x - larg * 0.6, y - 1.5], [x + larg * 0.6, y - 0.8]], { w: 1.1 });
  p.plume([[x - larg * 0.6, y + 1.6], [x + larg * 0.6, y + 2]], { w: 1.1 });
  for (const d of [-0.5, 0, 0.5]) meche(p, c, [[x + d * larg * 0.6, y + 2], [x + d * larg, y + 10]], 1, 0.9);
}

/** Ce qui passe derrière le cou et les épaules. */
export function cheveuxDerriere(p: Pinceau, c: Corps, o: OptionsCheveux): void {
  const { m, t } = c;
  if (o.coupe !== "longs") return;
  p.couche("cheveux-derriere");
  const { x, y, demi } = m.cou;
  const l = m.ep.demi;
  const forme: Point[] = [t(-0.86 * m.front, 0.22), t(-1.02, 0.45), t(-1.04, 0.72), [x - demi - l * 0.24, y + 6], [x - demi - l * 0.2, y + 34], [x - demi * 0.3, y + 26], [x + demi, y + 26], [x + demi + l * 0.28, y + 34], [x + demi + l * 0.34, y + 4], t(1.26, 0.7), t(1.16, 0.36), t(0.6, 0.02), t(-0.3, 0.02)];
  remplir(p, c, forme);
  p.plume([t(-0.88 * m.front, 0.26), t(-1.02, 0.45), t(-1.04, 0.72), [x - demi - l * 0.24, y + 6], [x - demi - l * 0.2, y + 32]], { w: 1.4 });
  for (const k of [0.25, 0.5, 0.75]) meche(p, c, [melanger(t(-1, 0.45), t(-0.8, 0.5), k), melanger(t(-1.02, 0.75), t(-0.7, 0.85), k), melanger([x - demi - l * 0.2, y + 26], [x - demi, y + 14], k)]);
}

/** La chevelure elle-même, posée sur le crâne. */
export function cheveuxDevant(p: Pinceau, c: Corps, o: OptionsCheveux): void {
  const { m, t } = c;
  p.couche("cheveux");
  const { coupe } = o;
  const boucles = m.cheveux.boucles;
  if (coupe === "rase") {
    p.lavis(new Calotte(c, -2).forme(), m.cheveux.teinte[0], 0.12, { jit: 0.6 });
    p.plume(bord(c, -2), { w: 1.5 });
    p.semis(...t(0.55, 0.16), m.w * 0.42, m.h * 0.12, 34, 0.5, m.cheveux.trait, 0.5);
    p.plume([t(-0.4, 0.09), t(-0.1, 0.045), t(0.2, 0.05)], { w: 0.6, o: 0.35 });
    return;
  }
  const vol = { court: 1.5, nuque: 1, bataille: 6, tresses: 0.5, "rases-cotes": 5, longs: 3, foulard: 0, tires: 0 }[coupe] + (boucles ? 4 : 0);
  const k = new Calotte(c, vol);

  if (coupe === "rases-cotes") {
    // Côtés ras : lavis léger et chaume ; dessus long, rejeté en arrière.
    p.reserve(new Calotte(c, -2).forme());
    for (const [cc, op] of m.peau.couches) p.lavis(new Calotte(c, -2).forme(), cc, op, { jit: 0.5 });
    p.lavis(new Calotte(c, -2).forme(), m.cheveux.teinte[0], Math.max(0.1, m.cheveux.teinte[1] * 0.34), { jit: 0.5 });
    p.plume(bord(c, -2).slice(6), { w: 1.4 });
    p.semis(...t(0.86, 0.27), m.w * 0.2, m.h * 0.14, 46, 0.5, m.cheveux.trait, 0.6);
    const haut: Point[] = [k.p(0, 0.2), k.p(0.12, 0), k.p(0.3, 0), k.p(0.48, 0.04), t(0.52, 0.13), t(0.84, 0.12), t(1.12, 0.2), t(1.24, 0.3), t(1.16, 0.12), ...k.B.slice(1, 7).reverse()];
    remplir(p, c, haut);
    p.lavis([t(0.3, 0.12), t(0.8, 0.1), t(1.18, 0.24), t(0.9, 0.04), t(0.4, 0.04)], m.cheveux.teinte[0], m.cheveux.teinte[1] * 0.5, { jit: 0.8 });
    p.plume([k.B[0]!, ...k.B.slice(1, 6), t(0.98, 0.0), t(1.17, 0.13), t(1.25, 0.31)], { w: 1.5 });
    p.plume([k.p(0.48, 0.04), t(0.52, 0.13), t(0.84, 0.125), t(1.1, 0.2), t(1.24, 0.31)], { w: 1.1 });
    for (let i = 0; i < 8; i++) {
      const s = 0.03 + i * 0.06;
      meche(p, c, [k.p(s, 0.05), k.p(s + 0.1, 0.42 + i * 0.03), melanger(t(0.6, 0.02), t(0.6, 0.1), i / 8), melanger(t(1.14, 0.12), t(1.2, 0.28), i / 8)], 0.9, 0.75);
    }
  } else if (coupe === "foulard") {
    tissuSurTete(p, c, o.tissu);
  } else {
    // Bord extérieur : lisse, bouclé ou en épis.
    let ext = k.B;
    if (boucles) ext = festons(k.B, 11, 3.4);
    else if (coupe === "bataille") ext = epis(k.B, (i) => [9, 4, 7, 3, 10, 5][((i - 1) / 2) % 6]! + p.hasard(1.5));
    const forme = [...k.R, ...[...ext].reverse()];
    remplir(p, c, forme);
    // masse plus sombre vers la nuque
    p.lavis([k.p(0.55, 0.75), k.p(0.7, 0.95), k.p(0.85, 0.95), k.p(1, 0.95), k.p(1, 0.1), k.p(0.85, 0.12), k.p(0.7, 0.3)], m.cheveux.teinte[0], m.cheveux.teinte[1] * 0.45, { jit: 0.8 });
    p.plume(ext, { w: 1.5, jit: 0.3 });
    if (boucles) boucler(p, c, k, coupe);
    else if (coupe === "court") {
      for (let i = 0; i < 15; i++) {
        const s = 0.02 + i * 0.064;
        meche(p, c, [k.p(s, -0.05), k.p(s + 0.03, 0.22), k.p(s + 0.085, 0.42)], 1, 0.8);
        if (i < 13) meche(p, c, [k.p(s + 0.05, 0.55), k.p(s + 0.1, 0.72), k.p(s + 0.17, 0.85)], 0.8, 0.55);
      }
    } else if (coupe === "bataille") {
      for (let i = 0; i < 11; i++) {
        const s = 0.04 + i * 0.085;
        meche(p, c, [k.p(s, 0.1), k.p(s + (i % 2 ? 0.05 : -0.03), 0.55), k.p(s + (i % 2 ? 0.11 : 0.01), 1.02)], 1, 0.75);
      }
      // mèches sur le front
      for (const [s, dx, dy] of [[0.12, -3, 13], [0.22, -5, 16], [0.33, -4, 13], [0.45, 2, 13]] as const) {
        const a = k.p(s - 0.04, 0.25);
        const b = k.p(s + 0.06, 0.25);
        const q = k.p(s, -0.02);
        const pointe: Point = [q[0] + dx, q[1] + dy];
        const f: Point[] = [a, [a[0] + dx * 0.6, a[1] + dy * 0.75], pointe, [b[0] + dx * 0.5, b[1] + dy * 0.6], b];
        remplir(p, c, f);
        p.plume(f.slice(0, 3), { w: 1.1 });
        p.plume(f.slice(2), { w: 1 });
      }
    } else if (coupe === "longs") {
      const raie = 0.36;
      for (let i = 0; i < 5; i++) meche(p, c, [k.p(raie, 0.35 + i * 0.13), k.p(raie - 0.12, 0.3 + i * 0.13), k.p(raie - 0.26, 0.2 + i * 0.13), k.p(0.02, 0.1 + i * 0.16)], 0.9);
      for (let i = 0; i < 7; i++) meche(p, c, [k.p(raie, 0.3 + i * 0.1), k.p(raie + 0.18, 0.2 + i * 0.11), k.p(raie + 0.4, 0.08 + i * 0.13), k.p(1, 0.02 + i * 0.15)], 0.9);
      p.plume([k.p(raie, 0.02), k.p(raie + 0.02, 0.5), k.p(raie + 0.03, 0.8)], { w: 1, c: m.cheveux.trait });
    } else {
      // Tirés, noués, tressés : tout file vers la nuque.
      for (let i = 0; i < 12; i++) {
        const s = 0.02 + i * 0.062;
        const r = 0.93 - i * 0.075;
        meche(p, c, [k.p(s, 0), k.p(s + (1 - s) * 0.26, r * 0.5), k.p(s + (1 - s) * 0.58, r * 0.86), k.p(0.97, r)], i % 3 ? 0.8 : 1.1, 0.7);
      }
      p.plume(k.R.slice(0, 7), { w: 0.8, c: m.cheveux.trait, o: 0.7 });
    }
  }
  if (coupe === "nuque") {
    const bas = ["elfe", "gnome", "orc"].includes(m.peuple) ? 0.7 : 0.6;
    const [x, y] = t(1.17, bas);
    const r = m.w * 0.3;
    const f = ellipse(x, y, r, r * 0.92, 10).slice(0, 10);
    remplir(p, c, f);
    p.plume(ellipse(x, y, r, r * 0.92, 12, ), { w: 1.4 });
    meche(p, c, [[x - r * 0.6, y - r * 0.3], [x, y - r * 0.55], [x + r * 0.55, y - r * 0.05], [x + r * 0.2, y + r * 0.45], [x - r * 0.3, y + r * 0.3]], 1);
    meche(p, c, [[x - r * 0.8, y + r * 0.2], [x - r * 0.2, y + r * 0.75], [x + r * 0.5, y + r * 0.5]], 0.9);
    meche(p, c, [[x - r * 0.2, y - r * 0.15], [x + r * 0.2, y - r * 0.1], [x + r * 0.1, y + r * 0.2]], 0.8);
  }
  if (m.cheveux.meches && coupe !== "foulard") {
    // Grisonnant : le blanc gagne depuis la tempe.
    for (let i = 0; i < 7; i++) p.plume([k.p(0.5 + i * 0.055, 0.02), k.p(0.62 + i * 0.045, 0.32), k.p(0.8 + i * 0.025, 0.62)], { w: 1.7, c: "#e4e2da", o: 0.85 });
    for (const s of [0.1, 0.24, 0.38]) p.plume([k.p(s, 0.05), k.p(s + 0.1, 0.45), k.p(s + 0.24, 0.8)], { w: 1.2, c: "#e4e2da", o: 0.75 });
  }
  if (o.farine) p.semis(...t(0.1, 0.05), m.w * 0.8, m.h * 0.08, 50, 0.9, "#fbfaf4", 0.95);
}

/** Tresse ramenée sur l'épaule lointaine : posée avant la tête, elle sort de derrière la mâchoire. */
export function tresseLointaine(p: Pinceau, c: Corps, o: OptionsCheveux): void {
  const { m, t } = c;
  // Les naines en portent deux ; les autres n'ont celle-ci que si l'épaule proche doit rester libre.
  if (o.coupe !== "tresses" || !(o.degage || (m.femme && m.peuple === "nain"))) return;
  const { x, y, demi } = m.cou;
  const l = m.ep.demi;
  p.couche("tresse-lointaine");
  tresse(p, c, [t(-0.62, 0.62), t(-0.72, 0.9), [x - demi - l * 0.27, y + 14], [x - demi - l * 0.24, y + 60]], m.w * 0.18, 8);
}

/** Longues mèches et tresse qui passent par-dessus les vêtements, du côté proche. */
export function cheveuxSurEpaule(p: Pinceau, c: Corps, o: OptionsCheveux): void {
  // Un objet ou une marque se trouve là : les cheveux restent dans le dos.
  if (o.degage) return;
  const { m, t } = c;
  const { x, y, demi } = m.cou;
  const l = m.ep.demi;
  p.couche("cheveux-epaule");
  if (o.coupe === "tresses") tresse(p, c, [t(1, 0.55), t(1.1, 0.86), [x + demi + l * 0.2, y + 14], [x + demi + l * 0.12, y + 62]], m.w * 0.2, 8);
  if (o.coupe === "longs") {
    const f: Point[] = [t(0.92, 0.42), t(1.2, 0.44), t(1.28, 0.72), [x + demi + l * 0.36, y + 6], [x + demi + l * 0.38, y + 40], [x + demi + l * 0.33, y + 62], [x + demi + l * 0.24, y + 55], [x + demi + l * 0.17, y + 66], [x + demi + l * 0.08, y + 42], [x + demi * 0.94, y + 8], t(0.92, 0.72)];
    const g = m.cheveux.boucles ? festons(f, 14, 2.6) : f;
    remplir(p, c, g);
    p.plume(m.cheveux.boucles ? g.slice(4) : f.slice(1, 6), { w: 1.4 });
    if (!m.cheveux.boucles) p.plumes([f.slice(5, 7), f.slice(6, 8), f.slice(7)], { w: 1.2 });
    for (const k of [0.2, 0.4, 0.6, 0.8]) meche(p, c, [melanger(t(0.96, 0.5), t(1.2, 0.5), k), melanger(t(0.98, 0.76), t(1.24, 0.76), k), melanger([x + demi + 2, y + 10], [x + demi + l * 0.34, y + 8], k), melanger([x + demi + l * 0.14, y + 44], [x + demi + l * 0.32, y + 42], k)], 0.9);
  }
}

/** Taches et marques posées sur la chevelure. */
export const tempe = (c: Corps): Point => c.t(0.62, 0.32);

export function tempeRase(p: Pinceau, c: Corps): void {
  const { m, t } = c;
  const f: Point[] = [t(0.5, 0.21), t(0.74, 0.17), t(0.95, 0.25), t(0.97, 0.38), t(0.84, 0.45), t(0.72, 0.42), t(0.62, 0.3)];
  p.reserve(f);
  for (const [c1, o1] of m.peau.couches) p.lavis(f, c1, o1, { jit: 0.3, dx: 0, dy: 0 });
  p.plume([...f, f[0]!], { w: 1 });
  p.semis(...t(0.77, 0.3), m.w * 0.15, m.h * 0.08, 24, 0.55, m.cheveux.trait, 0.8);
}

export function racinesClaires(p: Pinceau, c: Corps): void {
  const k = new Calotte(c, 1);
  for (let i = 0; i < 24; i++) {
    const s = 0.03 + i * 0.031;
    p.plume([k.p(s, 0), k.p(s + 0.02, 0.16), k.p(s + 0.05, 0.27 + p.hasard(0.07))], { w: 1.5, c: "#d6bf8a", o: 0.92, taper: 0.1 });
  }
}

export function epingles(p: Pinceau, c: Corps): void {
  const k = new Calotte(c, 1);
  for (const [s, r] of [[0.62, 0.35], [0.7, 0.55], [0.79, 0.4]] as const) {
    const [x, y] = k.p(s, r);
    p.plume([[x - 8, y - 5], [x + 6, y + 3]], { w: 1.8, taper: 0.5 });
    p.plume(ellipse(x - 9, y - 5.6, 1.8, 1.8, 8), { w: 0.9, jit: 0.1 });
  }
}

const festons = (B: readonly Point[], n: number, r: number): Point[] =>
  Array.from({ length: n * 2 + 1 }, (_, i) => {
    const s = i / (n * 2);
    const [x, y] = le_long(B, s);
    const a = le_long(B, Math.max(0, s - 0.02));
    const b = le_long(B, Math.min(1, s + 0.02));
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const e = i % 2 ? r : -r * 0.25;
    return [x + ((b[1] - a[1]) / l) * e, y - ((b[0] - a[0]) / l) * e] as const;
  });
const epis = (B: readonly Point[], haut: (i: number) => number): Point[] => {
  const n = 12;
  return Array.from({ length: n * 2 + 1 }, (_, i) => {
    const s = i / (n * 2);
    const [x, y] = le_long(B, s);
    const a = le_long(B, Math.max(0, s - 0.02));
    const b = le_long(B, Math.min(1, s + 0.02));
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const e = i % 2 && i > 2 && i < n * 2 - 2 ? haut(i) : 0;
    return [x + ((b[1] - a[1]) / l) * e + (e ? 3 : 0), y - ((b[0] - a[0]) / l) * e] as const;
  });
};

function boucler(p: Pinceau, c: Corps, k: Calotte, coupe: Coupe): void {
  const spire = ([x, y]: Point, r: number, i: number) => {
    const a0 = i * 2.4;
    const pts: Point[] = Array.from({ length: 8 }, (_, j) => {
      const q = r * (1 - j * 0.1);
      return [x + Math.cos(a0 + j * 0.8) * q, y + Math.sin(a0 + j * 0.8) * q * 0.9] as const;
    });
    p.plume(pts, { w: 1, c: c.m.cheveux.trait, o: 0.85, jit: 0.25, taper: 0.2 });
  };
  let i = 0;
  for (const r of [0.12, 0.45, 0.78]) for (let s = 0.05 + (i % 2) * 0.03; s < 0.98; s += 0.105) spire(k.p(s, r), 4.1, i++);
  if (coupe === "court" || coupe === "bataille" || coupe === "longs") for (const s of [0.1, 0.22, 0.34, 0.46]) spire(k.p(s, -0.12), 3.6, i++);
}

function tissuSurTete(p: Pinceau, c: Corps, teinte: string): void {
  const { t } = c;
  const k = new Calotte(c, 3);
  // quelques cheveux à la tempe et sur le front
  const f: Point[] = [t(0.56, 0.3), t(0.72, 0.3), t(0.8, 0.46), t(0.78, 0.6), t(0.7, 0.55), t(0.66, 0.42)];
  remplir(p, c, f);
  meche(p, c, [t(0.62, 0.3), t(0.72, 0.42), t(0.75, 0.57)]);
  meche(p, c, [t(0.68, 0.3), t(0.76, 0.42), t(0.78, 0.54)]);
  const bas: Point[] = [k.p(0, 0.05), k.p(0.12, 0.02), t(-0.35, 0.19), t(0.05, 0.185), t(0.42, 0.215), t(0.72, 0.31), t(0.94, 0.42), t(1.04, 0.54)];
  const forme = [...bas, ...k.B.slice(0, 9).reverse()];
  // pans du nœud
  const n = t(1.12, 0.52);
  const pans: Point[][] = [[n, [n[0] + 9, n[1] + 8], [n[0] + 13, n[1] + 27], [n[0] + 4, n[1] + 22], [n[0] - 1, n[1] + 8]], [n, [n[0] + 4, n[1] + 14], [n[0] - 1, n[1] + 32], [n[0] - 8, n[1] + 24], [n[0] - 5, n[1] + 8]]];
  for (const q of pans) {
    p.reserve(q);
    p.lavis(q, teinte, 0.5, { jit: 0.6 });
    p.plume([...q, q[0]!], { w: 1.1 });
  }
  p.reserve(forme);
  p.lavis(forme, teinte, 0.42);
  p.lavis([k.p(0.5, 0.95), k.p(0.8, 0.98), t(1.04, 0.52), t(0.8, 0.36), t(0.6, 0.2)], teinte, 0.24);
  p.plume(k.B.slice(0, 9), { w: 1.5 });
  p.plume([...bas, n], { w: 1.4 });
  for (const r of [0.22, 0.48, 0.74]) p.plume([k.p(0.1 + r * 0.06, r), k.p(0.4, r * 1.02), k.p(0.7, r), melanger(k.p(0.92, r), n, 0.4)], { w: 0.8, o: 0.6 });
  p.reserve(ellipse(...n, 4.6, 5, 8).slice(0, 8));
  p.lavis(ellipse(...n, 4.6, 5, 8), teinte, 0.6, { jit: 0.3 });
  p.plume(ellipse(...n, 4.6, 5, 9), { w: 1.2 });
}

export function chapeau(p: Pinceau, c: Corps, ch: Chapeau, tissu: string): void {
  const { m, t } = c;
  p.couche("couvre-chef");
  if (ch === "foulard") return tissuSurTete(p, c, tissu);
  if (ch === "calotte") {
    const f: Point[] = [t(-0.92, 0.27), t(-0.96, 0.1), t(-0.66, -0.06), t(0, -0.13), t(0.62, -0.09), t(1.04, 0.05), t(1.18, 0.26), t(1.12, 0.4), t(0.7, 0.3), t(0.2, 0.21), t(-0.4, 0.205)];
    p.reserve(f);
    p.lavis(f, "#5a3a26", 0.58);
    p.lavis([t(0.5, -0.05), t(1, 0.08), t(1.14, 0.36), t(0.76, 0.28), t(0.62, 0.1)], ENCRE, 0.24);
    p.plume([...f.slice(0, 8)], { w: 1.7 });
    const bas: Point[] = [t(-0.92, 0.27), t(-0.4, 0.205), t(0.2, 0.21), t(0.7, 0.3), t(1.12, 0.41)];
    p.plume(bas, { w: 1.8 });
    p.plume(bas.map(([x, y]) => [x, y - 6] as const), { w: 0.9, o: 0.8 });
    p.plume([t(-0.1, -0.125), t(-0.25, 0.02), t(-0.3, 0.15)], { w: 1 });
    p.plume([t(0.3, -0.12), t(0.52, 0.04), t(0.56, 0.2)], { w: 1 });
    for (const s of [0.1, 0.25, 0.4, 0.55, 0.7, 0.85]) { const [x, y] = le_long(bas, s); p.point(x, y - 3, 1); }
    // jugulaire
    p.plume([t(0.72, 0.31), t(0.72, 0.6), t(0.5, 0.88), t(0.12, 1.01)], { w: 1.5 });
    return;
  }
  const paille = ch !== "feutre";
  const teinte = paille ? OCRE : "#5b4a3c";
  const op = paille ? 0.46 : 0.5;
  const y0 = 0.19;
  // Sur une tête large, le bord raccourcit : il doit tenir sur la feuille.
  const larg = Math.max(1.24, Math.min(paille ? 1.62 : 1.42, 70 / m.w));
  const aile = ellipse(...t(0.06, y0), m.w * larg, m.h * (paille ? 0.115 : 0.09), 16).slice(0, 16).map(([x, y]) => [x, y + (x - m.cx) * -0.05 + (paille ? 0 : ((x - m.cx) / m.w) ** 2 * 3)] as const);
  if (ch === "voile") {
    // voile relevé : il retombe derrière la nuque
    const v: Point[] = [t(0.5, 0.1), t(1.4, 0.16), t(1.5, 0.5), t(1.42, 0.9), t(1.16, 0.96), t(1.06, 0.6), t(0.9, 0.3)];
    p.lavis(v, GRIS, 0.24);
    p.plume([t(1.46, 0.2), t(1.52, 0.5), t(1.42, 0.92)], { w: 1 });
    for (const k of [0.25, 0.5, 0.75]) p.plume([melanger(t(0.9, 0.24), t(1.45, 0.2), k), melanger(t(1.06, 0.6), t(1.5, 0.52), k), melanger(t(1.14, 0.94), t(1.42, 0.9), k)], { w: 0.6, o: 0.55 });
  }
  p.reserve(aile);
  p.lavis(aile, teinte, op);
  p.lavis([aile[0]!, aile[1]!, aile[2]!, aile[3]!, aile[4]!, aile[5]!, aile[6]!, aile[7]!, aile[8]!, t(0, y0 + 0.03)], teinte, 0.24);
  p.plume([...aile, aile[0]!], { w: 1.6 });
  const corps: Point[] = paille
    ? [t(-0.86, y0 + 0.01), t(-0.84, 0.02), t(-0.6, -0.12), t(0, -0.155), t(0.62, -0.13), t(0.95, 0), t(1, y0 - 0.02), t(0.5, y0 + 0.045), t(-0.4, y0 + 0.05)]
    : [t(-0.88, y0 + 0.02), t(-0.94, 0.04), t(-0.66, -0.1), t(-0.1, -0.08), t(0.5, -0.13), t(0.98, -0.02), t(1.06, y0), t(0.5, y0 + 0.05), t(-0.4, y0 + 0.055)];
  p.reserve(corps);
  p.lavis(corps, teinte, op);
  p.lavis([t(0.4, -0.12), t(0.94, 0), t(1, y0), t(0.56, y0 + 0.03)], teinte, 0.24);
  p.plume(corps.slice(0, 7), { w: 1.6 });
  p.plume([corps[6]!, corps[7]!, corps[8]!, corps[0]!], { w: 1.2 });
  const ruban: Point[] = [t(-0.87, y0 - 0.055), t(-0.4, y0 - 0.02), t(0.5, y0 - 0.025), t(0.99, y0 - 0.08)];
  p.lavis([...ruban, t(1, y0 - 0.02), t(0.5, y0 + 0.045), t(-0.4, y0 + 0.05), t(-0.86, y0 + 0.01)], paille ? SIENNE : INDIGO, 0.42, { jit: 0.4 });
  p.plume(ruban, { w: 1 });
  if (paille) for (const s of [0, 1, 2, 3, 4, 5, 6]) p.plume([t(-0.66 + s * 0.24, -0.06 + (s % 2) * 0.02), t(-0.5 + s * 0.24, -0.04 + (s % 2) * 0.02)], { w: 0.7, o: 0.55 });
  if (paille) for (let i = 1; i < 16; i += 2) p.plume([melanger(aile[i]!, t(0.06, y0), 0.08), melanger(aile[i]!, t(0.06, y0), 0.24)], { w: 0.7, o: 0.55 });
  if (ch === "voile") {
    // voile ramassé au-dessus du bord
    const f = festons([t(-1.3, y0 + 0.01), t(-0.6, y0 + 0.055), t(0.3, y0 + 0.05), t(1.3, y0 - 0.03)], 9, -3);
    const g = [...f, t(1.2, y0 - 0.1), t(0.4, y0 - 0.03), t(-0.5, y0 - 0.02), t(-1.2, y0 - 0.06)];
    p.reserve(g, { o: 0.5 });
    p.lavis(g, GRIS, 0.34, { jit: 0.4 });
    p.plume(f, { w: 1 });
    for (const s of [0.15, 0.3, 0.45, 0.6, 0.75, 0.9]) { const [x, y] = le_long(f, s); p.plume([[x, y], [x + 2, y - 8]], { w: 0.6, o: 0.6 }); }
  }
}

/** Barbes : posées sur la peau, avant la bouche. */
export function barbe(p: Pinceau, c: Corps, farine = false): void {
  const { m, t } = c;
  const b = m.barbe;
  if (!b) return;
  p.couche("barbe");
  const vN = m.vNez;
  const vB = m.vBouche;
  const M = m.machoire;
  const L = m.mentonLong;
  const trait = (pts: Point[], w = 0.9, o = 0.75) => meche(p, c, pts, w, o);
  const op = m.cheveux.teinte[1] < 0.2 ? 1.6 : 1;
  if (b === "chaume") {
    p.lavis([t(0.72, 0.6), t(0.66 * M, 0.8), t(0.34 * M, 0.94), t(-0.2, 1.01 + L), t(-0.56, 0.93), t(-0.76, 0.78), t(-0.56, vB - 0.06), t(-0.22, vN + 0.03), t(0.24, vB - 0.06), t(0.46, 0.74)], GRIS, 0.26, { jit: 0.8 });
    p.semis(...t(0.06, vB + 0.1), m.w * 0.62, m.h * 0.07, 60, 0.5, m.cheveux.trait, 0.75);
    p.semis(...t(0.58, 0.73), m.w * 0.14, m.h * 0.09, 20, 0.5, m.cheveux.trait, 0.7);
    p.semis(...t(-0.24, (vN + vB) / 2 + 0.004), m.w * 0.3, m.h * 0.016, 20, 0.45, m.cheveux.trait, 0.7);
    return;
  }
  const moustache = (large: number, bas: number) => {
    const f: Point[] = [t(-0.23, vN + 0.018), t(-0.42, vN + 0.03), t(-0.27 - large * 0.85, vB - 0.02 + bas), t(-0.31 - large, vB + 0.028 + bas), t(-0.42, vB - 0.012), t(-0.24, vB - 0.022), t(-0.04, vB - 0.012), t(-0.1 + large * 1.15, vB + 0.028 + bas), t(-0.13 + large, vB - 0.028 + bas), t(0.02, vN + 0.025)];
    remplir(p, c, f, op);
    p.plume([...f.slice(0, 4)], { w: 1 });
    p.plume([f[0]!, f[9]!, f[8]!, f[7]!], { w: 1 });
    p.plume([f[3]!, f[4]!, f[5]!, f[6]!, f[7]!], { w: 0.9 });
    for (const s of [0.2, 0.45, 0.7]) {
      trait([melanger(f[0]!, f[5]!, 0.2 + s * 0.4), melanger(f[1]!, f[4]!, s), melanger(f[2]!, f[3]!, s)], 0.8);
      trait([melanger(f[0]!, f[5]!, 0.2 + s * 0.4), melanger(f[9]!, f[6]!, s), melanger(f[8]!, f[7]!, s)], 0.8);
    }
  };
  if (b === "moustache") return moustache(0.44, 0.012);
  if (b === "favoris") {
    const f: Point[] = [t(0.72, 0.42), t(0.8, 0.55), t(0.76, 0.7), t(0.6 * M, 0.83), t(0.42 * M, 0.84), t(0.46, 0.74), t(0.58, 0.62), t(0.64, 0.5)];
    remplir(p, c, f, op);
    if (m.cheveux.boucles) for (let i = 0; i < 9; i++) { const [x, y] = le_long([t(0.7, 0.48), t(0.68, 0.64), t(0.52 * M, 0.8)], i / 8); p.plume(ellipse(x + (i % 2 ? 2 : -2.4), y, 2.6, 2.4, 7).slice(i % 3), { w: 0.8, c: m.cheveux.trait }); }
    else for (let i = 0; i < 8; i++) trait([le_long([f[7]!, f[6]!, f[5]!, f[4]!], i / 7), melanger(le_long([f[7]!, f[6]!, f[5]!, f[4]!], i / 7), le_long([f[0]!, f[1]!, f[2]!, f[3]!], Math.min(1, i / 7 + 0.15)), 0.9)], 0.9);
    p.plume([f[7]!, f[6]!, f[5]!, f[4]!], { w: 0.8, o: 0.7 });
    return;
  }
  if (b === "bouc" || b === "pointe") {
    const l = b === "pointe" ? 0.24 : 0.09;
    const f: Point[] = [t(-0.46, vB + 0.055), t(-0.5, 0.97 + L), t(-0.36, 1.03 + L + l * 0.6), t(-0.27, 1.03 + L + l), t(-0.1, 1.02 + L + l * 0.55), t(0.08, 0.965 + L), t(0.02, vB + 0.055), t(-0.22, vB + 0.075)];
    remplir(p, c, f, op);
    p.plume(f.slice(0, 7), { w: 1.2 });
    for (const s of [0.12, 0.3, 0.5, 0.7, 0.88]) trait([melanger(f[0]!, f[6]!, s), melanger(f[1]!, f[5]!, s), melanger(f[3]!, melanger(f[2]!, f[4]!, s), 0.4)]);
    moustache(0.34, 0);
    return;
  }
  // Barbes pleines
  const l = { courte: 0.045, pleine: 0.16, naine: 0.62, tresses: 0.3, fourche: 0.52 }[b];
  const ampl = b === "naine" || b === "fourche" ? 1.12 : b === "tresses" ? 1.04 : 1;
  const joueP: Point[] = [t(0.74, 0.42), t(0.68, 0.54), t(0.56, 0.66), t(0.34, vB - 0.055), t(0.04, vN + 0.034), t(-0.23, vN + 0.016), t(-0.44, vN + 0.034), t(-0.62, vB - 0.05), t(-0.82, 0.72)];
  const bas: Point[] = {
    courte: [t(-0.82 * Math.max(1, M * 0.95), 0.82), t(-0.6 * Math.max(0.9, M), 0.97), t(-0.24, 1.02 + L + l), t(0.2, 1 + L + l * 0.8), t(0.62 * M, 0.88)],
    pleine: [t(-0.86, 0.84), t(-0.76, 1.02), t(-0.36, 1.06 + l), t(0.08, 1.05 + l), t(0.58, 0.98), t(0.8 * Math.max(1, M * 0.9), 0.8)],
    naine: [t(-0.98 * ampl, 0.86), t(-0.98, 1.1), t(-0.66, 1.1 + l * 0.65), t(-0.2, 1.04 + l), t(0.34, 1.1 + l * 0.7), t(0.8, 1.1), t(0.98, 0.84)],
    tresses: [t(-0.94, 0.86), t(-0.82, 1.08), t(-0.24, 1.04 + l * 0.72), t(0.36, 1.12), t(0.9, 0.84)],
    fourche: [t(-0.98, 0.86), t(-1, 1.1), t(-0.82, 1.08 + l), t(-0.42, 1.08 + l * 0.55), t(-0.16, 1.05 + l * 0.3), t(0.1, 1.08 + l * 0.55), t(0.52, 1.08 + l), t(0.86, 1.1), t(0.98, 0.84)],
  }[b];
  const oreilleBas = t(0.8, 0.62);
  const forme = [...joueP, ...bas, oreilleBas];
  remplir(p, c, forme, op);
  p.lavis([t(0.72, 0.6), t(0.4, 0.86), bas.at(-2)!, bas.at(-1)!, oreilleBas], m.cheveux.teinte[0], m.cheveux.teinte[1] * 0.4, { jit: 0.8 });
  p.plume([joueP.at(-1)!, ...bas, oreilleBas], { w: 1.5, jit: 0.5 });
  const src = joueP.slice(1);
  const nb = b === "courte" ? 13 : 16;
  for (let i = 0; i <= nb; i++) {
    const s = i / nb;
    const a = le_long(src, 1 - s);
    const z = le_long([joueP.at(-1)!, ...bas, oreilleBas], 0.06 + s * 0.88);
    const mil = melanger(a, z, 0.5);
    // Les poils contournent la bouche.
    const d: Point = [mil[0] + (z[0] - a[0]) * 0.1 + p.hasard(1.5), mil[1] + p.hasard(1.5)];
    if (Math.abs(a[0] - t(-0.2, 0)[0]) < m.w * 0.42) trait([[melanger(a, z, 0.42)[0], t(0, vB + 0.075)[1]], melanger(d, z, 0.35), melanger(d, z, 0.94)]);
    else trait([a, d, melanger(d, z, 0.94)]);
  }
  if (b === "tresses")
    for (const s of [-0.52, 0.1]) tresse(p, c, [t(s, 1.02), t(s - 0.04, 1.24), t(s + (s < 0 ? -0.02 : 0.03), 1.52)], m.w * 0.16, 6, OCRE);
  // La lèvre reste dégagée.
  const levre: Point[] = [t(-0.44, vB - 0.012), t(-0.2, vB - 0.02), t(0.06, vB - 0.012), t(0.02, vB + 0.045), t(-0.22, vB + 0.056), t(-0.42, vB + 0.042)];
  p.reserve(levre, { o: 0.75 });
  for (const [c1, o1] of m.peau.couches) p.lavis(levre, c1, o1, { jit: 0.2, dx: 0, dy: 0 });
  moustache(b === "courte" ? 0.36 : 0.46, b === "courte" ? 0 : 0.03);
  if (farine) p.semis(...t(-0.1, 1.02), m.w * 0.6, m.h * 0.12, 40, 0.8, "#fbfaf4", 0.95);
}

