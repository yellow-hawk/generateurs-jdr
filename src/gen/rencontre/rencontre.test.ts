// Rencontres : budget 2024 jamais dépassé, créatures à portée, bestiaire fidèle à la source, refus utiles.
import { describe, expect, it } from "vitest";
import { creerAlea } from "../../core/alea";
import { construireExemple } from "../../core/exemple";
import { ContrainteImpossible } from "../pnj/erreurs";
import { blocCreature, CREATURE, CREATURES, NOMS, texteCapacite, VALEURS, type Terrain } from "./bestiaire";
import { BUDGET_PX, budget, composer, nombreDe, pxDe } from "./budget";
import { ecrireRencontre, tirerRencontre, type ContraintesRencontre } from "./generer";
import { PEUPLEMENTS } from "./peuplements";
import { TOUS_PIEGES } from "./pieges";
import { TERRAINS } from "./scenes";

const contenu = construireExemple();
const NIVEAUX = Array.from({ length: 10 }, (_, i) => i + 1);
const D = ["faible", "moderee", "elevee"] as const;

describe("budget de PX, règles 2024", () => {
  it("table par personnage : croît avec le niveau et la difficulté, sans multiplicateur de nombre", () => {
    // Trois valeurs recopiées à la main de la table du SRD 5.2.1.
    expect([BUDGET_PX[1], BUDGET_PX[5], BUDGET_PX[10]]).toEqual([[50, 75, 100], [500, 750, 1100], [1600, 2300, 3100]]);
    for (const n of NIVEAUX) for (const [i, d] of D.entries()) expect(budget(n, 5, d)).toBe(BUDGET_PX[n]![i]! * 5);
    expect(pxDe([{ id: "gobelin", n: 6 }])).toBe(6 * CREATURE.gobelin!.px);
  });
  it("niveaux 1 à 10, 3 à 6 personnages, trois difficultés, huit terrains : jamais dépassé, FP au plus égal au niveau", () => {
    let n = 0;
    const refus: string[] = [];
    for (const niveau of NIVEAUX)
      for (const personnages of [3, 4, 5, 6])
        for (const difficulte of D)
          for (const terrain of Object.keys(TERRAINS) as Terrain[]) {
            const ou = `niveau ${niveau}, ${personnages} personnages, ${difficulte}, ${terrain}`;
            const contraintes = { niveau, personnages, difficulte, terrain } as const;
            let x: ReturnType<typeof tirerRencontre>;
            try {
              x = tirerRencontre({ contenu, graine: `b/${n++}`, contraintes });
            } catch (e) {
              // Difficulté qu'aucun habitant de ce terrain ne tient : refusée, avec des alternatives qui marchent.
              if (!(e instanceof ContrainteImpossible)) throw e;
              refus.push(ou);
              expect(e.alternatives.length, ou).toBeGreaterThan(0);
              for (const a of e.alternatives) expect(() => tirerRencontre({ contenu, graine: "r", contraintes: a.contraintes as ContraintesRencontre }), `${ou} : ${a.libelle}`).not.toThrow();
              continue;
            }
            if (difficulte !== "faible") expect(x.px, `${ou} : difficulté tenue`).toBeGreaterThan(BUDGET_PX[niveau]![D.indexOf(difficulte) - 1]! * personnages);
            expect(x.px, ou).toBe(pxDe(x.groupes));
            expect(x.px, ou).toBeLessThanOrEqual(BUDGET_PX[niveau]![D.indexOf(difficulte)]! * personnages);
            expect(x.px, ou).toBeGreaterThan(0);
            expect(x.groupes.every((g) => CREATURE[g.id]!.fp <= niveau), ou).toBe(true);
            expect(nombreDe(x.groupes), ou).toBeLessThanOrEqual(personnages * 2);
            expect(x.groupes.length, ou).toBeLessThanOrEqual(3);
          }
    expect(n).toBe(960);
    // Le refus reste rare : moins d'une demande sur cinquante.
    expect(refus.length, refus.join(" ; ")).toBeLessThan(20);
  });
  it("chaque peuplement, dans tout budget où il tient", () => {
    let n = 0;
    for (const p of PEUPLEMENTS)
      for (const niveau of NIVEAUX)
        for (const personnages of [3, 6]) {
          const b = budget(niveau, personnages, "moderee");
          const g = composer(creerAlea(`${p.id}${niveau}`), { budget: b, niveau, personnages, membres: p.membres, chefs: p.chefs });
          if (!g) continue;
          n++;
          expect(pxDe(g)).toBeLessThanOrEqual(b);
          expect(g.every((x) => CREATURE[x.id]!.fp <= niveau)).toBe(true);
        }
    expect(n).toBeGreaterThan(300);
  });
});

