// Écriture dans la base : « Créer ici », nouveau tirage, Ctrl+Z, sauvegarde.
import { beforeEach, describe, expect, it } from "vitest";
import { chargerExempleSiVide } from "../../core/exemple";
import { annulerDernier, creerPageVide, remplirCase } from "../../core/monde";
import { ELEMENTS } from "../../core/pnj";
import { BaseCarnet, exporterMonde, importerMonde } from "../../core/stockage";
import { creerPnj, regenererElement, remplirCasePnj } from "./actions";
import { ContrainteImpossible } from "./erreurs";

let n = 0;
let db: BaseCarnet;
let id: string;
beforeEach(async () => {
  db = new BaseCarnet(`actions-${n++}`);
  id = await chargerExempleSiVide(db);
});
const trier = <T extends { id: string }>(l: T[]) => [...l].sort((a, b) => (a.id < b.id ? -1 : 1));
const photo = async () => {
  const s = await exporterMonde(db, id);
  return { monde: s.monde, entites: trier(s.entites), liens: trier(s.liens), cases: trier(s.cases) };
};

describe("Créer ici", () => {
  it("c1 à Gué-Sombre : un vrai PNJ, relié dans les deux sens, case retirée", async () => {
    const e = (await remplirCasePnj(db, "c1"))!;
    expect(e.graine).toBe("BRULIS-0417/lieu/gue-sombre/pnj/case-c1");
    expect(e.donnees.vide).toBeUndefined();
    expect(e.donnees.stats).toBeTruthy();
    expect(await db.cases.get("c1")).toBeUndefined();
    const liens = await db.liens.toArray();
    expect(liens.some((l) => l.de === e.id && l.vers === "gue-sombre" && l.nature === "vit-a" && l.libelleInverse)).toBe(true);
    expect((await db.cases.toArray()).some((c) => c.surEntite === e.id)).toBe(true);
  });

  it("deux navigateurs neufs : même PNJ, à l'identifiant de page près", async () => {
    const autre = new BaseCarnet(`actions-${n++}`);
    await chargerExempleSiVide(autre);
    const [x, y] = [(await remplirCasePnj(db, "c4"))!, (await remplirCasePnj(autre, "c4"))!];
    expect({ ...y, id: "" }).toEqual({ ...x, id: "" });
    expect(x.mjSeul).toBe(true); // née d'une case du MJ
  });

  it("120 créations identiques dans deux bases neuves, cibles et relations comprises", async () => {
    /** Tout le carnet, identifiants aléatoires remplacés par le numéro de page. */
    const jouer = async () => {
      const b = new BaseCarnet(`actions-${n++}`);
      await chargerExempleSiVide(b);
      const pages = ["gue-sombre", "les-ecorces", "compagnie-charbon", "charbonniere-combe", "auberge-bac"];
      for (let i = 0; i < 120; i++) {
        const cases = (await b.cases.toArray()).filter((c) => c.type === "pnj").sort((x, y) => (x.id < y.id ? -1 : 1));
        if (i % 2 && cases.length) await remplirCasePnj(b, cases[i % cases.length]!.id);
        else await creerPnj(b, id, { page: pages[i % 5]! });
      }
      const s = await exporterMonde(b, id);
      const num = new Map(s.entites.map((e) => [e.id, `p${e.folio}`]));
      let t = JSON.stringify([s.entites, trier(s.liens), trier(s.cases)]);
      for (const [vrai, stable] of num) t = t.replaceAll(vrai, stable);
      return JSON.parse(t) as unknown;
    };
    expect(await jouer()).toEqual(await jouer());
  }, 60_000);

  it("quatre appels simultanés : une seule page", async () => {
    const r = await Promise.all([1, 2, 3, 4].map(() => remplirCasePnj(db, "c1")));
    expect(r.filter(Boolean)).toHaveLength(1);
  });

  it("contrainte impossible : rien n'est écrit", async () => {
    const avant = await photo();
    await expect(creerPnj(db, id, { page: "gue-sombre", contraintes: { metier: "aubergiste" } })).rejects.toBeInstanceOf(ContrainteImpossible);
    await expect(remplirCasePnj(db, "c1", { metier: "astronaute" })).rejects.toBeInstanceOf(ContrainteImpossible);
    expect(await photo()).toEqual(avant);
  });

  it("variantes et pages suivantes : graines toutes différentes", async () => {
    const g = [];
    for (const variante of [0, 0, 3, 0]) g.push((await creerPnj(db, id, { page: "gue-sombre", variante })).graine.split("/").at(-1));
    expect(g).toEqual(["libre-1", "libre-2", "libre-3~3", "libre-4"]);
  });
});

