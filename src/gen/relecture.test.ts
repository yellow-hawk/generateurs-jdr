// Écarts relevés en relecture (service D3) : ce que les joueurs savent déjà, cartes bien remplies, trésors.
import { beforeEach, describe, expect, it } from "vitest";
import { chargerExempleSiVide, construireExemple } from "../core/exemple";
import { annulerDernier, SOI, type Redaction } from "../core/monde";
import { BaseCarnet, exporterMonde } from "../core/stockage";
import { filtrerPourVue, type ContenuMonde } from "../core/vue";
import { cartesDe } from "../ui/cartes/catalogue";
import { repereDe, routeVersHash } from "../ui/contexte";
import { autre, creerPage, equiper, explorer } from "./actions";
import { carteGuilde } from "./carte/guilde";
import { regionDe } from "./carte/region";
import { ecrireDonjon } from "./donjon/rediger";
import { ecrireLieu } from "./lieu/generer";
import { GEMMES, OBJETS_ART } from "./tresor/butin";
import { ecrireTresor } from "./tresor/generer";

let n = 0;
let db: BaseCarnet;
let id: string;
beforeEach(async () => {
  db = new BaseCarnet(`relecture-${n++}`);
  id = await chargerExempleSiVide(db);
});
const joueurs = async () => filtrerPourVue(await exporterMonde(db, id), "joueurs");

describe("écart 2 : « Autre plan »", () => {
  it("aucune salle ne passe pour vue, le lieu reste connu, et Ctrl+Z rend tout", async () => {
    for (let k = 0; k < 20; k++) {
      const e = await creerPage(db, id, { type: "donjon", page: "gue-sombre", variante: k, contraintes: { taille: "grande" } });
      for (const s of e.donnees.donjon!.salles.slice(0, 6)) await explorer(db, e.id, s.id);
      const vues = (await db.entites.get(e.id))!.donnees.donjon!.explorees;
      expect(vues.length).toBe(6);
      const f = await autre(db, e.id, "plan");
      expect(f.donnees.donjon!.explorees).toEqual([]);
      expect(f.donnees.donjon!.passages.some((p) => p.secret?.trouve)).toBe(false);
      const vu = (await joueurs()).entites.find((x) => x.id === e.id);
      expect(vu, "le lieu reste connu").toBeDefined();
      expect(vu!.donnees.plan).toBeUndefined();
      expect(vu!.donnees.donjon).toBeUndefined();
      await annulerDernier(db, id);
      expect((await db.entites.get(e.id))!.donnees.donjon!.explorees).toEqual(vues);
    }
  });
});

