// Budget de PX d'une rencontre, règles 2024 (SRD 5.2.1) : par personnage, selon le niveau et la difficulté.
// Aucun multiplicateur de nombre : les PX des créatures s'additionnent.
import type { Alea } from "../../core/alea";
import type { Difficulte, Groupe } from "../../core/donjon";
import { CREATURE, type Conduite, type Creature } from "./bestiaire";

/** PX par personnage, niveaux 1 à 10 : faible, modérée, élevée. */
export const BUDGET_PX: Record<number, [number, number, number]> = {
  1: [50, 75, 100], 2: [100, 150, 200], 3: [150, 225, 400], 4: [250, 375, 500], 5: [500, 750, 1100],
  6: [600, 1000, 1400], 7: [750, 1300, 1700], 8: [1000, 1700, 2100], 9: [1300, 2000, 2600], 10: [1600, 2300, 3100],
};
export const LIBELLE_DIFFICULTE: Record<Difficulte, string> = { faible: "faible", moderee: "modérée", elevee: "élevée" };

/** Niveau ramené à ce que couvrent les tables. */
export const niveauValide = (n: number): number => Math.min(10, Math.max(1, Math.round(n)));

export function budget(niveau: number, personnages: number, d: Difficulte): number {
  return BUDGET_PX[niveauValide(niveau)]![{ faible: 0, moderee: 1, elevee: 2 }[d]]! * personnages;
}

/** Budget du cran juste en dessous : au-delà, la rencontre mérite son nom. */
export const plancherDe = (niveau: number, personnages: number, d: Difficulte): number => (d === "faible" ? 0 : budget(niveau, personnages, d === "elevee" ? "moderee" : "faible"));

export const pxDe = (g: readonly Groupe[]): number => g.reduce((s, x) => s + CREATURE[x.id]!.px * x.n, 0);
export const nombreDe = (g: readonly Groupe[]): number => g.reduce((s, x) => s + x.n, 0);

/** À la portée du groupe : FP au plus égal au niveau. Au-delà, un seul coup peut tuer un personnage. */
export const aPortee = (c: Creature, niveau: number): boolean => c.fp <= niveauValide(niveau);

export interface Composition {
  budget: number;
  niveau: number;
  personnages: number;
  /** Créatures qui vivent ensemble. */
  membres: readonly string[];
  /** L'une d'elles doit en être, si le budget le permet. */
  chefs?: readonly string[];
  /** Taille maximale, en cases de passage. */
  passage?: number;
  /** Au-dessus de ce total : la difficulté annoncée est tenue. */
  plancher?: number;
  /** Créatures déjà rencontrées ici, et combien de fois : on préfère les autres. */
  vues?: ReadonlyMap<string, number>;
  /** Groupes déjà posés ici, à l'identique (voir `signatureDe`). */
  memes?: ReadonlySet<string>;
}

/** Largeur de passage qu'il faut à une créature, en cases. */
export const PASSAGE = { TP: 1, P: 1, M: 1, G: 2, TG: 3 } as const;

/** Toutes les compositions permises, avec leurs PX : un ou deux types de créatures, et un chef. */
function compositions(c: Composition): Groupe[][] {
  const max = c.personnages * 2;
  const ok = (id: string) => {
    const x = CREATURE[id]!;
    return aPortee(x, c.niveau) && x.px <= c.budget && PASSAGE[x.taille] <= (c.passage ?? 3);
  };
  // Un groupe de six, ou de haut niveau, croise des troupes plus nombreuses.
  const plafond = (x: Creature) => (x.groupe === 1 ? (c.niveau >= x.fp + 2 ? 2 : 1) : Math.ceil(x.groupe * Math.max(1, c.personnages / 4) * (c.niveau >= 9 ? 2.5 : c.niveau >= 7 ? 2 : c.niveau >= 5 ? 1.5 : 1)));
  const membres = c.membres.filter(ok);
  const chefs: (string | undefined)[] = (c.chefs ?? []).filter(ok);
  const out: Groupe[][] = [];
  for (const chef of chefs.length ? chefs : [undefined]) {
    const tete: Groupe[] = chef ? [{ id: chef, n: 1 }] : [];
    if (chef) out.push(tete);
    const reste = c.budget - pxDe(tete);
    membres.forEach((a, i) => {
      if (a === chef) return;
      const A = CREATURE[a]!;
      for (let n = 1; n <= Math.min(plafond(A), max - tete.length) && n * A.px <= reste; n++) {
        out.push([...tete, { id: a, n }]);
        // Plus de trois fiches de stats à la fois, c'est trop pour la table.
        for (const b of membres.slice(i + 1)) {
          const B = CREATURE[b]!;
          if (b === chef) continue;
          for (let m = 1; m <= Math.min(plafond(B), max - tete.length - n) && n * A.px + m * B.px <= reste; m++) out.push([...tete, { id: a, n }, { id: b, n: m }]);
        }
      }
    });
  }
  return out;
}

/**
 * Compose un groupe sans jamais dépasser le budget. Tire parmi les compositions qui en approchent le plus.
 * undefined : rien ne tient dans ce budget.
 */
export function composer(alea: Alea, c: Composition): Groupe[] | undefined {
  const tous = compositions(c).map((g) => ({ g, px: pxDe(g) })).filter((x) => x.px > (c.plancher ?? 0));
  const neufs = c.memes?.size ? tous.filter((x) => !c.memes!.has(signatureDe(x.g))) : tous;
  const l = neufs.length ? neufs : tous;
  if (!l.length) return undefined;
  const haut = l.reduce((m, x) => Math.max(m, x.px), 0);
  const seuil = Math.max(haut * 0.8, Math.min(haut, c.budget * 0.65));
  const bons = l.filter((x) => x.px >= seuil);
  // Le hasard choisit d'abord les créatures, puis leur nombre : sinon les grands groupes, plus nombreux, gagnent toujours.
  const cle = (g: Groupe[]) => g.map((x) => x.id).join("+");
  const sortes = [...new Set(bons.map((x) => cle(x.g)))];
  const deja = (k: string) => k.split("+").reduce((s, id) => s + (c.vues?.get(id) ?? 0), 0) / k.split("+").length;
  const peu = Math.min(...sortes.map(deja));
  const sorte = alea.choisir(sortes.filter((k) => deja(k) <= peu + 0.01));
  return alea.choisir(bons.filter((x) => cle(x.g) === sorte)).g;
}

export const signatureDe = (g: readonly Groupe[]): string => g.map((x) => `${x.n}${x.id}`).join("+");

/** Plus haut total de PX qu'on puisse réunir dans ce budget. */
export const meilleur = (c: Composition): number => compositions(c).reduce((m, g) => Math.max(m, pxDe(g)), 0);

/** Façon d'agir d'un groupe : celle du peuplement s'il a quelqu'un pour la porter, sinon celle du plus grand nombre. */
export function conduiteDe(groupes: readonly { id: string; n: number }[], duPeuplement: Conduite): Conduite {
  const la = groupes.map((g) => CREATURE[g.id]!);
  if (la.some((x) => x.conduite === duPeuplement)) return duPeuplement;
  return CREATURE[[...groupes].sort((x, y) => y.n - x.n || CREATURE[y.id]!.px - CREATURE[x.id]!.px)[0]!.id]!.conduite;
}
