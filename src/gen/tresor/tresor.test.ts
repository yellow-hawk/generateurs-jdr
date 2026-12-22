// Trésors : quantité selon le niveau, raretés conformes à la source, provenance toujours écrite.
import { describe, expect, it } from "vitest";
import { construireExemple } from "../../core/exemple";
import { SOI } from "../../core/monde";
import { ContrainteImpossible } from "../pnj/erreurs";
import source from "./objets-srd521.json";
import { valeurTotale } from "./butin";
import { ecrireTresor, tirerTresor } from "./generer";
import { OBJET, OBJETS, raretesPermises, type Rarete } from "./objets";

const contenu = construireExemple();
const RARETE: Record<string, Rarete> = { Common: "commun", Uncommon: "peu-commun", Rare: "rare" };
const SRC = source as Record<string, { rarete: string; lien: boolean; ref: string[] }>;

describe("objets magiques", () => {
  it("existent dans la source, avec la même rareté et le même besoin de lien", () => {
    const fautes: string[] = [];
    for (const o of OBJETS) {
      const s = SRC[o.src];
      if (!s) { fautes.push(`${o.id} absent de la source`); continue; }
      // « Rarity Varies » : la source donne une rareté par version, relue à la main (soins, bouclier, arme, armure).
      if (RARETE[s.rarete] ? RARETE[s.rarete] !== o.rarete : !/varies/i.test(s.rarete)) fautes.push(`${o.id} : ${o.rarete}, source ${s.rarete}`);
      if (s.lien !== o.lien) fautes.push(`${o.id} : lien`);
      for (const m of o.effet.match(/\d+d\d+(?: \+ \d+)?|DD \d+/g) ?? []) if (!s.ref.includes(m)) fautes.push(`${o.id} cite ${m}`);
    }
    expect(fautes).toEqual([]);
    expect(OBJETS.length).toBeGreaterThan(60);
  });
  it("le prix suit la rareté", () => {
    for (const o of OBJETS) expect(o.prix, o.id).toBe(o.id === "potion-soins" ? 50 : { commun: 100, "peu-commun": 400, rare: 4000 }[o.rarete] / (o.usage ? 2 : 1));
  });
});

describe("trésors", () => {
  it("quantité croissante avec le niveau ; aucun objet rare avant le niveau 5", () => {
    for (let n = 2; n <= 10; n++) expect(valeurTotale(n, 4)).toBeGreaterThan(valeurTotale(n - 1, 4));
    for (let i = 0; i < 300; i++) {
      const niveau = 1 + (i % 10);
      const x = tirerTresor({ contenu, graine: `t/${i}`, page: "gue-sombre", contraintes: { niveau } });
      expect(x.po).toBeLessThanOrEqual(valeurTotale(niveau, 4));
      expect(x.po).toBeGreaterThan(0);
      expect(x.magie.every((id) => raretesPermises(niveau).includes(OBJET[id]!.rarete))).toBe(true);
    }
  });
  it("sur des créatures faibles, on trouve moins que sur des fortes", () => {
    const sur = (id: string) => {
      const c = structuredClone(contenu);
      const p = c.entites.find((e) => e.id === "gue-sombre")!;
      p.type = "rencontre";
      p.donnees = { rencontre: { version: 1, niveau: 8, personnages: 4, difficulte: "faible", terrain: "route", peuplement: "bandits", groupes: [{ id, n: 2 }], px: 0, budget: 0, but: "", attitude: "", issue: "", usage: "", signe: "", contraintes: {}, attaches: {}, tirages: {} } };
      return Array.from({ length: 40 }, (_, i) => tirerTresor({ contenu: c, graine: `f/${i}`, page: "gue-sombre", contraintes: { niveau: 8 } }).po).reduce((a, b) => a + b, 0);
    };
    expect(sur("bandit")).toBeLessThan(sur("gladiateur") * 0.8);
  });
  it("à qui, pourquoi ici, qui le cherche ; certains visent une page du carnet ; même graine, même trésor", () => {
    let vises = 0;
    for (let i = 0; i < 200; i++) {
      const d = { contenu, graine: `p/${i}`, page: "gue-sombre" };
      const r = ecrireTresor(d);
      expect(JSON.stringify(r)).not.toMatch(/undefined|NaN|\{(de |à )?X/);
      expect(r.donnees.faits!.length + (r.donnees.texte?.length ?? 0)).toBeGreaterThanOrEqual(3);
      const autres = r.liens.filter((l) => l.de === SOI && l.vers !== "gue-sombre");
      for (const l of autres) expect(contenu.entites.some((e) => e.id === l.vers)).toBe(true);
      if (autres.length) vises++;
      expect(ecrireTresor(d)).toEqual(r);
    }
    expect(vises).toBeGreaterThan(40);
    expect(vises).toBeLessThan(180);
  });
  it("un objet rare demandé trop tôt : refus, et chaque alternative fonctionne", () => {
    const contraintes = { niveau: 2, rarete: "rare" } as const;
    try {
      tirerTresor({ contenu, graine: "r", contraintes });
      expect.unreachable();
    } catch (e) {
      if (!(e instanceof ContrainteImpossible)) throw e;
      expect(e.code).toBe("rarete-hors-niveau");
      expect(e.alternatives.length).toBe(2);
      for (const a of e.alternatives) expect(() => tirerTresor({ contenu, graine: "r", contraintes: a.contraintes })).not.toThrow();
    }
  });
});
