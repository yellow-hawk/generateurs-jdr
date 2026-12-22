// Contrôle : quelle part d'un détail du buste reste à l'air libre dans le dessin fini ? Sert aux tests.
// Un point du détail est caché s'il tombe dans une réserve posée après lui, sous un croquis de marge ou dans le bas effacé.
import type { Portrait } from "./dessiner";
import type { Point } from "./pinceau";

const lire = (d: string): Point[][] => d.split("M").filter(Boolean).map((s) => [...s.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])] as const));
interface Forme { f: Point[]; x0: number; y0: number; x1: number; y1: number }
const cadrer = (f: Point[]): Forme => {
  const x = f.map((p) => p[0]);
  const y = f.map((p) => p[1]);
  return { f, x0: Math.min(...x), y0: Math.min(...y), x1: Math.max(...x), y1: Math.max(...y) };
};
const dedans = (x: number, y: number, { f, x0, y0, x1, y1 }: Forme): boolean => {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  let r = false;
  for (let i = 0, j = f.length - 1; i < f.length; j = i++) {
    const [xi, yi] = f[i]!;
    const [xj, yj] = f[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r;
  }
  return r;
};
/** Papier laissé libre autour des croquis (masques de ui/portraits/filtres.ts). */
const TROUS = [[193, 40, 27, 34], [193, 124, 27, 34], [193, 212, 34, 40]] as const;
const BAS = 226;

/** Part visible du détail `id`, de 0 à 1 ; undefined s'il n'a pas de couche. */
export function partVisible(p: Portrait, id: string): number | undefined {
  const toutes = [...p.figure, ...p.marge];
  const i = toutes.map((c) => c.nom).lastIndexOf(`detail:${id}`);
  if (i < 0) return undefined;
  const caches = toutes.slice(i + 1).filter((c) => c.sorte === "reserve").flatMap((c) => c.traces.filter((t) => (t.o ?? 1) > 0.5).flatMap((t) => lire(t.d).map(cadrer)));
  const points = toutes.filter((c) => c.nom === `detail:${id}` && c.sorte !== "reserve").flatMap((c) => c.traces.flatMap((t) => lire(t.d).flat())).filter((_, k) => k % 5 === 0);
  if (!points.length) return undefined;
  const vus = points.filter(([x, y]) => x > -6 && y > -6 && y < BAS && !p.reserves.some((r) => { const [cx, cy, rx, ry] = TROUS[r]!; return ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1; }) && !caches.some((f) => dedans(x, y, f)));
  return vus.length / points.length;
}