describe("écart 3 : un lieu connu le reste", () => {
  it("« Dessiner son plan » : même page, même nom, même place sur les cartes des joueurs, sans plan", async () => {
    const avant = await joueurs();
    const place = async () => regionDe(await exporterMonde(db, id)).points.map((p) => [p.id, p.p, p.reserve]);
    const [points, guilde] = [await place(), carteGuilde(await exporterMonde(db, id), "joueurs")];
    const e = await equiper(db, "tumulus-six");
    expect(e.donnees.donjon!.type, "le plan suit le nom écrit").toBe("tombeau");
    const apres = await joueurs();
    expect(apres.entites.find((x) => x.id === "tumulus-six")!.donnees).toEqual(avant.entites.find((x) => x.id === "tumulus-six")!.donnees);
    expect(await place()).toEqual(points);
    expect(carteGuilde(await exporterMonde(db, id), "joueurs")).toEqual(guilde);
    expect(cartesDe(await exporterMonde(db, id), "joueurs").some((c) => c.donjon === "tumulus-six")).toBe(false);
    // Une fois exploré, il ne bouge toujours pas.
    await explorer(db, "tumulus-six", "s1");
    expect((await place()).map(([i, p]) => [i, p])).toEqual(points.map(([i, p]) => [i, p]));
  });
  it("un donjon jamais annoncé, lui, reste caché ; son adresse neutre ne dit ni son type ni son nom", async () => {
    const e = await creerPage(db, id, { type: "donjon", page: "gue-sombre" });
    expect((await joueurs()).entites.some((x) => x.id === e.id)).toBe(false);
    for (const r of [{ ecran: "page", id: e.id }, { ecran: "cartes", id: `plan-${e.id}` }] as const) {
      const h = routeVersHash({ ecran: "repere", cle: repereDe(r, "BRULIS-0417") });
      expect(h).toMatch(/^#\/r\/[a-z0-9]+$/);
      expect(h).not.toMatch(/donjon|plan/);
    }
  });
});

// ---------- cartes bien remplies
function ranger(c: ContenuMonde, i: string, type: "donjon" | "lieu", p: Redaction, graine: string): void {
  const mondeId = c.monde.id;
  const soi = (x: string) => (x === SOI ? i : x);
  c.entites.push({ id: i, mondeId, type, nom: p.nom, donnees: p.donnees, creeSeance: 7, graine, folio: 200 + c.entites.length * 2 });
  c.liens.push(...p.liens.map((l) => ({ ...l, mondeId, de: soi(l.de), vers: soi(l.vers) })));
}
const publics = (c: ContenuMonde) => regionDe(c).points.filter((p) => !p.reserve);
/** L'exemple dans une autre géographie, rempli jusqu'à `lieux` lieux sur la carte. */
function pays(graine: number, lieux: number): ContenuMonde {
  const c: ContenuMonde = construireExemple();
  c.monde.graine = `PAYS-${graine}`;
  let visite = 5;
  for (let k = 0; publics(c).length < lieux; k++) {
    const g = `pays/${graine}/${k}`;
    const page = k % 3 && k > 3 ? `x${k - 3}` : "gue-sombre";
    if (k % 5 === 4) {
      const d = ecrireDonjon({ contenu: c, graine: g, page, contraintes: { taille: "petite" } });
      d.donnees.donjon!.explorees = ["s1"];
      ranger(c, `x${k}`, "donjon", d, g);
    } else ranger(c, `x${k}`, "lieu", ecrireLieu({ contenu: c, graine: g, page, contraintes: { genre: (["hameau", "ferme", "moulin", "tour", "hameau", "lande", "foret"] as const)[k % 7] } }), g);
    if (k % 2) c.entites.at(-1)!.donnees.visite = visite++;
  }
  return c;
}

describe("écart 6 : cartes jusqu'à 25 lieux", () => {
  it("tous les noms y sont, sur la carte ou dans sa légende numérotée ; écritures d'au moins 13 px", () => {
    const manquent: string[] = [];
    const petites: string[] = [];
    let [noms, numeros] = [0, 0];
    for (const lieux of [10, 15, 20, 25])
      for (const graine of [0, 1, 2]) {
        const c = pays(graine, lieux);
        const l = publics(c).map((p) => p.nom);
        for (const vue of ["joueurs", "mj"] as const)
          for (const bas of [false, true])
            for (const k of cartesDe(c, vue).slice(0, 2)) {
              const d = k.dessiner!(bas);
              const t = d.etiquettes.map((e) => e.texte.toLowerCase().replace(/\u00a0/g, " "));
              const ou = `${graine}, ${lieux} lieux, ${k.sorte}, ${vue}${bas ? ", écran bas" : ""}`;
              noms += l.length;
              for (const x of l) if (!t.some((y) => y.includes(x.toLowerCase()))) manquent.push(`${ou} : ${x}`);
              // Chaque numéro posé a sa ligne de légende.
              const num = t.filter((y) => /^\d+$/.test(y));
              numeros += num.length;
              for (const x of num) expect(t.some((y) => y.includes(`${x}. `)), `${ou}, numéro ${x}`).toBe(true);
              // Hauteur de la carte à l'écran, mesurée dans l'application : 687 px en 1440x900, 577 px en 1366x768.
              const e = (bas ? 577 : 687) / d.h;
              const taille = [...JSON.stringify(d.els).matchAll(/"lignes":\["([^"]+)[^\]]*\],"t":([\d.]+)/g)].map((m) => Number(m[2]) * e);
              petites.push(...taille.filter((x) => x < 13).map((x) => `${ou} : ${x.toFixed(1)} px`));
            }
      }
    console.log(`noms : ${noms}, dont ${numeros} par un numéro`);
    expect(manquent).toEqual([]);
    expect([...new Set(petites)]).toEqual([]);
    expect(numeros / noms).toBeLessThan(0.2);
  }, 90000);
  it("la mention « fermé » est dans le même bloc que le nom de son lieu", () => {
    for (const graine of [0, 1, 2]) {
      const c = pays(graine, 12);
      const [ferme] = Object.entries(carteGuilde(c, "joueurs").mentions).find(([, m]) => m.startsWith("(ferm"))!;
      const nom = c.entites.find((e) => e.id === ferme)!.nom.split(",")[0]!;
      const t = cartesDe(c, "joueurs")[1]!.dessiner!().etiquettes.map((e) => e.texte.replace(/\u00a0/g, " "));
      const avec = t.filter((x) => x.includes("sans intérêt"));
      expect(avec.length).toBe(1);
      expect(avec[0]!.toLowerCase()).toContain(nom.toLowerCase());
    }
  });
  it("vingt-quatre ajouts : la carte de la guilde ne change ni ses mensonges, ni la place d'un lieu imprimé", () => {
    for (let k = 0; k < 24; k++) {
      const c = pays(k % 4, 6 + (k % 6) * 2);
      const avant = carteGuilde(c, "mj");
      const g = `ajout/${k}`;
      const plus = structuredClone(c);
      if (k % 2) {
        const d = ecrireDonjon({ contenu: c, graine: g, page: "gue-sombre", contraintes: { taille: "petite" } });
        d.donnees.donjon!.explorees = ["s1"];
        ranger(plus, "neuf", "donjon", d, g);
      } else ranger(plus, "neuf", "lieu", ecrireLieu({ contenu: c, graine: g, page: "gue-sombre", contraintes: { genre: "hameau" } }), g);
      const apres = carteGuilde(plus, "mj");
      const place = (x: typeof avant) => x.region.points.filter((p) => p.id !== "neuf").map((p) => [p.id, p.p]);
      expect(place(apres), `ajout ${k}`).toEqual(place(avant));
      expect(apres.mentions, `ajout ${k}`).toEqual(avant.mentions);
      expect(apres.parcelles, `ajout ${k}`).toEqual(avant.parcelles);
      const mensonges = (x: typeof avant) => x.erreurs!.filter((e) => e.sorte !== "echelle").map((e) => [e.titre, e.verite, e.p]);
      expect(mensonges(apres), `ajout ${k}`).toEqual(expect.arrayContaining(mensonges(avant)));
    }
  }, 30000);
  it("le trajet du relevé s'arrête aux cinq dernières étapes, et aucune tente n'est dans la rivière", () => {
    for (const graine of [0, 1, 2, 3]) {
      const c = pays(graine, 20);
      const d = cartesDe(c, "joueurs")[0]!.dessiner!();
      const riv = regionDe(c).riviere.trace.map(([x, y]) => [14 + x * 462, 26 + y * 660] as const);
      const tentes = d.etiquettes.filter((e) => /^nuit \d/.test(e.texte)).length;
      expect(tentes).toBeLessThanOrEqual(3);
      // Une tente : un petit lavis de terre, triangulaire, posé loin des signes.
      for (const o of d.obstacles.filter((b) => b.x1 - b.x0 === 16 && b.y1 - b.y0 === 16)) for (const [x, y] of riv) expect(x > o.x0 && x < o.x1 && y > o.y0 && y < o.y1).toBe(false);
    }
  });
});