describe("Ctrl+Z", () => {
  it("défait les créations une à une, jusqu'au carnet de départ", async () => {
    const photos = [await photo()];
    const gestes = [
      () => remplirCasePnj(db, "c1"),
      () => creerPnj(db, id, { page: "les-ecorces" }),
      () => remplirCase(db, "c2"),
      () => creerPageVide(db, id, "lieu", "Un moulin", { a: "gue-sombre", nature: "se-trouve-a", libelle: "x" }),
      async () => remplirCasePnj(db, (await db.cases.toArray()).find((c) => c.source === "secret" && c.type === "pnj")!.id),
    ];
    for (const g of gestes) {
      await g();
      photos.push(await photo());
    }
    for (let i = gestes.length - 1; i >= 0; i--) {
      expect(await annulerDernier(db, id)).toBeTruthy();
      expect(await photo()).toEqual(photos[i]);
    }
    expect(await annulerDernier(db, id)).toBeUndefined();
  });

  it("défait aussi un nouveau tirage ; refaire la création redonne le même PNJ", async () => {
    const e = (await remplirCasePnj(db, "c1"))!;
    const avant = await photo();
    for (const x of ELEMENTS) {
      await regenererElement(db, e.id, x).catch((r) => expect(r).toBeInstanceOf(ContrainteImpossible));
      if (JSON.stringify(await photo()) !== JSON.stringify(avant)) await annulerDernier(db, id);
      expect(await photo()).toEqual(avant);
    }
    await annulerDernier(db, id);
    expect({ ...(await remplirCasePnj(db, "c1"))!, id: "" }).toEqual({ ...e, id: "" });
  });
});

describe("nouveau tirage dans le carnet", () => {
  it("motivation : seuls le fait et son lien changent", async () => {
    const e = (await remplirCasePnj(db, "c1"))!;
    const avant = await photo();
    const apres = await regenererElement(db, e.id, "motivation");
    const p = await photo();
    expect(apres.nom).toBe(e.nom);
    expect(apres.donnees.faits!.filter((f) => f.element !== "motivation")).toEqual(e.donnees.faits!.filter((f) => f.element !== "motivation"));
    expect(apres.donnees.faits).not.toEqual(e.donnees.faits);
    expect(apres.donnees.stats).toEqual(e.donnees.stats);
    expect(apres.donnees.apparence).toEqual(e.donnees.apparence);
    expect(p.cases).toEqual(avant.cases);
    expect(p.liens.filter((l) => l.source !== "motivation")).toEqual(avant.liens.filter((l) => l.source !== "motivation"));
    expect(p.entites.filter((x) => x.id !== e.id)).toEqual(avant.entites.filter((x) => x.id !== e.id));
  });

  it("nom : mis à jour partout où il est cité", async () => {
    const e = (await remplirCasePnj(db, "c1"))!;
    await db.entites.update("frewin", { "donnees.texte": [`Voir [[${e.id}|${e.nom}]].`] } as never);
    const apres = await regenererElement(db, e.id, "nom");
    expect(apres.nom).not.toBe(e.nom);
    expect((await db.entites.get("frewin"))!.donnees.texte).toEqual([`Voir [[${e.id}|${apres.nom}]].`]);
  });

  it("secret déjà suivi d'une page : refus expliqué, rien ne change", async () => {
    const e = await premierAvecCaseSecrete();
    const c = (await db.cases.toArray()).find((x) => x.surEntite === e.id && x.source === "secret")!;
    await remplirCasePnj(db, c.id);
    const avant = await photo();
    await expect(regenererElement(db, e.id, "secret")).rejects.toMatchObject({ code: "element-verrouille" });
    await expect(regenererElement(db, e.id, "passe")).rejects.toMatchObject({ code: "element-verrouille" });
    expect(await photo()).toEqual(avant);
  });
});

async function premierAvecCaseSecrete() {
  for (;;) {
    const e = await creerPnj(db, id, { page: "gue-sombre" });
    if ((await db.cases.toArray()).some((x) => x.surEntite === e.id && x.source === "secret" && x.type === "pnj")) return e;
  }
}

describe("sauvegarde d'un carnet avec des PNJ générés", () => {
  it("aller-retour identique, et les fichiers abîmés sont refusés", async () => {
    for (const page of ["gue-sombre", "les-ecorces", "compagnie-charbon"]) await creerPnj(db, id, { page });
    const s = JSON.parse(JSON.stringify(await exporterMonde(db, id)));
    const autre = new BaseCarnet(`actions-${n++}`);
    await importerMonde(autre, s);
    expect({ ...(await exporterMonde(autre, id)), exporteLe: "" }).toEqual({ ...s, exporteLe: "" });

    const abimer: ((d: any) => void)[] = [
      (d) => delete d.stats.pv,
      (d) => (d.stats.caracs.for = "fort"),
      (d) => (d.stats.actions = [{ nom: "Lance" }]),
      (d) => delete d.apparence.marques,
      (d) => (d.apparence.objets[0].visible = "tous"),
      (d) => (d.pnj.lieu = "nulle-part"),
      (d) => (d.pnj.secret = null),
      (d) => (d.pnj.peuple = "dragon"),
      (d) => delete d.pnj.relations,
      (d) => (d.faits[0].element = "taille"),
    ];
    const avant = await photo();
    for (const casser of abimer) {
      const brut = structuredClone(s);
      casser(brut.entites.at(-1).donnees);
      await expect(importerMonde(db, brut, true), String(casser)).rejects.toThrow();
      expect(await photo()).toEqual(avant);
    }
  });
});
