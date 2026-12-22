// Du graphe de salles au plan : chaque salle est posée à côté de celle dont elle dépend, reliée par un couloir.
// Rien ne se chevauche par construction ; en cas d'impasse, on recommence avec un autre tirage.
import type { Alea } from "../../core/alea";
import type { Case, Rect } from "../../core/donjon";

export interface Noeud {
  id: string;
  w: number;
  h: number;
  /** Salle dont elle dépend ; absent pour l'entrée. */
  parent?: string;
  largeur: number;
  /** Sur l'axe principal. */
  axe: boolean;
}
export interface Pose {
  rects: Map<string, Rect>;
  /** Couloir vers le parent, par salle, de la salle parente à la salle. */
  couloirs: Map<string, Case[]>;
  grille: Grille;
}

const N = 160;
const M = N / 2;
/** Occupation du plan : 0 libre, 1 salle, 2 couloir, 3 réservé devant l'entrée. */
export class Grille {
  private readonly t = new Uint8Array(N * N);
  private i(x: number, y: number) {
    return (y + M) * N + x + M;
  }
  dedans(x: number, y: number) {
    return x > -M + 2 && y > -M + 2 && x < M - 3 && y < M - 3;
  }
  lire(x: number, y: number) {
    return this.t[this.i(x, y)]!;
  }
  poser(cases: Iterable<Case>, v: number) {
    for (const [x, y] of cases) this.t[this.i(x, y)] = v;
  }
  libre(r: Rect, marge: number): boolean {
    for (let y = r.y - marge; y < r.y + r.h + marge; y++) for (let x = r.x - marge; x < r.x + r.w + marge; x++) if (!this.dedans(x, y) || this.lire(x, y)) return false;
    return true;
  }
  /** Cases libres, sans toucher une salle autre que celles aux bouts, ni un autre couloir. */
  passe(cases: Case[], bouts: Rect[]): boolean {
    // Les cases du couloir lui-même ne sont pas encore posées : elles se lisent libres.
    for (const [x, y] of cases) {
      if (!this.dedans(x, y) || this.lire(x, y)) return false;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (this.lire(x + i, y + j) && !bouts.some((r) => dansRect(r, x + i, y + j))) return false;
    }
    return true;
  }
}
export const dansRect = (r: Rect, x: number, y: number) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h;
export function* casesRect(r: Rect): Generator<Case> {
  for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) yield [x, y];
}

type Dir = 0 | 1 | 2 | 3; // nord, est, sud, ouest
const DX = [0, 1, 0, -1];
const DY = [-1, 0, 1, 0];

interface Essai {
  r: Rect;
  cases: Case[];
  dir: Dir;
}

/** Salle posée dans l'axe du couloir : tout droit. */
function droit(p: Rect, n: Noeud, dir: Dir, ecart: number, glisse: number): Essai {
  const L = n.largeur;
  const cases: Case[] = [];
  let r: Rect;
  if (dir === 0 || dir === 2) {
    const x = p.x + Math.round((p.w - n.w) / 2) + glisse;
    const y = dir === 0 ? p.y - ecart - n.h : p.y + p.h + ecart;
    r = { x, y, w: n.w, h: n.h };
    const [a, z] = [Math.max(p.x, x), Math.min(p.x + p.w, x + n.w)];
    const cx = Math.floor((a + z - L) / 2);
    if (z - a < L) return { r, cases, dir };
    const y0 = dir === 0 ? y + n.h : p.y + p.h;
    for (let k = 0; k < ecart; k++) for (let l = 0; l < L; l++) cases.push([cx + l, y0 + k]);
  } else {
    const y = p.y + Math.round((p.h - n.h) / 2) + glisse;
    const x = dir === 1 ? p.x + p.w + ecart : p.x - ecart - n.w;
    r = { x, y, w: n.w, h: n.h };
    const [a, z] = [Math.max(p.y, y), Math.min(p.y + p.h, y + n.h)];
    const cy = Math.floor((a + z - L) / 2);
    if (z - a < L) return { r, cases, dir };
    const x0 = dir === 1 ? p.x + p.w : x + n.w;
    for (let k = 0; k < ecart; k++) for (let l = 0; l < L; l++) cases.push([x0 + k, cy + l]);
  }
  return { r, cases, dir };
}

