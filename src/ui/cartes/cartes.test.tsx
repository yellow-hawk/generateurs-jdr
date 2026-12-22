// Les cartes : géographie stable, étiquettes lisibles, et rien du MJ dans ce que voient les joueurs (20 mondes, 50 donjons).
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { planVu, TAILLES_DONJON, TYPES_DONJON } from "../../core/donjon";
import { construireExemple } from "../../core/exemple";
import { SOI, type Redaction } from "../../core/monde";
import { filtrerPourVue, type ContenuMonde, type Vue } from "../../core/vue";
import { carteGuilde } from "../../gen/carte/guilde";
import { regionDe } from "../../gen/carte/region";
import { ecrireDonjon } from "../../gen/donjon/rediger";
import { ecrireLieu } from "../../gen/lieu/generer";
import { compter } from "../../gen/rencontre/bestiaire";
import { CarnetContexte, donneesPourVue, type Route } from "../contexte";
import { PageCartes } from "../pages/PageCartes";
import { PageEntite } from "../pages/PageEntite";
import { PleinEcran } from "../composants/PleinEcran";
import { cartesDe, type CarteDispo } from "./catalogue";
import { avecPapillon, touche, type Dessin, type El } from "./toile";

const rien = () => {};
function ranger(c: ContenuMonde, id: string, type: "donjon" | "lieu", p: Redaction, graine: string): void {
  const mondeId = c.monde.id;
  const soi = (x: string) => (x === SOI ? id : x);
  c.entites.push({ id, mondeId, type, nom: p.nom, donnees: p.donnees, creeSeance: 7, graine, folio: 200 + c.entites.length * 2, ...(p.mjSeul ? { mjSeul: true } : {}) });
  c.liens.push(...p.liens.map((l) => ({ ...l, mondeId, de: soi(l.de), vers: soi(l.vers) })));
  c.cases.push(...p.cases.map((x) => ({ ...x, mondeId, surEntite: id })));
}
/** Un monde par graine : les pages de l'exemple, une autre géographie, et deux lieux et un donjon de plus. */
function monde(i: number): ContenuMonde {
  const c: ContenuMonde = construireExemple();
  if (i) c.monde.graine = `MONDE-${i}`;
  if (i % 3 === 1) c.monde.description = "Un pays de marais et de tourbe.";
  for (const k of [0, 1]) {
    const graine = `monde/${i}/lieu/${k}`;
    ranger(c, `lieu-${k}`, "lieu", ecrireLieu({ contenu: c, graine, page: "gue-sombre" }), graine);
  }
  const graine = `monde/${i}/donjon`;
  ranger(c, "donjon-neuf", "donjon", ecrireDonjon({ contenu: c, graine, page: "gue-sombre", contraintes: { taille: "petite" } }), graine);
  c.entites.at(-1)!.donnees.donjon!.explorees = ["s1"];
  return c;
}
const mondes = Array.from({ length: 20 }, (_, i) => monde(i));

/** Cartes et région d'un monde, calculées une fois par vue, comme dans l'application. */
const memoCartes = new Map<ContenuMonde, Partial<Record<Vue, CarteDispo[]>>>();
function cartes(c: ContenuMonde, vue: Vue): CarteDispo[] {
  const m = memoCartes.get(c) ?? {};
  memoCartes.set(c, m);
  return (m[vue] ??= cartesDe(c, vue));
}
const memoRegion = new Map<ContenuMonde, ReturnType<typeof regionDe>>();
const region1 = (c: ContenuMonde) => memoRegion.get(c) ?? (memoRegion.set(c, regionDe(c)), memoRegion.get(c)!);

function page(contenu: ContenuMonde, vue: Vue, route: Route, el: React.ReactNode): string {
  return renderToStaticMarkup(
    <CarnetContexte.Provider value={{ ...donneesPourVue(contenu, vue), cartes: () => cartes(contenu, vue), route, aller: rien, basculerVue: rien, creerIci: rien, ouvrirMonde: rien }}>{el}</CarnetContexte.Provider>,
  ).replaceAll("&#x27;", "'").replaceAll("&quot;", '"');
}
const fautes = (d: Dessin): string[] => {
  const out: string[] = [];
  d.etiquettes.forEach((a, i) => {
    for (const b of d.etiquettes.slice(i + 1)) if (touche(a, b)) out.push(`${a.texte} / ${b.texte}`);
    for (const o of d.obstacles) if (!o.souple && touche(a, o)) out.push(`${a.texte} sur un signe ou sur l'eau`);
    if (a.x0 < 0 || a.y0 < 0 || a.x1 > avecPapillon(d).w || a.y1 > d.h) out.push(`${a.texte} sort de la feuille`);
  });
  return [...new Set(out)];
};

