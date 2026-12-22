// Petits outils partagés par les générateurs du lot D3.
import type { Alea } from "../core/alea";
import { empreinte } from "./pnj/generer";

export const capitale = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

export function peser<T>(alea: Alea, l: readonly T[], poids: (x: T) => number): T {
  const p = l.map((x) => Math.max(0, poids(x)));
  let r = alea.suivant() * p.reduce((a, b) => a + b, 0);
  for (let i = 0; i < l.length; i++) if ((r -= p[i]!) < 0) return l[i]!;
  return l[l.length - 1]!;
}

export function melanger<T>(alea: Alea, l: readonly T[]): T[] {
  const r = [...l];
  for (let i = r.length - 1; i > 0; i--) {
    const j = alea.entier(0, i);
    [r[i], r[j]] = [r[j]!, r[i]!];
  }
  return r;
}

/** Identifiant stable d'un lien ou d'une case posé par une page générée. */
export const cleDe = (mondeId: string, graine: string, sorte: "c" | "l", regle: string): string => `${sorte}-${empreinte(mondeId, graine)}-${regle}`;
