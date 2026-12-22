import { describe, expect, it, beforeEach } from "vitest";
import { creerAlea, hacher, mulberry32, sousGraine } from "./alea";
import { BaseCarnet, exporterMonde, importerMonde, lireSauvegarde } from "./stockage";
import { chargerExempleSiVide, construireExemple, ID_MONDE_EXEMPLE } from "./exemple";
import { remplirCase, renvoisDe } from "./monde";

describe("générateur à graine", () => {
  it("même graine = même suite", () => {
    const a = creerAlea("BRULIS-0417");
    const b = creerAlea("BRULIS-0417");
    const sa = Array.from({ length: 50 }, () => a.suivant());
    const sb = Array.from({ length: 50 }, () => b.suivant());
    expect(sa).toEqual(sb);
  });

  it("graines différentes = suites différentes", () => {
    const a = creerAlea("BRULIS-0417");
    const b = creerAlea("BRULIS-0418");
    expect(a.suivant()).not.toEqual(b.suivant());
  });

  it("valeur connue : le résultat ne change pas d'une version à l'autre", () => {
    expect(hacher("BRULIS-0417")).toBe(hacher("BRULIS-0417"));
    const r = mulberry32(1);
    expect(r()).toBeCloseTo(0.6270739405881613, 12);
  });

  it("nombres dans les bornes", () => {
    const a = creerAlea("bornes");
    for (let i = 0; i < 1000; i++) {
      const x = a.suivant();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      const d = a.entier(1, 6);
      expect(d).toBeGreaterThanOrEqual(1);
      expect(d).toBeLessThanOrEqual(6);
      const s = a.des(3, 6);
      expect(s).toBeGreaterThanOrEqual(3);
      expect(s).toBeLessThanOrEqual(18);
    }
  });

  it("sous-graines : stables, indépendantes de l'ordre, distinctes entre entités", () => {
    const monde = creerAlea("BRULIS-0417");
    const odile1 = monde.derive("pnj/odile").suivant();
    // tirer d'autres nombres ne change pas la sous-graine d'Odile
    monde.suivant();
    monde.derive("pnj/frewin").suivant();
    const odile2 = monde.derive("pnj/odile").suivant();
    expect(odile1).toEqual(odile2);
    expect(creerAlea(sousGraine("BRULIS-0417", "pnj/odile")).suivant()).toEqual(odile1);
    expect(monde.derive("pnj/frewin").suivant()).not.toEqual(odile1);
  });
});

describe("export / import JSON du monde", () => {
  let db: BaseCarnet;
  let n = 0;
  beforeEach(() => {
    db = new BaseCarnet(`test-${n++}`);
  });

  it("aller-retour : l'import redonne exactement le même monde", async () => {
    const id = await chargerExempleSiVide(db);
    expect(id).toBe(ID_MONDE_EXEMPLE);
    const avant = await exporterMonde(db, id);
    const texte = JSON.stringify(avant);

    const autre = new BaseCarnet(`test-${n++}`);
    await importerMonde(autre, JSON.parse(texte));
    const apres = await exporterMonde(autre, id);
    expect({ ...apres, exporteLe: "" }).toEqual({ ...avant, exporteLe: "" });
  });

  it("l'import remplace le contenu existant du même monde", async () => {
    const id = await chargerExempleSiVide(db);
    const sauvegarde = await exporterMonde(db, id);
    const c = (await db.cases.toArray())[0]!;
    await remplirCase(db, c);
    expect(await db.entites.count()).toBe(sauvegarde.entites.length + 1);
    await importerMonde(db, sauvegarde);
    expect(await db.entites.count()).toBe(sauvegarde.entites.length);
    expect(await db.cases.count()).toBe(sauvegarde.cases.length);
  });

  it("refuse un fichier qui n'est pas une sauvegarde", () => {
    expect(() => lireSauvegarde({ format: "autre" })).toThrow(/sauvegarde/);
    const s = construireExemple();
    expect(() => lireSauvegarde({ ...s, entites: [{ ...s.entites[0], type: "dragon" }] })).toThrow(/Type/);
  });
});

describe("cases vides et renvois", () => {
  it("« Créer ici » crée une page vide reliée et retire la case", async () => {
    const db = new BaseCarnet("test-case");
    await chargerExempleSiVide(db);
    const c = (await db.cases.where("surEntite").equals("odile-varenne").toArray())[0]!;
    const e = await remplirCase(db, c);
    expect(e.type).toBe(c.type);
    expect(e.donnees.vide).toBe(true);
    expect(await db.cases.get(c.id)).toBeUndefined();
    const liens = await db.liens.toArray();
    const entites = new Map((await db.entites.toArray()).map((x) => [x.id, x]));
    const rv = renvoisDe("odile-varenne", liens, entites);
    expect(rv.some((r) => r.autre.id === e.id && r.relation === c.raison)).toBe(true);
  });
});
