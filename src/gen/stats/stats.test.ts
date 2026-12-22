// Les profils comparés aux valeurs du SRD 5.2.1 (reference-srd521.json ; voir CREDITS.md pour les sources).
import { describe, expect, it } from "vitest";
import { CARACS, PEUPLES, modificateur } from "../../core/pnj";
import { chargerExempleSiVide, construireExemple } from "../../core/exemple";
import { BaseCarnet, exporterMonde, importerMonde } from "../../core/stockage";
import { lireSauvegarde } from "../../core/sauvegarde";
import Dexie from "dexie";
import { METIERS } from "../pnj/metiers";
import { genererPnj } from "../pnj/rediger";
import { PROFILS } from "./profils";
import { moderniser } from "./ancien";
import { construireBloc, ecrireDes, moyenne, moyennePv } from "./bloc";
import reference from "./reference-srd521.json";

interface Ref {
  ca: number; initiative: number; pv: number; des: string; vitesse: number; escalade: number; caracs: number[]; fp: string; px: number; maitrise: number; passive: number;
  competences: Record<string, number>; sauvegardes: Record<string, number>; equipement: number;
  attaques: { genre: string; toucher: number; portee: number[] | null; degats: [number, string, string][] }[];
  actions: number; bonus: number; reactions: number;
}
const REFS = reference as unknown as Record<string, Ref>;
const TYPES: Record<string, string> = {
  Bludgeoning: "contondants", Piercing: "perforants", Slashing: "tranchants", Poison: "de poison", Radiant: "radiants", Necrotic: "nécrotiques", Force: "de force",
};
const PX: Record<string, number> = { "0": 10, "1/8": 25, "1/4": 50, "1/2": 100, "1": 200, "2": 450, "3": 700, "6": 2300 };

describe("profils du SRD 5.2.1", () => {
  it("chaque profil a sa référence", () => expect(Object.keys(PROFILS).sort()).toEqual(Object.keys(REFS).sort()));

  it.each(Object.values(PROFILS).map((p) => [p.id, p] as const))("%s : mêmes valeurs que la référence, et calculs justes", (id, p) => {
    const r = REFS[id]!;
    expect({
      ca: p.ca, initiative: p.initiative, pv: p.pv.moyenne, des: `${p.pv.nombre}d8${p.pv.bonus ? `+${p.pv.bonus}` : ""}`, vitesse: p.vitesse, escalade: p.escalade ?? 0,
      caracs: p.caracs, fp: p.fp, px: p.px, maitrise: p.maitrise, passive: p.passive, competences: p.competences ?? {}, sauvegardes: p.sauvegardes ?? {}, equipement: p.equipement.length,
    }).toEqual({
      ca: r.ca, initiative: r.initiative, pv: r.pv, des: r.des, vitesse: r.vitesse, escalade: r.escalade,
      caracs: r.caracs, fp: r.fp, px: r.px, maitrise: r.maitrise, passive: r.passive, competences: r.competences, sauvegardes: r.sauvegardes, equipement: r.equipement,
    });
    expect(
      p.attaques.map((a) => ({ genre: a.genre, toucher: a.toucher, portee: a.portee ?? null, degats: a.degats.map((d) => [moyenne(d), d.des ? `${d.des[0]}d${d.des[1]}${d.bonus ? `+${d.bonus}` : ""}` : "", d.type]) })),
    ).toEqual(r.attaques.map((a) => ({ ...a, degats: a.degats.map(([m, des, t]) => [m, des, TYPES[t]]) })));
    expect((p.multi ? 1 : 0) + p.attaques.length + (p.actions?.length ?? 0)).toBe(r.actions);
    expect([p.bonus?.length ?? 0, p.reactions?.length ?? 0]).toEqual([r.bonus, r.reactions]);
    expect(moyennePv(p.pv.nombre, 8, p.pv.bonus)).toBe(p.pv.moyenne);
    expect(p.pv.bonus).toBe(p.pv.nombre * modificateur(p.caracs[2]));
    expect(PX[p.fp]).toBe(p.px);
  });
});

