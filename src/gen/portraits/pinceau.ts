// Pinceau des portraits : il pose des couches de lavis, de réserve et de plume, dans l'ordre du peintre.
// Chaque couche a sa propre graine : ajouter un détail ne fait pas trembler le reste du dessin.
import { catmull, ellipse, Main, type OptionsPlume, type Point } from "../../ui/svg/plume";

export type { Point };
export { catmull, ellipse };

export const ENCRE = "#3a2c22";
export const PAPIER = "#f2f2ec";
export const SIENNE = "#a4542f";
export const INDIGO = "#33415e";
export const VESSIE = "#6f7f2c";
export const OCRE = "#c99a3c";
/** Réservée au MJ : aucun vêtement, aucune peau ne la prend. */
export const GARANCE = "#a8274a";
export const GRIS = "#6d6a66";
/** Rouge des vêtements : une laque brune, pour ne pas se confondre avec la garance du MJ. */
export const LAQUE = "#8a3f33";
export const FER = "#5f6670";

export interface Trace {
  d: string;
  c: string;
  /** Opacité. */
  o?: number;
}

/** Traces de même nature posées ensemble. Un groupe de lavis passe d'un bloc dans un filtre. */
export interface Couche {
  nom: string;
  sorte: "lavis" | "plume" | "reserve";
  traces: Trace[];
}

const n1 = (v: number) => (Math.round(v * 10) / 10).toString();
const chemin = (pts: readonly Point[], ferme = true) => "M" + pts.map(([x, y]) => `${n1(x)},${n1(y)}`).join(" L") + (ferme ? "Z" : "");

/** « 10,20 30,40 » : les croquis s'écrivent plus vite ainsi. */
export const lire = (s: string): Point[] => s.trim().split(/\s+/).map((p) => p.split(",").map(Number) as unknown as Point);

export class Pinceau {
  readonly couches: Couche[] = [];
  /** Encre du trait : garance pour un détail réservé au MJ. */
  encre = ENCRE;
  /** Repère courant : les croquis de marge se dessinent dans leur propre boîte. */
  private repere: (p: Point) => Point = (p) => p;
  private echelle = 1;
  private main: Main;
  private nom = "";

  constructor(private readonly graine: string) {
    this.main = new Main(graine);
  }

  /** Ouvre une couche nommée, avec sa propre graine. */
  couche(nom: string): this {
    this.nom = nom;
    this.main = new Main(`${this.graine}/${nom}`);
    return this;
  }

  /** Dessine `f` dans un repère décalé, réduit ou retourné. */
  dans(r: { x: number; y: number; k?: number; miroir?: number }, f: () => void): void {
    const avant = [this.repere, this.echelle] as const;
    const k = r.k ?? 1;
    this.repere = ([x, y]) => avant[0]([r.x + (r.miroir === undefined ? x : r.miroir - x) * k, r.y + y * k]);
    this.echelle = avant[1] * k;
    f();
    [this.repere, this.echelle] = avant;
  }

  /** Position sur la feuille d'un point du repère courant. */
  sur(p: Point): Point {
    return this.repere(p);
  }

  private poser(sorte: Couche["sorte"], t: Trace): void {
    const der = this.couches.at(-1);
    if (der && der.nom === this.nom && der.sorte === sorte) der.traces.push(t);
    else this.couches.push({ nom: this.nom, sorte, traces: [t] });
  }

  lavis(pts: readonly Point[], c: string, o = 0.35, { dx = 1.5, dy = 1, jit = 1 }: { dx?: number; dy?: number; jit?: number } = {}): void {
    this.poser("lavis", { d: this.main.lavis(pts.map(this.repere), { jit: jit * this.echelle, dx: dx * this.echelle, dy: dy * this.echelle }), c, o });
  }

  /** Papier laissé blanc : cache ce qui passe derrière. `droit` : sans lissage. */
  reserve(pts: readonly Point[], { droit = false, c = PAPIER, o }: { droit?: boolean; c?: string; o?: number } = {}): void {
    const p = pts.map(this.repere);
    this.poser("reserve", { d: chemin(droit ? p : catmull(p, 5, true)), c, ...(o ? { o } : {}) });
  }

  plume(pts: readonly Point[], { w = 1.2, jit = 0.35, taper = 0.35, c = this.encre, o }: OptionsPlume & { c?: string; o?: number } = {}): void {
    const k = Math.max(0.75, this.echelle);
    this.poser("plume", { d: this.main.plume(pts.map(this.repere), { w: w * k, jit: jit * this.echelle, taper }), c, ...(o ? { o } : {}) });
  }

  plumes(lignes: readonly (readonly Point[])[], o?: Parameters<Pinceau["plume"]>[1]): void {
    for (const l of lignes) this.plume(l, o);
  }

  /** Côtés droits, tracés un par un. */
  droites(pts: readonly Point[], o: Parameters<Pinceau["plume"]>[1] = {}, ferme = false): void {
    const p = ferme ? [...pts, pts[0]!] : pts;
    for (let i = 1; i < p.length; i++) this.plume([p[i - 1]!, p[i]!], { taper: 0.6, ...o });
  }

  /** Aplat d'encre (pupille, fer d'une clé). */
  plein(pts: readonly Point[], { c = this.encre, o, droit = false }: { c?: string; o?: number; droit?: boolean } = {}): void {
    const p = pts.map(this.repere);
    this.poser("plume", { d: chemin(droit ? p : catmull(p, 4, true)), c, ...(o ? { o } : {}) });
  }

  point(cx: number, cy: number, r: number, c = this.encre, o?: number): void {
    this.plein(ellipse(cx, cy, r, r, 6).slice(0, 6), { c, o });
  }

  /** Points semés dans une ellipse (chaume, sciure, farine). */
  semis(cx: number, cy: number, rx: number, ry: number, n: number, r = 0.6, c = this.encre, o = 0.75): void {
    let d = "";
    for (let i = 0; i < n; i++) {
      const a = (this.main.decalage(1) + 1) * Math.PI;
      const k = Math.sqrt((this.main.decalage(1) + 1) / 2);
      const [x, y] = this.repere([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
      const t = r * this.echelle * (0.8 + this.main.decalage(0.35));
      d += `M${n1(x - t)},${n1(y)} L${n1(x)},${n1(y - t)} L${n1(x + t)},${n1(y)} L${n1(x)},${n1(y + t)}Z`;
    }
    this.poser("plume", { d, c, o });
  }

  /** Décalage propre à la couche, dans [-a, a]. */
  hasard(a: number): number {
    return this.main.decalage(a);
  }
}

export const melanger = (a: Point, b: Point, t: number): Point => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
/** Point à la fraction t d'une ligne brisée. */
export function le_long(pts: readonly Point[], t: number): Point {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1]! + Math.hypot(pts[i]![0] - pts[i - 1]![0], pts[i]![1] - pts[i - 1]![1]));
  const s = t * L.at(-1)!;
  const i = Math.max(1, L.findIndex((l) => l >= s));
  return melanger(pts[i - 1]!, pts[i]!, (s - L[i - 1]!) / (L[i]! - L[i - 1]! || 1));
}