describe("géographie", () => {
  it("un lieu ajouté ne déplace aucun des autres, et la rivière ne bouge pas", () => {
    for (const c of mondes.slice(0, 10)) {
      const avant = region1(c);
      const plus = structuredClone(c);
      const graine = `ajout/${c.monde.graine}`;
      ranger(plus, "ajout", "lieu", ecrireLieu({ contenu: c, graine, page: "gue-sombre", contraintes: { genre: "hameau" } }), graine);
      const apres = regionDe(plus);
      expect(apres.riviere.trace).toEqual(avant.riviere.trace);
      expect(apres.points.filter((p) => p.id !== "ajout").map((p) => [p.id, p.p])).toEqual(avant.points.map((p) => [p.id, p.p]));
      expect(apres.routes.filter((r) => r.de !== "ajout" && r.vers !== "ajout")).toEqual(avant.routes);
    }
  });
  it("deux lieux ne sont jamais l'un sur l'autre", () => {
    for (const c of mondes) {
      const p = region1(c).points.filter((x) => x.zone === undefined);
      for (const [i, a] of p.entries()) for (const b of p.slice(i + 1)) expect(Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]), `${c.monde.graine} : ${a.nom}, ${b.nom}`).toBeGreaterThan(0.06);
    }
  });
});

describe("dessin", () => {
  it("20 mondes, relevé, carte de guilde et plans, joueurs et MJ, grand et petit écran : aucune étiquette n'en recouvre une autre", () => {
    const out: string[] = [];
    for (const [i, c] of mondes.entries()) for (const vue of ["joueurs", "mj"] as const) for (const k of cartes(c, vue)) for (const bas of i % 2 ? [false] : [false, true]) if (k.dessiner) out.push(...fautes(k.dessiner(bas)).map((f) => `${c.monde.graine} ${k.titre} ${vue}${bas ? " bas" : ""} : ${f}`));
    expect(out).toEqual([]);
  }, 30000);
  it("sur le relevé, presque tous les lieux publics portent leur nom", () => {
    let [noms, manquent] = [0, 0];
    for (const c of mondes) {
      const t = cartes(c, "joueurs").find((k) => k.sorte === "releve")!.dessiner!().etiquettes.map((e) => e.texte);
      for (const p of region1(c).points.filter((x) => !x.reserve)) {
        noms++;
        if (!t.some((x) => x.replace(/\s\?$/, "") === p.nom)) manquent++;
      }
    }
    console.log(`noms sans place : ${manquent} sur ${noms}`);
    expect(manquent / noms).toBeLessThan(0.05);
  }, 20000);
  it("même carnet, même dessin", () => {
    for (const i of [0, 7]) for (const vue of ["joueurs", "mj"] as const) expect(cartesDe(monde(i), vue).map((k) => k.dessiner?.())).toEqual(cartesDe(monde(i), vue).map((k) => k.dessiner?.()));
  });
  it("carte de guilde : deux à quatre erreurs, toutes expliquées, et la même impression pour tout le monde", () => {
    for (const c of mondes) {
      const [j, mj] = [carteGuilde(c, "joueurs"), carteGuilde(c, "mj")];
      expect(j.erreurs).toBeUndefined();
      expect(mj.erreurs!.length).toBeGreaterThanOrEqual(2);
      expect(mj.erreurs!.length).toBeLessThanOrEqual(4);
      expect(mj.erreurs!.every((e) => e.verite && e.motif && e.dd)).toBe(true);
      const { erreurs, ...imprime } = mj;
      expect(imprime).toEqual(j);
      expect(erreurs).toBeTruthy();
      expect(j.vente).toMatch(/\d+ p[ao]/);
    }
  });
});

const garance = (els: El[]): boolean => els.some((e) => ("c" in e && e.c === "garance") || ("dans" in e && garance(e.dans)));