describe("bloc affiché", () => {
  it("les traits du peuple s'ajoutent, le FP et les caractéristiques ne bougent pas", () => {
    const vision = { humain: 0, nain: 36, elfe: 18, halfelin: 0, gnome: 18, orc: 36 };
    for (const peuple of PEUPLES) {
      const b = construireBloc({ profil: "garde", peuple, genre: "f", alignement: "neutre" });
      expect(b.fp).toBe("1/8");
      expect(b.vitesse).toBe(9); // en 2024, 9 m pour tous ces peuples
      expect(b.sens).toEqual(vision[peuple] ? [`vision dans le noir ${vision[peuple]} m`] : []);
      expect(b.nature).toContain(["halfelin", "gnome"].includes(peuple) ? "taille P" : "taille M");
      expect(new Set(b.langues).size).toBe(b.langues.length);
      for (const c of CARACS) expect(b.sauvegardes[c]).toBe(modificateur(b.caracs[c]));
    }
  });
  it("roturier : la Formation vient du métier, avec un bonus juste", () => {
    for (const m of Object.values(METIERS)) {
      const b = construireBloc({ profil: "roturier", peuple: "humain", genre: "m", alignement: "neutre", formation: m.formation });
      expect(b.competences).toEqual([{ nom: m.formation, bonus: 2 }]);
      expect(b.perceptionPassive).toBe(m.formation === "Perception" ? 12 : 10);
    }
  });
  it("dés et dégâts en toutes lettres", () => {
    expect(ecrireDes({ nombre: 2, faces: 8, bonus: 2 })).toBe("2d8 + 2");
    const serpe = construireBloc({ profil: "cultiste", peuple: "humain", genre: "m", alignement: "neutre" }).actions[0]!;
    expect(serpe.texte).toBe("Au corps à corps : +3, allonge 1,50 m. Touché : 3 (1d4 + 1) dégâts tranchants, plus 1 dégât nécrotique.");
    expect(construireBloc({ profil: "mage", peuple: "humain", genre: "m", alignement: "neutre" }).actions[1]!.texte).toContain("portée 36 m");
  });
});

/** Tel que la version précédente l'écrivait (SRD 5.1). */
const ancienBloc = (profil: string, peuple: string) => ({
  profil, nature: `Humanoïde de taille M (${peuple}), neutre`, ca: { valeur: 12 }, pv: { moyenne: 27, des: { nombre: 6, faces: 8, bonus: 0 } }, vitesse: 9,
  caracs: { for: 10, dex: 15, con: 10, int: 12, sag: 14, cha: 16 }, maitrise: 2, sauvegardes: [], competences: [{ nom: "Tromperie", bonus: 5 }], sens: [], perceptionPassive: 16,
  langues: ["commun"], fp: "1", px: 200, traits: [], actions: [{ nom: "Épée courte", texte: "…" }], reactions: [],
});

describe("carnets d'avant les règles 2024", () => {
  const vieux = () => {
    const s = JSON.parse(JSON.stringify(construireExemple()));
    const p = genererPnj({ contenu: s, graine: "vieux", page: "gue-sombre", contraintes: { peuple: "orc", genre: "f", metier: "batelier" } });
    const donnees = JSON.parse(JSON.stringify(p.donnees).replaceAll('"orc"', '"demi-orc"').replaceAll("Orque,", "Demi-orc,"));
    donnees.stats = ancienBloc("Roturière", "demi-orc");
    s.entites.push({ id: "vieille", mondeId: s.monde.id, type: "pnj", nom: p.nom, donnees, creeSeance: 7, graine: "vieux", folio: s.monde.prochainFolio });
    s.monde.prochainFolio += 2;
    s.entites.find((e: { id: string }) => e.id === "odile-varenne").donnees.stats = ancienBloc("Espionne", "humaine");
    s.entites.find((e: { id: string }) => e.id === "frewin").donnees.stats = ancienBloc("Profil disparu", "humain");
    return s;
  };
  const controler = (entites: { id: string; donnees: any }[]) => {
    const d = (id: string) => entites.find((e) => e.id === id)!.donnees;
    expect(d("odile-varenne").stats).toMatchObject({ version: 2, profil: "Espionne", initiative: 4, nature: "Humanoïde de taille M (humaine), neutre" });
    expect(d("vieille").pnj.peuple).toBe("orc");
    expect(d("vieille").apparence.peuple).toBe("orc");
    expect(JSON.stringify(d("vieille"))).not.toMatch(/demi-orc/i);
    expect(d("vieille").stats).toMatchObject({ version: 2, profil: "Roturière" });
    expect(d("frewin").stats).toBeUndefined(); // bloc inconnu : retiré, la page reste
  };

  it("import d'un ancien fichier", async () => {
    const db = new BaseCarnet("ancien-import");
    const s = vieux();
    await importerMonde(db, s);
    const apres = await exporterMonde(db, s.monde.id);
    controler(apres.entites);
    expect(() => lireSauvegarde(JSON.parse(JSON.stringify(apres)))).not.toThrow();
  });

  it("ouverture d'une ancienne base", async () => {
    const s = vieux();
    const v2 = new Dexie("ancienne-base");
    v2.version(2).stores({ mondes: "id", entites: "id, mondeId, type", liens: "id, mondeId, de, vers", cases: "id, mondeId, surEntite", journal: "++id, mondeId" });
    await v2.table("mondes").add(s.monde);
    await v2.table("entites").bulkAdd(s.entites);
    await v2.table("liens").bulkAdd(s.liens);
    await v2.table("cases").bulkAdd(s.cases);
    v2.close();
    const db = new BaseCarnet("ancienne-base");
    expect(await chargerExempleSiVide(db)).toBe(s.monde.id);
    controler(await db.entites.toArray());
  });

  it("une page à jour ne change pas", () => {
    const d = construireExemple().entites.find((e) => e.id === "odile-varenne")!.donnees;
    expect(moderniser(d)).toBe(d);
    for (const x of [null, "texte", [], { stats: null }]) expect(moderniser(x)).toEqual(x);
  });
});
