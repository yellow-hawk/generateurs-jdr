// Portraits : tout ce que les tables écrivent est dessiné, rien de réservé ne passe chez les joueurs, même graine = même dessin.
import { describe, expect, it } from "vitest";
import { construireExemple } from "../../core/exemple";
import { MINES, PEUPLES, type Apparence } from "../../core/pnj";
import type { Entite } from "../../core/types";
import { filtrerPourVue } from "../../core/vue";
import { remplir } from "../francais";
import { TOUS_METIERS } from "../pnj/metiers";
import { PASSES } from "../pnj/passes";
import { PEUPLES_5E } from "../pnj/peuples";
import { genererPnj } from "../pnj/rediger";
import { COUPES_DESSINEES } from "./cheveux";
import { apparenceDe, deduireApparence } from "./deduire";
import { decrirePortrait } from "./decrire";
import { ficheDe } from "./details";
import { dessinerPortrait, type Portrait } from "./dessiner";
import { CARRURES_DESSINEES, COULEURS_DESSINEES } from "./morphologie";
import { GARANCE } from "./pinceau";
import { versSvg } from "./svg";
import { TENUES } from "./tenue";
import { EXPRESSIONS } from "./visage";

const LIEUX = ["gue-sombre", "charbonniere-combe", "les-ecorces", "bois-vieille-coupe", "auberge-bac", "la-gaffe"];
const contenu = construireExemple();
/** 500 PNJ, tous peuples, dans l'exemple. */
const PNJ: Entite[] = Array.from({ length: 500 }, (_, i) => {
  const graine = `portrait/${i}`;
  const p = genererPnj({ contenu, graine, lieu: LIEUX[i % LIEUX.length], contraintes: i % 2 ? { peuple: PEUPLES[(i >> 1) % 6] } : undefined });
  return { id: `p${i}`, mondeId: contenu.monde.id, type: "pnj", nom: p.nom, donnees: p.donnees, creeSeance: 1, graine, folio: 100 + i };
});
const joueurs = filtrerPourVue({ ...contenu, entites: PNJ, liens: [], cases: [] }, "joueurs").entites;
const svg = (p: Portrait) => versSvg(p.figure) + versSvg(p.marge);
const couches = (p: Portrait) => new Set([...p.figure, ...p.marge].filter((c) => c.traces.length).map((c) => c.nom));

describe("tables et dessins", () => {
  const textes = [...PASSES.flatMap((p) => [p.trace, ...p.secrets.map((s) => s.trace)]).map((t) => t.texte), ...TOUS_METIERS.map((m) => m.objet[0])];
  it("chaque marque et chaque objet des tables a sa fiche exacte, au masculin et au féminin", () => {
    expect(textes.length).toBeGreaterThan(140);
    for (const t of textes) for (const g of ["m", "f"] as const) {
      const x = remplir(t, g);
      const f = ficheDe(x);
      expect(f?.corps ?? f?.croquis, x).toBeTruthy();
      expect(f!.note.length, x).toBeLessThanOrEqual(28);
    }
  });
  it("deux détails différents n'ont jamais le même dessin", () => {
    expect(new Set(textes.map((t) => ficheDe(remplir(t, "m"))!.id)).size).toBe(new Set(textes).size);
  });
  it("chaque tenue, carrure, couleur de cheveux et mine des tables est connue", () => {
    expect(TOUS_METIERS.map((m) => m.tenue[0]).filter((t) => !TENUES[t])).toEqual([]);
    expect(PEUPLES.flatMap((p) => PEUPLES_5E[p].carrures).filter((c) => !CARRURES_DESSINEES.includes(c))).toEqual([]);
    expect([...PEUPLES.flatMap((p) => PEUPLES_5E[p].cheveux), "blancs", "gris", "grisonnants"].filter((c) => !COULEURS_DESSINEES.includes(c))).toEqual([]);
    expect(MINES.filter((m) => !EXPRESSIONS[m])).toEqual([]);
    expect(PNJ.map((e) => e.donnees.apparence!.cheveux.coupe).filter((c) => !COUPES_DESSINEES[c])).toEqual([]);
  });
  it("la garance reste au MJ : aucun vêtement ne la prend", () => {
    expect(Object.values(TENUES).filter((t) => t.teinte === GARANCE || t.t2 === GARANCE)).toEqual([]);
  });
});

