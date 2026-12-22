// Écriture dans la base : créer, « Autre », explorer, Ctrl+Z, sauvegarde. Deux bases neuves donnent la même chose.
import { beforeEach, describe, expect, it } from "vitest";
import { chargerExempleSiVide } from "../core/exemple";
import { annulerDernier } from "../core/monde";
import { lireSauvegarde } from "../core/sauvegarde";
import { BaseCarnet, exporterMonde, importerMonde } from "../core/stockage";
import type { Entite } from "../core/types";
import { filtrerPourVue } from "../core/vue";
import { cartesDe } from "../ui/cartes/catalogue";
import { autre, creerPage, equiper, explorer, remplir, trouver, visiter } from "./actions";
import { ContrainteImpossible } from "./pnj/erreurs";

let n = 0;
let db: BaseCarnet;
let id: string;
const neuve = async () => {
  const b = new BaseCarnet(`generes-${n++}`);
  return { b, id: await chargerExempleSiVide(b) };
};
beforeEach(async () => ({ b: db, id } = await neuve()));
const trier = <T extends { id: string }>(l: T[]) => [...l].sort((a, b) => (a.id < b.id ? -1 : 1));
const photo = async (b = db) => {
  const s = await exporterMonde(b, id);
  return { monde: s.monde, entites: trier(s.entites), liens: trier(s.liens), cases: trier(s.cases) };
};
const lire = async (e: string) => (await db.entites.get(e))!;
/** Sans l'identifiant, tiré au hasard par le navigateur. */
const anonyme = (x: unknown, ...ids: string[]) => JSON.parse(ids.reduce((t, i) => t.replaceAll(i, "PAGE"), JSON.stringify(x))) as unknown;

describe("créer", () => {
  it("deux bases neuves : même donjon, même dessin", async () => {
    const autreBase = await neuve();
    const d = { type: "donjon", page: "gue-sombre", contraintes: { type: "tombeau", taille: "moyenne" } } as const;
    const [x, y] = [await creerPage(db, id, d), await creerPage(autreBase.b, id, d)];
    expect(x.donnees.donjon!.type).toBe("tombeau");
    expect(anonyme(y, y.id)).toEqual(anonyme(x, x.id));
    const dessins = async (b: BaseCarnet, e: Entite) => cartesDe(await photo(b), "mj").map((c) => anonyme({ t: c.titre, d: c.dessiner?.() }, e.id));
    expect(await dessins(autreBase.b, y)).toEqual(await dessins(db, x));
  });
  it("les quatre types : page remplie, liens dans les deux sens, cases vides, puis Ctrl+Z rend le carnet d'avant", async () => {
    for (const type of ["donjon", "rencontre", "objet", "lieu"] as const) {
      const avant = await photo();
      const e = await creerPage(db, id, { type, page: "gue-sombre" });
      const p = await photo();
      expect(e.nom.length, type).toBeGreaterThan(3);
      const liens = p.liens.filter((l) => l.de === e.id || l.vers === e.id);
      expect(liens.length, type).toBeGreaterThan(0);
      expect(liens.every((l) => l.libelle && l.libelleInverse), type).toBe(true);
      if (type !== "objet") expect(p.cases.some((c) => c.surEntite === e.id), type).toBe(true);
      await annulerDernier(db, id);
      expect(await photo(), type).toEqual(avant);
    }
  });
  it("une case vide de donjon, de rencontre ou de lieu se remplit et disparaît", async () => {
    const cases = (await db.cases.toArray()).filter((c) => ["donjon", "rencontre", "objet", "lieu"].includes(c.type));
    expect(cases.length).toBeGreaterThan(0);
    for (const c of cases) {
      const e = (await remplir(db, c))!;
      expect(e.type).toBe(c.type);
      expect(e.donnees.vide, c.libelle).toBeUndefined();
      expect(await db.cases.get(c.id)).toBeUndefined();
    }
  });
  it("une contrainte impossible n'écrit rien", async () => {
    const avant = await photo();
    await expect(creerPage(db, id, { type: "donjon", contraintes: { type: "tombeau", peuplement: "geants", niveau: 1 } })).rejects.toBeInstanceOf(ContrainteImpossible);
    expect(await photo()).toEqual(avant);
  });
});