/** Couloir en équerre : on sort par `dir`, on tourne, on entre par le côté. */
function equerre(p: Rect, n: Noeud, dir: Dir, tourne: Dir, a: number, b: number): Essai {
  const L = n.largeur;
  // Tracé en repère local : l'axe u suit dir, l'axe v suit tourne.
  const vertical = dir === 0 || dir === 2;
  const su = vertical ? DY[dir]! : DX[dir]!;
  const sv = vertical ? DX[tourne]! : DY[tourne]!;
  const cx = p.x + Math.floor((p.w - L) / 2);
  const cy = p.y + Math.floor((p.h - L) / 2);
  const cases: Case[] = [];
  const add = (u: number, v: number) => {
    // u : distance depuis le bord de la salle parente ; v : distance depuis l'axe du couloir.
    for (let l = 0; l < L; l++) {
      if (vertical) {
        const y = su < 0 ? p.y - 1 - u : p.y + p.h + u;
        cases.push([cx + l + sv * v, y]);
      } else {
        const x = su < 0 ? p.x - 1 - u : p.x + p.w + u;
        cases.push([x, cy + l + sv * v]);
      }
    }
  };
  for (let u = 0; u < a; u++) add(u, 0);
  // Coude et seconde branche : L cases d'épaisseur dans le sens de u.
  const rang = new Set<string>();
  for (let k = 0; k < L; k++) for (let v = 0; v <= b; v++) for (let l = 0; l < L; l++) rang.add(`${a + k}|${sv > 0 ? v + l : v - l + (L - 1)}`);
  for (const t of rang) {
    const [u, v] = t.split("|").map(Number) as [number, number];
    if (vertical) cases.push([sv > 0 ? cx + v : cx + L - 1 - v, su < 0 ? p.y - 1 - u : p.y + p.h + u]);
    else cases.push([su < 0 ? p.x - 1 - u : p.x + p.w + u, sv > 0 ? cy + v : cy + L - 1 - v]);
  }
  const xs = cases.map((c) => c[0]);
  const ys = cases.map((c) => c[1]);
  // La salle s'accroche au bout de la seconde branche, centrée sur elle.
  const r: Rect = vertical
    ? { x: sv > 0 ? Math.max(...xs) + 1 : Math.min(...xs) - n.w, y: (su < 0 ? Math.min(...ys) : Math.max(...ys) - L + 1) - Math.floor((n.h - L) / 2), w: n.w, h: n.h }
    : { x: (su < 0 ? Math.min(...xs) : Math.max(...xs) - L + 1) - Math.floor((n.w - L) / 2), y: sv > 0 ? Math.max(...ys) + 1 : Math.min(...ys) - n.h, w: n.w, h: n.h };
  return { r, cases, dir: tourne };
}

export interface OptionsPose {
  /** Axe tout droit (tombeau, temple, mine) ou au gré du terrain. */
  droit: boolean;
}

/** Pose toutes les salles, dans l'ordre donné (une salle après sa salle parente). undefined : impasse. */
function essayer(noeuds: Noeud[], alea: Alea, o: OptionsPose, desserrer: number): Pose | undefined {
  const g = new Grille();
  const rects = new Map<string, Rect>();
  const couloirs = new Map<string, Case[]>();
  const dirs = new Map<string, Dir>();
  let boite = { x0: 0, y0: 0, x1: 0, y1: 0 };
  const etendre = (b: typeof boite, r: Rect) => ({ x0: Math.min(b.x0, r.x), y0: Math.min(b.y0, r.y), x1: Math.max(b.x1, r.x + r.w), y1: Math.max(b.y1, r.y + r.h) });
  for (const n of noeuds) {
    if (!n.parent) {
      const r = { x: -Math.floor(n.w / 2), y: -n.h, w: n.w, h: n.h };
      g.poser(casesRect(r), 1);
      // Rien devant la porte d'entrée, jusqu'au bord du plan : ni salle, ni couloir, ni passage caché.
      g.poser(casesRect({ x: r.x + Math.floor(r.w / 2) - 1, y: 0, w: 3, h: M - 4 }), 3);
      rects.set(n.id, r);
      dirs.set(n.id, 0);
      boite = { x0: r.x, y0: r.y, x1: r.x + r.w, y1: r.y + r.h };
      continue;
    }
    const p = rects.get(n.parent)!;
    const venu = dirs.get(n.parent)!;
    let mieux: { e: Essai; cout: number } | undefined;
    const juger = (e: Essai, base: number) => {
      if (!e.cases.length || (e.r.y + e.r.h > 1 && desserrer < 2)) return; // rien sous le seuil : l'entrée reste en bas du plan
      if (!g.libre(e.r, 1) || !g.passe(e.cases, [p, e.r])) return;
      const b = etendre(boite, e.r);
      const [w, h] = [b.x1 - b.x0, b.y1 - b.y0];
      // Page plus haute que large ; le plan le plus ramassé gagne.
      const cout = base + Math.max(w * 1.12, h) * 1.4 + (w + h) * 0.5 + alea.suivant() * (7 + desserrer * 15);
      if (!mieux || cout < mieux.cout) mieux = { e, cout };
    };
    for (const dir of [0, 1, 2, 3] as Dir[]) {
      if (dir === ((venu + 2) % 4) && n.axe) continue;
      const devie = n.axe ? (o.droit ? (dir === 0 ? 0 : 60) : dir === venu ? 5 : 0) : o.droit && dir === 0 ? 14 : 0;
      for (const ecart of [2, 3, 4, 5 + desserrer]) for (const glisse of n.axe && o.droit ? [0] : [0, -1, 1, -2, 2]) juger(droit(p, n, dir, ecart, glisse), devie + ecart * 1.5);
      for (const t of [(dir + 1) % 4, (dir + 3) % 4] as Dir[])
        for (const a of [1, 2, 3 + desserrer]) for (const bb of [2, 4, 6 + desserrer]) juger(equerre(p, n, dir, t, a, bb), devie + 6 + (a + bb) * 1.2);
    }
    if (!mieux) return undefined;
    const { e } = mieux as { e: Essai };
    g.poser(casesRect(e.r), 1);
    g.poser(e.cases, 2);
    rects.set(n.id, e.r);
    couloirs.set(n.id, e.cases);
    dirs.set(n.id, e.dir);
    boite = etendre(boite, e.r);
  }
  return { rects, couloirs, grille: g };
}