describe("version joueurs", () => {
  it("20 mondes : ni page réservée, ni encre du MJ, ni erreur, ni galerie sur les cartes", () => {
    for (const c of mondes) {
      const region = region1(c);
      const reserves = c.entites.filter((e) => e.mjSeul).map((e) => e.nom);
      const erreurs = carteGuilde(c, "mj").erreurs!.flatMap((e) => [e.titre, e.verite, e.motif, e.dd]);
      const secrets = [...reserves, ...erreurs, ...region.galeries.map((g) => g.texte)];
      for (const k of cartes(c, "joueurs")) {
        expect(k.caches).toEqual([]);
        if (k.dessiner) expect(garance(k.dessiner().els), `${c.monde.graine} ${k.titre}`).toBe(false);
        const html = page(c, "joueurs", { ecran: "cartes", id: k.id }, <PageCartes id={k.id} />);
        expect(secrets.filter((s) => html.includes(s)), `${c.monde.graine} ${k.titre}`).toEqual([]);
        if (k.dessiner) expect(secrets.filter((s) => renderToStaticMarkup(<PleinEcran dessiner={k.dessiner!} titre={k.titre} fermer={rien} />).includes(s))).toEqual([]);
      }
      // Le témoin : ces mêmes secrets sont bien là pour le MJ.
      const mj = cartes(c, "mj").map((k) => page(c, "mj", { ecran: "cartes", id: k.id }, <PageCartes id={k.id} />)).join();
      expect(erreurs.filter((s) => !mj.toLowerCase().includes(s.toLowerCase()))).toEqual([]);
      expect(garance(cartes(c, "mj")[0]!.dessiner!().els)).toBe(true);
    }
  }, 40000);

  it("50 donjons : aucun secret dans la page, le plan ni le plein écran ; tout y est pour le MJ", () => {
    // Un carnet réduit à un bourg : la carte de la région n'est pas l'objet de ce test.
    const base: ContenuMonde = construireExemple();
    base.entites = base.entites.filter((e) => e.id === "gue-sombre");
    base.liens = [];
    base.cases = [];
    let controles = 0;
    for (let i = 0; i < 50; i++) {
      const c = structuredClone(base) as ContenuMonde;
      const graine = `donjon-joueurs/${i}`;
      ranger(c, "d", "donjon", ecrireDonjon({ contenu: base, graine, page: "gue-sombre", contraintes: { type: TYPES_DONJON[i % 6], taille: TAILLES_DONJON[i % 3], niveau: 1 + (i % 10) } }), graine);
      const e = c.entites.at(-1)!;
      const d = e.donnees.donjon!;
      const vues = d.salles.filter((s) => !s.secrete).slice(0, i % 5);
      d.explorees = vues.map((s) => s.id);
      const rendre = (vue: Vue) => {
        const v = filtrerPourVue(c, vue).entites.find((x) => x.id === "d");
        const k = cartes(c, vue).find((x) => x.donjon === "d");
        return [v ? page(c, vue, { ecran: "page", id: "d" }, <PageEntite entite={v} />) : "", k ? page(c, vue, { ecran: "cartes", id: k.id }, <PageCartes id={k.id} />) : "", k?.dessiner ? renderToStaticMarkup(<PleinEcran dessiner={k.dessiner} titre={k.titre} fermer={rien} />) : ""].join("\n").replaceAll("&#x27;", "'");
      };
      const html = rendre("joueurs");
      if (!vues.length) {
        // Rien exploré : les joueurs ignorent jusqu'au nom du lieu.
        expect(html).not.toContain(e.nom);
        continue;
      }
      const vu = new Set(d.explorees);
      const secrets = [
        d.batisseur, ...d.eres.map((x) => x.texte), ...d.occupants.flatMap((o) => [o.nom, o.pourquoi, o.ecologie]),
        ...d.salles.flatMap((s) => [
          s.raison, ...s.traces, ...s.notes, ...(vu.has(s.id) ? [] : [s.lecture]),
          ...(s.combat ? [s.combat.activite, s.combat.issue, ...s.combat.groupes.map((g) => compter(g.id, g.n))] : []),
          ...(s.piege ? [s.piege.nom, s.piege.declencheur, s.piege.indice, s.piege.effet, s.piege.pourquoi] : []), ...(s.butin ? [s.butin.provenance, ...s.butin.lignes] : []),
        ]),
        ...d.passages.flatMap((p) => (p.secret ? [p.secret.indice] : [])), ...d.acces.flatMap((a) => (a.secret ? [a.nom, a.secret.indice] : [])),
      ].filter((s) => s.length > 7);
      controles += secrets.length;
      const ou = `${graine} (${d.type}, ${vues.length} salles vues)`;
      expect(secrets.filter((s) => html.includes(s)), ou).toEqual([]);
      expect(html, ou).not.toMatch(/danger|DD \d|Investigation|Piège|verrouill|FP \d| PX/i);
      // Les noms de salles sont courts : on regarde les textes entiers du plan et ses libellés.
      const plan = planVu(d, "joueurs");
      const caches = d.salles.filter((s) => !vu.has(s.id)).map((s) => s.nom);
      expect(plan.salles.map((s) => s.nom).sort(), ou).toEqual(vues.map((s) => s.nom).sort());
      expect(JSON.stringify(plan), ou).not.toMatch(/"mj"|"secret"|"numero"|"danger"|"verrou"/);
      const textes = [...html.matchAll(/>([^<>]+)</g), ...html.matchAll(/(?:aria-label|title)="([^"]*)"/g)].map((m) => m[1]!.trim());
      expect(caches.filter((n) => textes.some((t) => t === n || t.endsWith(`. ${n}`))), ou).toEqual([]);
      if (i % 3 !== 1) continue; // le témoin MJ : un donjon sur trois suffit
      const mj = rendre("mj");
      expect(d.salles.filter((s) => !mj.includes(s.nom)).map((s) => s.nom), ou).toEqual([]);
      expect(d.salles.some((s) => mj.includes(s.raison)) && mj.includes(d.occupants[0]!.ecologie), ou).toBe(true);
    }
    expect(controles).toBeGreaterThan(2000);
  }, 40000);
});