describe("« Autre »", () => {
  it("sur une salle : elle seule change", async () => {
    const e = await creerPage(db, id, { type: "donjon", page: "gue-sombre", contraintes: { taille: "grande", niveau: 5 } });
    const d = e.donnees.donjon!;
    const s = d.salles.find((x) => x.combat)!;
    const avant = await photo();
    const f = (await autre(db, e.id, s.id)).donnees.donjon!;
    expect(f.salles.find((x) => x.id === s.id)).not.toEqual(s);
    expect(f.salles.map((x) => [x.id, x.nom, x.rect])).toEqual(d.salles.map((x) => [x.id, x.nom, x.rect]));
    expect(f.salles.filter((x, i) => JSON.stringify(x.combat?.groupes) !== JSON.stringify(d.salles[i]!.combat?.groupes)).every((x) => x.id === s.id)).toBe(true);
    await annulerDernier(db, id);
    expect(await photo()).toEqual(avant);
  });
  it("sur les occupants : le plan et les salles vues restent", async () => {
    const e = await creerPage(db, id, { type: "donjon", page: "gue-sombre", contraintes: { type: "mine" } });
    await explorer(db, e.id, "s1");
    const f = (await autre(db, e.id, "occupants")).donnees.donjon!;
    expect(f.occupants).not.toEqual(e.donnees.donjon!.occupants);
    expect(f.passages.map((p) => p.cases)).toEqual(e.donnees.donjon!.passages.map((p) => p.cases));
    expect(f.explorees).toEqual(["s1"]);
  });
  it("sur une rencontre et un trésor : un élément change, les autres non", async () => {
    const r = await creerPage(db, id, { type: "rencontre", page: "gue-sombre" });
    const t = (await autre(db, r.id, "terrain")).donnees.rencontre!;
    const x = r.donnees.rencontre!;
    expect([t.groupes, t.but, t.issue, t.signe]).toEqual([x.groupes, x.but, x.issue, x.signe]);
    const o = await creerPage(db, id, { type: "objet", page: "gue-sombre" });
    const p = (await autre(db, o.id, "contenu")).donnees.tresor!;
    expect(p.histoire).toBe(o.donnees.tresor!.histoire);
    expect(p.lignes.concat(String(p.po))).not.toEqual(o.donnees.tresor!.lignes.concat(String(o.donnees.tresor!.po)));
  });
});

describe("ce que les joueurs découvrent", () => {
  it("la page d'un donjon apparaît avec sa première salle vue, et disparaît si on se ravise", async () => {
    const e = await creerPage(db, id, { type: "donjon", page: "gue-sombre" });
    const vus = async () => filtrerPourVue(await photo(), "joueurs").entites.find((x) => x.id === e.id);
    expect(await vus()).toBeUndefined();
    await explorer(db, e.id, "s1");
    expect((await vus())!.donnees.plan!.salles.length).toBe(1);
    expect((await vus())!.donnees.donjon).toBeUndefined();
    await explorer(db, e.id, "s1");
    expect(await vus()).toBeUndefined();
  });
  it("entrer dans une salle cachée révèle son passage ; un passage se trouve et s'oublie", async () => {
    const e = await creerPage(db, id, { type: "donjon", page: "gue-sombre", contraintes: { taille: "grande" } });
    const s = e.donnees.donjon!.salles.find((x) => x.secrete)!;
    const p = (d: Entite) => d.donnees.donjon!.passages.find((x) => x.secret && x.vers === s.id)!;
    const f = await explorer(db, e.id, s.id);
    expect(p(f).secret!.trouve).toBe(true);
    expect(p(await trouver(db, e.id, p(f).id)).secret!.trouve).toBe(false);
  });
  it("un lieu visité prend son rang sur le relevé", async () => {
    const avant = await lire("les-ecorces");
    const e = await visiter(db, "les-ecorces");
    expect(e.donnees.visite).toBe(5);
    expect((await visiter(db, "les-ecorces")).donnees).toEqual(avant.donnees);
  });
  it("un donjon écrit à la main reçoit un plan sans perdre son texte", async () => {
    const e = await lire("tumulus-six");
    const f = await equiper(db, e.id);
    expect(f.nom).toBe(e.nom);
    expect(f.donnees.donjon!.salles.length).toBeGreaterThan(3);
    expect(f.donnees.resume).toEqual(e.donnees.resume);
    expect(f.donnees.texte).toEqual(e.donnees.texte);
    const liens = (await db.liens.toArray()).filter((l) => l.de === e.id || l.vers === e.id);
    expect(liens.length).toBeGreaterThan(0);
  });
});

describe("sauvegarde", () => {
  it("aller et retour, avec les quatre types", async () => {
    for (const type of ["donjon", "rencontre", "objet", "lieu"] as const) await creerPage(db, id, { type, page: "gue-sombre" });
    const avant = await photo();
    const texte = JSON.stringify(await exporterMonde(db, id));
    const b = new BaseCarnet(`generes-${n++}`);
    const lu = await importerMonde(b, lireSauvegarde(JSON.parse(texte)));
    const s = await exporterMonde(b, typeof lu === "string" ? lu : id);
    expect(trier(s.entites).map((e) => [e.nom, e.donnees])).toEqual(avant.entites.map((e) => [e.nom, e.donnees]));
  });
  it("un donjon abîmé est refusé, avec l'endroit précis", async () => {
    const e = await creerPage(db, id, { type: "donjon", page: "gue-sombre" });
    const abimer = async (f: (d: NonNullable<Entite["donnees"]["donjon"]>) => void) => {
      const s = JSON.parse(JSON.stringify(await exporterMonde(db, id))) as Awaited<ReturnType<typeof exporterMonde>>;
      f(s.entites.find((x) => x.id === e.id)!.donnees.donjon!);
      return () => lireSauvegarde(s);
    };
    expect(await abimer(() => {})).not.toThrow();
    expect(await abimer((d) => void (d.salles[0]!.combat = { groupes: [{ id: "licorne", n: 1 }] } as never))).toThrow(/donnees\.donjon/);
    expect(await abimer((d) => void (d.passages[0]!.vers = "s99"))).toThrow(/donnees\.donjon/);
    expect(await abimer((d) => void d.explorees.push("s99"))).toThrow(/donnees\.donjon/);
  });
});