/** undefined après 16 essais : ce graphe ne se pose pas, il faut en tirer un autre. */
export function poser(noeuds: Noeud[], alea: Alea, o: OptionsPose): Pose | undefined {
  let mieux: { p: Pose; note: number } | undefined;
  // On garde le plus ramassé de quelques essais.
  for (let k = 0; k < 16; k++) {
    const p = essayer(noeuds, alea.derive(`pose-${k}`), o, Math.floor(k / 4));
    if (!p) continue;
    const r = [...p.rects.values()];
    const w = Math.max(...r.map((q) => q.x + q.w)) - Math.min(...r.map((q) => q.x));
    const h = Math.max(...r.map((q) => q.y + q.h)) - Math.min(...r.map((q) => q.y));
    const note = Math.max(w * 1.12, h);
    if (!mieux || note < mieux.note) mieux = { p, note };
    if (k >= 3) break;
  }
  return mieux?.p;
}

/** Plus court couloir libre entre deux salles, pour les boucles et les passages secrets. */
export function relier(g: Grille, a: Rect, b: Rect, max: number): Case[] | undefined {
  const cle = (x: number, y: number) => (y + M) * N + x + M;
  const avant = new Map<number, number>();
  let front: Case[] = [];
  // Départ : cases contre un mur de A, hors des angles.
  const contre = (r: Rect): Case[] => {
    const l: Case[] = [];
    for (let x = r.x + 1; x < r.x + r.w - 1; x++) l.push([x, r.y - 1], [x, r.y + r.h]);
    for (let y = r.y + 1; y < r.y + r.h - 1; y++) l.push([r.x - 1, y], [r.x + r.w, y]);
    return l;
  };
  const but = new Set(contre(b).map(([x, y]) => cle(x, y)));
  const libre = (x: number, y: number) => {
    if (!g.dedans(x, y) || g.lire(x, y)) return false;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (g.lire(x + i, y + j) && !dansRect(a, x + i, y + j) && !dansRect(b, x + i, y + j)) return false;
    return true;
  };
  for (const [x, y] of contre(a)) if (libre(x, y) && !avant.has(cle(x, y))) avant.set(cle(x, y), -1), front.push([x, y]);
  for (let d = 0; d < max && front.length; d++) {
    for (const [x, y] of front)
      if (but.has(cle(x, y))) {
        const out: Case[] = [];
        for (let k = cle(x, y); k !== -1; k = avant.get(k)!) out.push([(k % N) - M, Math.floor(k / N) - M]);
        return out.reverse();
      }
    const suite: Case[] = [];
    for (const [x, y] of front)
      for (let i = 0; i < 4; i++) {
        const [X, Y] = [x + DX[i]!, y + DY[i]!];
        if (avant.has(cle(X, Y)) || !libre(X, Y)) continue;
        avant.set(cle(X, Y), cle(x, y));
        suite.push([X, Y]);
      }
    front = suite;
  }
  return undefined;
}