describe("500 PNJ", () => {
  it("toute marque et tout objet a sa couche et sa note, en version MJ comme en version joueurs", () => {
    for (const liste of [PNJ, joueurs])
      for (const e of liste) {
        const a = e.donnees.apparence!;
        const p = dessinerPortrait(a, e.graine);
        const c = couches(p);
        const details = [...a.marques, ...a.objets];
        expect(details.filter((d) => !c.has(`detail:${ficheDe(d.texte)!.id}`)).map((d) => d.texte), e.nom).toEqual([]);
        expect(p.notes.length).toBe(details.length);
        expect(new Set(p.notes.map((n) => n.rangee)).size).toBe(details.length);
        expect(p.nonDessines).toEqual([]);
      }
  });
  it("version joueurs : ni couche, ni note, ni cause, ni garance, ni mot du MJ dans le texte alternatif", () => {
    let reserves = 0;
    joueurs.forEach((e, i) => {
      const complet = PNJ[i]!.donnees.apparence!;
      const p = dessinerPortrait(e.donnees.apparence!, e.graine);
      const sortie = svg(p) + JSON.stringify(p.notes) + decrirePortrait(e.nom, e.donnees.apparence!);
      expect(sortie).not.toContain(GARANCE);
      expect(p.notes.some((n) => n.cause !== undefined || n.mj)).toBe(false);
      for (const d of [...complet.marques, ...complet.objets]) {
        expect(sortie).not.toContain(`(${d.cause!})`);
        if (d.visible !== "mj") continue;
        reserves++;
        const f = ficheDe(d.texte)!;
        for (const mot of [d.texte, f.note, `"${f.id}"`, `:${f.id}"`]) expect(sortie, e.nom).not.toContain(mot);
      }
    });
    expect(reserves).toBeGreaterThan(100);
  });
  it("le visage est le même pour les joueurs et pour le MJ", () => {
    const tete = (p: Portrait) => versSvg(p.figure.filter((c) => ["peau", "traits", "sourcils", "barbe"].includes(c.nom)));
    PNJ.forEach((e, i) => {
      const [x, y] = [dessinerPortrait(e.donnees.apparence!, e.graine), dessinerPortrait(joueurs[i]!.donnees.apparence!, e.graine)];
      expect(tete(x), e.nom).toBe(tete(y));
    });
  });
  it("même PNJ = même portrait ; aucun identifiant SVG, donc aucun doublon possible", () => {
    const vus = new Set<string>();
    for (const e of PNJ) {
      const s = svg(dessinerPortrait(e.donnees.apparence!, e.graine));
      expect(svg(dessinerPortrait(structuredClone(e.donnees.apparence!), e.graine))).toBe(s);
      expect(s).not.toMatch(/\sid=/);
      expect(s).not.toMatch(/NaN|undefined|Infinity/);
      vus.add(s);
    }
    expect(vus.size).toBe(PNJ.length);
  });
  it("moins de 50 ms par portrait", () => {
    const temps = PNJ.map((e) => {
      const t = performance.now();
      svg(dessinerPortrait(e.donnees.apparence!, `${e.graine}/chrono`));
      return performance.now() - t;
    }).sort((x, y) => x - y);
    console.info(`portrait : médiane ${temps[250]!.toFixed(1)} ms, 95 % sous ${temps[475]!.toFixed(1)} ms, pire ${temps[499]!.toFixed(1)} ms`);
    expect(temps[475]!).toBeLessThan(50);
  });
  it("un autre visage ne change que le dessin libre", () => {
    const e = PNJ[3]!;
    const a = e.donnees.apparence!;
    const [x, y] = [dessinerPortrait(a, e.graine), dessinerPortrait({ ...a, visage: 1 }, e.graine)];
    expect(svg(x)).not.toBe(svg(y));
    expect(y.notes.map((n) => n.complet).sort()).toEqual(x.notes.map((n) => n.complet).sort());
  });
});

describe("PNJ écrits à la main", () => {
  it("tous ceux de l'exemple ont un portrait qui montre leurs détails", () => {
    const exemple = contenu.entites.filter((e) => e.type === "pnj" && !e.id.startsWith("p"));
    expect(exemple.length).toBe(4);
    for (const e of exemple) {
      const a = apparenceDe(e)!;
      const p = dessinerPortrait(a, e.graine);
      expect(p.nonDessines, e.nom).toEqual([]);
      expect(p.notes.length).toBe(a.marques.length + a.objets.length);
    }
  });
  it("sans apparence, elle se lit dans le texte public", () => {
    const e = { donnees: { resume: ["Naine, 120 ans.", { texte: " Espionne.", mjSeul: true }, " Forgeronne à Gué-Sombre."], texte: ["Cheveux roux, tressés, une balafre sur la joue. Un médaillon au cou.", { texte: "Un couteau dans la botte.", mjSeul: true }] } };
    const a = deduireApparence(e)!;
    expect(a).toMatchObject({ peuple: "nain", genre: "f", age: 120, cheveux: { couleur: "roux" }, tenue: { texte: "un tablier de cuir criblé de points de feu" } });
    expect(a.objets.map((d) => d.texte)).toEqual(["une balafre sur la joue", "un médaillon au cou"]);
    expect(deduireApparence({ donnees: { vide: true } })).toBeUndefined();
  });
  it("un détail inconnu garde sa note et se signale", () => {
    const a: Apparence = { ...PNJ[0]!.donnees.apparence!, marques: [], objets: [{ texte: "un perroquet empaillé, sans queue", visible: "joueurs" }] };
    const p = dessinerPortrait(a, "x");
    expect(p.notes[0]!.texte).toBe("perroquet empaillé");
    expect(p.nonDessines).toEqual(["un perroquet empaillé, sans queue"]);
  });
});
