import { describe, expect, it, beforeEach } from "vitest";
import { creerAlea, hacher, mulberry32, sousGraine } from "./alea";
import { lireSauvegarde } from "./sauvegarde";
import { BaseCarnet, exporterMonde, importerMonde, MondeDejaPresent } from "./stockage";
import { chargerExempleSiVide, construireExemple, ID_MONDE_EXEMPLE } from "./exemple";
import type { SauvegardeMonde } from "./types";
import { creerPageVide, remplirCase, renvoisDe } from "./monde";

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
    expect(hacher("BRULIS-0417")).toBe(1201825529);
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
    await remplirCase(db, c.id);
    expect(await db.entites.count()).toBe(sauvegarde.entites.length + 1);
    await expect(importerMonde(db, sauvegarde)).rejects.toBeInstanceOf(MondeDejaPresent);
    expect(await db.entites.count()).toBe(sauvegarde.entites.length + 1); // sans accord, rien ne bouge
    await importerMonde(db, sauvegarde, true);
    expect(await db.entites.count()).toBe(sauvegarde.entites.length);
    expect(await db.cases.count()).toBe(sauvegarde.cases.length);
  });

  it("refuse un fichier qui n'est pas une sauvegarde", () => {
    expect(() => lireSauvegarde({ format: "autre" })).toThrow(/sauvegarde/);
    const s = construireExemple();
    expect(() => lireSauvegarde({ ...s, entites: [{ ...s.entites[0], type: "dragon" }] })).toThrow(/type inconnu/);
  });
});

describe("import refusé : base identique", () => {
  type Brut = Record<string, any>;
  const abimer: [string, (s: Brut) => void][] = [
    ["monde sans recents", (s) => delete s.monde.recents],
    ["monde sans prochainFolio", (s) => delete s.monde.prochainFolio],
    ["entité sans donnees", (s) => delete s.entites[3].donnees],
    ["entité sans nom", (s) => delete s.entites[3].nom],
    ["entité sans graine", (s) => delete s.entites[3].graine],
    ["paragraphe qui n'est pas un texte", (s) => (s.entites[0].donnees.texte = [{ a: 1 }])],
    ["mjSeul qui n'est pas un booléen", (s) => (s.entites[0].mjSeul = "oui")],
    ["case de type inconnu", (s) => (s.cases[0].type = "dragon")],
    ["case sur une page absente", (s) => (s.cases[0].surEntite = "nulle-part")],
    ["lien vers une page absente", (s) => (s.liens[0].vers = "nulle-part")],
    ["lien sans libellé", (s) => delete s.liens[0].libelle],
    ["récent absent", (s) => s.monde.recents.push("nulle-part")],
    ["identifiant en double", (s) => (s.entites[1].id = s.entites[0].id)],
    ["élément d'un autre monde", (s) => (s.liens[0].mondeId = "ailleurs")],
    ["même id de monde, autre graine", (s) => (s.monde.graine = "AUTRE")],
    [
      "copie sous un autre id de monde, mêmes ids de pages",
      (s) => {
        s.monde.id = "copie";
        for (const x of [...s.entites, ...s.liens, ...s.cases]) x.mondeId = "copie";
      },
    ],
  ];
  it.each(abimer)("%s", async (nom, casser) => {
    const db = new BaseCarnet(`refus-${nom}`);
    const id = await chargerExempleSiVide(db);
    const avant = await exporterMonde(db, id);
    const brut = structuredClone(avant) as Brut;
    casser(brut);
    // même avec l'accord de remplacement
    await expect(importerMonde(db, brut, true)).rejects.toThrow();
    expect({ ...(await exporterMonde(db, id)), exporteLe: "" }).toEqual({ ...avant, exporteLe: "" });
    expect(await db.mondes.count()).toBe(1);
  });

  it("un autre monde s'ajoute sans toucher au premier", async () => {
    const db = new BaseCarnet("deux-mondes");
    const id = await chargerExempleSiVide(db);
    const avant = await exporterMonde(db, id);
    const autre: SauvegardeMonde = {
      ...structuredClone(avant),
      monde: { id: "autre", nom: "Autre", graine: "X", niveauGroupe: 1, seanceEnCours: 0, recents: [], prochainFolio: 10 },
      entites: [],
      liens: [],
      cases: [],
    };
    expect((await importerMonde(db, autre)).id).toBe("autre");
    expect(await db.mondes.count()).toBe(2);
    expect({ ...(await exporterMonde(db, id)), exporteLe: "" }).toEqual({ ...avant, exporteLe: "" });
  });
});

describe("graines des pages créées", () => {
  it("mêmes graines sur deux bases neuves, quel que soit l'ordre", async () => {
    const graines = async (nom: string, inverse: boolean) => {
      const db = new BaseCarnet(nom);
      const id = await chargerExempleSiVide(db);
      const cases = await db.cases.toArray();
      if (inverse) cases.reverse();
      const out: Record<string, string> = {};
      for (const c of cases) {
        const e = (await remplirCase(db, c.id))!;
        out[c.id] = e.graine;
        // page libre sous une page elle-même créée : aucun identifiant tiré au hasard ne doit passer
        out[`${c.id}/libre`] = (await creerPageVide(db, id, "pnj", "x", { a: e.id, nature: "n", libelle: "l" })).graine;
      }
      out.monde = (await creerPageVide(db, id, "pnj", "x")).graine;
      out.monde2 = (await creerPageVide(db, id, "pnj", "y")).graine;
      return out;
    };
    const a = await graines("graine-a", false);
    expect(await graines("graine-b", true)).toEqual(a);
    expect(new Set(Object.values(a)).size).toBe(Object.keys(a).length); // toutes distinctes
    expect(a.c1).toBe("BRULIS-0417/lieu/gue-sombre/pnj/case-c1");
    expect(a.monde2).toBe("BRULIS-0417/pnj/libre-2");
  });
});

describe("une case ne donne jamais deux pages", () => {
  it("quatre appels simultanés : une seule page, un seul lien", async () => {
    const db = new BaseCarnet("doublon");
    await chargerExempleSiVide(db);
    const [pages, liens] = [await db.entites.count(), await db.liens.count()];
    const r = await Promise.all([1, 2, 3, 4].map(() => remplirCase(db, "c1")));
    expect(r.filter(Boolean)).toHaveLength(1);
    expect(await db.entites.count()).toBe(pages + 1);
    expect(await db.liens.count()).toBe(liens + 1);
  });
});

describe("cases vides et renvois", () => {
  it("« Créer ici » crée une page vide reliée et retire la case", async () => {
    const db = new BaseCarnet("test-case");
    await chargerExempleSiVide(db);
    const c = (await db.cases.where("surEntite").equals("odile-varenne").toArray())[0]!;
    const e = (await remplirCase(db, c.id))!;
    expect(e.type).toBe(c.type);
    expect(e.donnees.vide).toBe(true);
    expect(await db.cases.get(c.id)).toBeUndefined();
    const liens = await db.liens.toArray();
    const entites = new Map((await db.entites.toArray()).map((x) => [x.id, x]));
    const rv = renvoisDe("odile-varenne", liens, entites);
    expect(rv.some((r) => r.autre.id === e.id && r.relation === c.raison)).toBe(true);
  });
});
