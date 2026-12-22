// Chaîne de Markov sur les lettres, d'ordre 3 avec repli sur l'ordre 2.
import type { Alea } from "../../core/alea";

const DEBUT = "^";
const FIN = "$";

export interface Chaine {
  /** Suites observées après chaque contexte de 3 puis 2 lettres (répétées : c'est ce qui donne les poids). */
  suites: Map<string, string[]>;
  sources: Set<string>;
  min: number;
  max: number;
}

/** Les mots peuvent être répétés dans la liste pour peser plus lourd (accent régional). */
export function entrainer(mots: readonly string[]): Chaine {
  const suites = new Map<string, string[]>();
  const noter = (cle: string, lettre: string) => {
    const l = suites.get(cle);
    if (l) l.push(lettre);
    else suites.set(cle, [lettre]);
  };
  for (const mot of mots) {
    const m = DEBUT.repeat(3) + mot.toLowerCase() + FIN;
    for (let i = 3; i < m.length; i++) {
      noter(m.slice(i - 3, i), m[i]!);
      noter(m.slice(i - 2, i), m[i]!);
    }
  }
  const tailles = mots.map((m) => m.length);
  return { suites, sources: new Set(mots.map((m) => m.toLowerCase())), min: Math.min(...tailles), max: Math.max(...tailles) };
}

/** Un mot brut, ou undefined s'il ne se termine pas dans les tailles de la liste. */
export function tirerMot(c: Chaine, alea: Alea): string | undefined {
  let m = DEBUT.repeat(3);
  while (m.length <= c.max + 4) {
    const c3 = c.suites.get(m.slice(-3)) ?? [];
    // Un seul choix à l'ordre 3 recopie la liste : une fois sur deux, on se contente de deux lettres.
    const suite = c3.length === 0 || (new Set(c3).size === 1 && alea.suivant() < 0.5) ? c.suites.get(m.slice(-2)) : c3;
    if (!suite) return undefined;
    const l = alea.choisir(suite);
    if (l === FIN) {
      const mot = m.slice(3);
      return mot.length >= c.min ? mot : undefined;
    }
    m += l;
  }
  return undefined;
}

/** Nombre de lettres à changer pour passer de a à b. */
export function distance(a: string, b: string): number {
  let ligne = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const n = [i];
    for (let j = 1; j <= b.length; j++) n[j] = Math.min(n[j - 1]! + 1, ligne[j]! + 1, ligne[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
    ligne = n;
  }
  return ligne[b.length]!;
}
