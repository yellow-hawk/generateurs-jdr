// Main du dessinateur : trait de plume, lavis, hachures (portage de ink.py, passation §2).
// Tout dépend d'une graine : même graine, même dessin.
import { type Alea, creerAlea } from "../../core/alea";

export type Point = readonly [number, number];

const f = (v: number): string => (Math.round(v * 10) / 10).toString();

/** Lissage Catmull-Rom : n pas entre deux points. */
export function catmull(pts: Point[], n = 6, ferme = false): Point[] {
  if (pts.length < 3) {
    const [x0, y0] = pts[0]!;
    const [x1, y1] = pts[pts.length - 1]!;
    return Array.from({ length: n * 2 + 1 }, (_, i) => {
      const t = i / (n * 2);
      return [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t] as const;
    });
  }
  const P = ferme ? [pts[pts.length - 1]!, ...pts, pts[0]!, pts[1]!] : [pts[0]!, ...pts, pts[pts.length - 1]!];
  const out: Point[] = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1]!, P[i]!, P[i + 1]!, P[i + 2]!];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const c = (a: number, b: number, cc: number, d: number) =>
        0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t2 + (-a + 3 * b - 3 * cc + d) * t3);
      out.push([c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  if (!ferme) out.push(P[P.length - 2]!);
  return out;
}

export interface OptionsPlume {
  /** Largeur : contour 1.5, détails 0.7 à 1.1, murs 2.6. */
  w?: number;
  /** Tremblement des points (±px). */
  jit?: number;
  /** Bouts émoussés : 0 pointu, 1 pas d'affinement. */
  taper?: number;
}

export interface OptionsLavis {
  jit?: number;
  dx?: number;
  dy?: number;
}

export class Main {
  private r: Alea;
  constructor(graine: string) {
    this.r = creerAlea(graine);
  }

  private tremble(pts: Point[], a: number): Point[] {
    return pts.map(([x, y]) => [x + this.r.entre(-a, a), y + this.r.entre(-a, a)] as const);
  }

  /** Trait de plume : polygone rempli qui gonfle au milieu et ondule (renvoie l'attribut d). */
  plume(pts: Point[], { w = 1.3, jit = 0.7, taper = 0.35 }: OptionsPlume = {}): string {
    const d = catmull(this.tremble(pts, jit), 5);
    if (d.length < 2) return "";
    const L = [0];
    for (let i = 1; i < d.length; i++) L.push(L[i - 1]! + Math.hypot(d[i]![0] - d[i - 1]![0], d[i]![1] - d[i - 1]![1]));
    const tot = L[L.length - 1] || 1;
    const phase = this.r.entre(0, 6);
    const gauche: Point[] = [];
    const droite: Point[] = [];
    d.forEach(([x, y], i) => {
      const a = d[Math.max(i - 1, 0)]!;
      const b = d[Math.min(i + 1, d.length - 1)]!;
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const n = Math.hypot(dx, dy) || 1;
      const nx = -dy / n;
      const ny = dx / n;
      const t = L[i]! / tot;
      const larg = w * (taper + (1 - taper) * Math.sqrt(Math.sin(Math.PI * t))) * (1 + 0.18 * Math.sin(phase + L[i]! / 9));
      gauche.push([x + (nx * larg) / 2, y + (ny * larg) / 2]);
      droite.push([x - (nx * larg) / 2, y - (ny * larg) / 2]);
    });
    const poly = [...gauche, ...droite.reverse()];
    return "M" + poly.map(([x, y]) => `${f(x)},${f(y)}`).join(" L") + "Z";
  }

  /** Trait en tirets (trajets, liens proposés) : morceaux de 9 px séparés de 6 px. */
  plumeTirets(a: Point, b: Point, opts: OptionsPlume = {}, trait = 9, blanc = 6): string[] {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const out: string[] = [];
    for (let s = 0; s < long; s += trait + blanc) {
      const e = Math.min(s + trait, long);
      const p = (k: number): Point => [a[0] + ((b[0] - a[0]) * k) / long, a[1] + ((b[1] - a[1]) * k) / long];
      out.push(this.plume([p(s), p(e)], { taper: 0.3, ...opts }));
    }
    return out;
  }

  /** Lavis : forme fermée, lissée, décalée de dx/dy pour déborder du trait. */
  lavis(pts: Point[], { jit = 2, dx = 0, dy = 0 }: OptionsLavis = {}): string {
    const d = catmull(this.tremble(pts, jit), 5, true);
    return "M" + d.map(([x, y]) => `${f(x + dx)},${f(y + dy)}`).join(" L") + "Z";
  }

  /** Décalage aléatoire dans [-a, a] (pour faire varier un tracé selon la graine). */
  decalage(a: number): number {
    return this.r.entre(-a, a);
  }

  /** Choix d'un des trois filtres de lavis, pour que deux lavis voisins ne se ressemblent pas. */
  filtre(): string {
    return `url(#${this.r.choisir(["lv1", "lv2", "lv3"])})`;
  }

  /** Hachures des zones jamais vues : inclinaison -0,45, écart 6 à 9 px ±30 %. */
  hachures(x0: number, y0: number, x1: number, y1: number, ecart = 7.5, pente = -0.45): string[] {
    const out: string[] = [];
    let x = x0;
    while (x < x1 + (y1 - y0) * Math.abs(pente)) {
      const L = this.r.entre(0.7, 1);
      const ya = y0 + this.r.entre(0, 4);
      const yb = y0 + (y1 - y0) * L;
      out.push(this.plume([[x, ya], [x + (yb - ya) * pente, yb]], { w: 0.9, jit: 0.4, taper: 0.2 }));
      x += ecart * this.r.entre(0.7, 1.35);
    }
    return out;
  }
}

/** Points d'une ellipse (pour les lavis ronds). */
export function ellipse(cx: number, cy: number, rx: number, ry: number, n = 10): Point[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as const;
  });
}
