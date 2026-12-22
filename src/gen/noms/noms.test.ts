import { describe, expect, it } from "vitest";
import { creerAlea } from "../../core/alea";
import { CULTURES, LISTES, type Culture, type SorteNom } from "./listes";
import { distance } from "./markov";
import { genererNom, genererNomLieu, prononcable } from "./noms";

const SORTES: SorteNom[] = ["f", "m", "famille", "lieu"];
const serie = (region: string, culture: Culture, sorte: SorteNom, n: number) => {
  const pris = new Set<string>();
  return Array.from({ length: n }, (_, i) => {
    const nom = genererNom({ region, culture, sorte, alea: creerAlea(`${region}/${culture}/${sorte}/${i}`), pris });
    pris.add(nom.toLowerCase());
    return nom;
  });
};
/** Profil des paires de lettres d'une liste de noms, pour comparer deux accents. */
const paires = (l: string[]) => {
  const n = new Map<string, number>();
  for (const x of l) for (let i = 0; i < x.length - 1; i++) n.set(x.toLowerCase().slice(i, i + 2), (n.get(x.toLowerCase().slice(i, i + 2)) ?? 0) + 1);
  return n;
};
const ressemblance = (a: Map<string, number>, b: Map<string, number>) => {
  let ab = 0, aa = 0, bb = 0;
  for (const [k, v] of a) { aa += v * v; ab += v * (b.get(k) ?? 0); }
  for (const v of b.values()) bb += v * v;
  return ab / Math.sqrt(aa * bb);
};

describe("noms", () => {
  it.each(CULTURES.flatMap((c) => SORTES.map((s) => [c, s] as const)))("%s, %s : prononçables, jamais recopiés, jamais répétés", (c, s) => {
    const noms = serie("BRULIS-0417", c, s, 40);
    expect(new Set(noms).size).toBe(40);
    for (const n of noms) {
      expect(prononcable(n, c), n).toBe(true);
      expect(Math.min(...LISTES[c][s].map((x) => distance(x.toLowerCase(), n.toLowerCase()))), n).toBeGreaterThan(1);
    }
  });

  it("la prononciation refuse les amas", () => {
    for (const n of ["Brtka", "Xqzol", "Aaaeio", "Strzgn", "Tinetine"]) expect(prononcable(n, "marche"), n).toBe(false);
    for (const n of ["Varenne", "Odile", "Bastien"]) expect(prononcable(n, "marche"), n).toBe(true);
  });

  it("deux séries d'une région se ressemblent plus que celles de deux régions, et chaque culture a son accent", () => {
    let mieux = 0;
    for (const c of CULTURES) {
      const noms = (r: string, d: number) => paires(Array.from({ length: 150 }, (_, i) => genererNom({ region: r, culture: c, sorte: "famille", alea: creerAlea(`${d}/${i}`) })));
      if (ressemblance(noms("NORD", 1), noms("NORD", 2)) > ressemblance(noms("NORD", 1), noms("SUD", 2))) mieux++;
      for (const autre of CULTURES) if (autre !== c) {
        const a = paires(LISTES[c].famille);
        expect(ressemblance(a, paires(serie("NORD", c, "famille", 40)))).toBeGreaterThan(ressemblance(a, paires(serie("NORD", autre, "famille", 40))));
      }
    }
    expect(mieux).toBeGreaterThanOrEqual(5);
  });

  it("noms de lieux : même graine, même nom", () => {
    const nom = () => genererNomLieu("BRULIS-0417", "marche", creerAlea("lieu/1"));
    expect(nom()).toBe(nom());
  });
});