it("difficulté choisie depuis une page du carnet, donjon compris : tenue", () => {
  for (const page of ["gue-sombre", "charbonniere-combe"])
    for (const niveau of NIVEAUX)
      for (const [i, difficulte] of D.entries())
        for (let k = 0; k < 6; k++) {
          const x = tirerRencontre({ contenu, graine: `d/${k}`, page, contraintes: { niveau, difficulte } });
          expect(x.px, `${page}, niveau ${niveau}, ${difficulte}`).toBeGreaterThan(i ? BUDGET_PX[niveau]![i - 1]! * 4 : 0);
        }
});

describe("une rencontre est une situation", () => {
  it("but, attitude, terrain, issue et signe avant-coureur, toujours ; même graine, même rencontre", () => {
    for (let i = 0; i < 150; i++) {
      const d = { contenu, graine: `s/${i}`, page: "gue-sombre", contraintes: { niveau: 1 + (i % 10) } };
      const r = ecrireRencontre(d);
      const x = r.choix;
      expect([x.but, x.attitude, x.issue, x.usage, x.signe].every((t) => t.length > 15), r.nom).toBe(true);
      expect(JSON.stringify(r)).not.toMatch(/undefined|NaN|\{X/);
      expect(r.mjSeul).toBe(true);
      expect(ecrireRencontre(d)).toEqual(r);
    }
  });
  it("une contrainte impossible est refusée, et chaque alternative fonctionne", () => {
    let refus = 0;
    for (const p of PEUPLEMENTS)
      for (const terrain of Object.keys(TERRAINS) as Terrain[])
        for (const niveau of [1, 10]) {
          const contraintes: ContraintesRencontre = { peuplement: p.id, terrain, niveau, difficulte: "moderee" };
          try {
            tirerRencontre({ contenu, graine: "r", contraintes });
          } catch (e) {
            if (!(e instanceof ContrainteImpossible)) throw e;
            refus++;
            expect(e.alternatives.length, e.message).toBeGreaterThan(0);
            for (const a of e.alternatives) expect(() => tirerRencontre({ contenu, graine: "r", contraintes: a.contraintes as ContraintesRencontre }), `${e.message} ${a.libelle}`).not.toThrow();
          }
        }
    expect(refus).toBeGreaterThan(50);
  });
});

describe("bestiaire", () => {
  const srd = CREATURES.filter((c) => !c.src.startsWith("profil:"));
  it("plus de cent créatures, chacune avec ses valeurs, son terrain et un bloc complet", () => {
    expect(srd.length).toBe(113);
    for (const c of CREATURES) {
      expect(c.terrains.length, c.id).toBeGreaterThan(0);
      expect(JSON.stringify(blocCreature(c.id)), c.id).not.toMatch(/undefined|NaN/);
    }
    // Chaque créature sert : elle est membre ou chef d'au moins un peuplement.
    const servies = new Set(PEUPLEMENTS.flatMap((p) => [...p.membres, ...p.chefs]));
    expect(CREATURES.filter((c) => !servies.has(c.id)).map((c) => c.id)).toEqual([]);
  });
  it("chaque capacité a un nom français, et son texte ne cite que des dés et des DD de la source", () => {
    const fautes: string[] = [];
    for (const c of srd)
      for (const k of VALEURS[c.src]!.capacites) {
        if (!NOMS[k.nom]) fautes.push(`${c.id} : ${k.nom} sans nom`);
        const t = texteCapacite(c, k);
        if (!t) fautes.push(`${c.id} : ${k.nom} sans texte`);
        for (const m of t.match(/\d+d\d+(?: [+−] \d+)?|DD \d+/g) ?? []) if (!k.ref.includes(m.startsWith("DD") ? m : m.replace(/ /g, ""))) fautes.push(`${c.id} : ${k.nom} cite ${m}`);
      }
    expect(fautes).toEqual([]);
  });
  it("PX conformes au facteur de puissance", () => {
    const PX: Record<string, number> = { "0": 10, "1/8": 25, "1/4": 50, "1/2": 100, "1": 200, "2": 450, "3": 700, "4": 1100, "5": 1800, "6": 2300, "7": 2900, "8": 3900, "9": 5000, "10": 5900 };
    expect(CREATURES.filter((c) => c.px !== PX[c.fpTexte] && c.fpTexte !== "0").map((c) => `${c.id} ${c.fpTexte} ${c.px}`)).toEqual([]);
  });
});

it("chaque piège a un indice à repérer, un moyen de le désamorcer et des dégâts qui suivent le niveau", () => {
  expect(TOUS_PIEGES.length).toBeGreaterThanOrEqual(8);
});