describe("écart 8 : pierres et objets de valeur du projet", () => {
  // Paliers habituels des tables publiées : les nôtres n'en reprennent aucun.
  const PALIERS = new Set([10, 25, 50, 100, 250, 500, 750, 1000, 2500, 5000, 7500]);
  it("aucun prix sur un palier publié, aucune pierre des listes connues à son prix", () => {
    expect([...GEMMES.map(([v]) => v), ...Object.values(OBJETS_ART).flatMap((l) => l.map(([v]) => v))].filter((v) => PALIERS.has(v))).toEqual([]);
    expect(GEMMES.flatMap(([, l]) => l.map(([x]) => x)).filter((x) => /quartz|malachite|œil de tigre|turquoise|cornaline|pierre de lune|onyx|jaspe|perle$|améthyste|topaze|péridot|azurite|lapis|obsidienne|jade/i.test(x))).toEqual([]);
  });
});

describe("trésors", () => {
  it("au niveau de la rencontre ou du donjon qui le garde, pas à celui du carnet", async () => {
    for (const type of ["rencontre", "donjon"] as const) {
      const e = await creerPage(db, id, { type, page: "gue-sombre", contraintes: { niveau: 10, personnages: 5 } });
      const contenu = await exporterMonde(db, id);
      const t = ecrireTresor({ contenu, graine: "t", page: e.id });
      expect([t.choix.niveau, t.choix.personnages]).toEqual([10, 5]);
      expect(t.choix.po).toBeGreaterThan(300);
      expect(JSON.stringify(t.donnees.resume)).toContain("niveau 10");
    }
  });
  it("les verbes s'accordent avec la page citée", () => {
    const c = construireExemple() as ContenuMonde;
    c.entites = c.entites.filter((e) => e.type !== "lieu" || e.id === "les-ecorces");
    const l = Array.from({ length: 60 }, (_, i) => JSON.stringify(ecrireTresor({ contenu: c, graine: `v/${i}`, page: "les-ecorces" }).donnees));
    expect(l.some((x) => /Écorces\]\] ont payé/.test(x))).toBe(true);
    expect(l.filter((x) => /Écorces\]\] (a|offre|déclare)\b|\{[^"}]*\|/.test(x))).toEqual([]);
  });
});

it("L sur un donjon : le lieu créé est relié, et réservé si le donjon l'est", async () => {
  const d = await creerPage(db, id, { type: "donjon", page: "gue-sombre" });
  const l = await creerPage(db, id, { type: "lieu", page: d.id });
  const liens = (await db.liens.toArray()).filter((x) => x.de === l.id || x.vers === l.id);
  expect(liens.length).toBeGreaterThan(0);
  expect(JSON.stringify((await joueurs()).entites.find((x) => x.id === l.id) ?? "")).not.toContain(d.nom);
});
