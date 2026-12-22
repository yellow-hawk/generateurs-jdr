// Portraits : tout ce que les tables écrivent est dessiné, rien de réservé ne passe chez les joueurs, même graine = même dessin.
import { beforeAll, describe, expect, it } from "vitest";
import { construireExemple } from "../../core/exemple";
import { MINES, PEUPLES, type Apparence } from "../../core/pnj";
import type { Entite } from "../../core/types";
import { filtrerPourVue } from "../../core/vue";
import { remplir } from "../francais";
import { TOUS_METIERS } from "../pnj/metiers";
import { PASSES } from "../pnj/passes";
import { PEUPLES_5E } from "../pnj/peuples";
import { genererPnj } from "../pnj/rediger";
import { COUPES_DESSINEES, lireCoupe } from "./cheveux";
import { apparenceDe, deduireApparence } from "./deduire";
import { decrirePortrait } from "./decrire";
import { CATALOGUE, ficheDe, raccourcir } from "./details";
import { dessinerPortrait, FEUILLE, type Portrait } from "./dessiner";
import { CARRURES_DESSINEES, COULEURS_DESSINEES } from "./morphologie";
import { GARANCE } from "./pinceau";
import { versSvg } from "./svg";
import { TENUES } from "./tenue";
import { partVisible } from "./visibilite";
import { EXPRESSIONS } from "./visage";

/** Part du détail qui doit rester à l'air libre ; ce qui se porte sur le dos dépasse seulement. */
const SEUIL = (id: string) => (["crible", "ballot", "dos-mur"].includes(id) ? 0.15 : 0.4);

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
      expect(f!.note.length, x).toBeLessThanOrEqual(42);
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
  // Dessinés une seule fois, chronométrés au passage.
  const temps: number[] = [];
  const dessiner = (e: Entite) => {
    const t = performance.now();
    const p = dessinerPortrait(e.donnees.apparence!, e.graine);
    temps.push(performance.now() - t);
    return p;
  };
  let mj: Portrait[];
  let pj: Portrait[];
  beforeAll(() => {
    mj = PNJ.map(dessiner);
    pj = joueurs.map(dessiner);
  });

  it("toute marque et tout objet a sa couche et sa note, en version MJ comme en version joueurs", () => {
    for (const [liste, portraits] of [[PNJ, mj], [joueurs, pj]] as const)
      liste.forEach((e, i) => {
        const a = e.donnees.apparence!;
        const p = portraits[i]!;
        const c = couches(p);
        const details = [...a.marques, ...a.objets];
        expect(details.filter((d) => !c.has(`detail:${ficheDe(d.texte)!.id}`)).map((d) => d.texte), e.nom).toEqual([]);
        expect(p.notes.length).toBe(details.length);
        expect(new Set(p.notes.map((n) => n.rangee)).size).toBe(details.length);
        expect(p.nonDessines).toEqual([]);
      });
  });
  it("aucun détail du buste n'est caché par une mèche, une barbe, un vêtement ou un croquis", () => {
    PNJ.forEach((e, i) => {
      for (const d of [...e.donnees.apparence!.marques, ...e.donnees.apparence!.objets]) {
        const f = ficheDe(d.texte)!;
        if (f.corps) expect(partVisible(mj[i]!, f.id), `${e.nom} : ${d.texte}, cheveux ${e.donnees.apparence!.cheveux.coupe}`).toBeGreaterThan(SEUIL(f.id));
      }
    });
  });
  it("version joueurs : ni couche, ni note, ni cause, ni garance, ni mot du MJ dans le texte alternatif", () => {
    let reserves = 0;
    joueurs.forEach((e, i) => {
      const complet = PNJ[i]!.donnees.apparence!;
      const p = pj[i]!;
      const sortie = svg(p) + JSON.stringify(p.notes) + decrirePortrait(e.nom, e.donnees.apparence!);
      expect(sortie.includes(GARANCE)).toBe(false);
      expect(p.notes.some((n) => n.cause !== undefined || n.mj)).toBe(false);
      for (const d of [...complet.marques, ...complet.objets]) {
        expect(sortie.includes(`(${d.cause!})`)).toBe(false);
        if (d.visible !== "mj") continue;
        reserves++;
        const f = ficheDe(d.texte)!;
        for (const mot of [d.texte, f.note, `"${f.id}"`, `:${f.id}"`]) expect(sortie.includes(mot), `${e.nom} : ${mot}`).toBe(false);
      }
    });
    expect(reserves).toBeGreaterThan(100);
  });
  it("le visage est le même pour les joueurs et pour le MJ", () => {
    const tete = (p: Portrait) => versSvg(p.figure.filter((c) => ["peau", "traits", "sourcils", "barbe"].includes(c.nom)));
    PNJ.forEach((e, i) => expect(tete(mj[i]!) === tete(pj[i]!), e.nom).toBe(true));
  });
  it("même PNJ = même portrait ; aucun identifiant SVG, donc aucun doublon possible", () => {
    const vus = new Set<string>();
    PNJ.forEach((e, i) => {
      const s = svg(mj[i]!);
      if (i % 5 === 0) expect(svg(dessinerPortrait(structuredClone(e.donnees.apparence!), e.graine)) === s, e.nom).toBe(true);
      expect(/\sid=|NaN|undefined|Infinity/.test(s), e.nom).toBe(false);
      vus.add(s);
    });
    expect(vus.size).toBe(PNJ.length);
  });
  it("moins de 50 ms par portrait", () => {
    const l = [...temps].sort((x, y) => x - y);
    console.info(`portrait : médiane ${l[500]!.toFixed(1)} ms, 95 % sous ${l[950]!.toFixed(1)} ms, pire ${l[999]!.toFixed(1)} ms`);
    // Médiane : une machine chargée allonge quelques mesures, pas toutes.
    expect(l[500]!).toBeLessThan(50);
  });
  it("les croquis de marge ne touchent pas la tête", () => {
    const bornes = (p: Portrait, noms: string[]) => Math.max(...p.figure.filter((c) => noms.includes(c.nom)).flatMap((c) => c.traces.flatMap((t) => [...t.d.matchAll(/(-?[\d.]+),/g)].map((m) => Number(m[1])))));
    expect(PNJ.flatMap((e, i) => { const x = bornes(mj[i]!, ["peau", "oreille", "cheveux", "couvre-chef", "barbe"]); return x < FEUILLE.marge - 10 - 56 - 3 ? [] : [`${e.nom}, ${e.donnees.apparence!.cheveux.coupe}, ${e.donnees.apparence!.tenue.texte} : ${x}`]; })).toEqual([]);
  });
  it("un autre visage ne change que le dessin libre", () => {
    const e = PNJ[3]!;
    const a = e.donnees.apparence!;
    const [x, y] = [dessinerPortrait(a, e.graine), dessinerPortrait({ ...a, visage: 1 }, e.graine)];
    expect(svg(x)).not.toBe(svg(y));
    for (let v = 1; v < 9; v++) {
      const b = { ...a, marques: [], objets: [], cheveux: { couleur: "bruns", coupe: "sous un foulard" } };
      const [f, g] = [dessinerPortrait(b, "foulard"), dessinerPortrait({ ...b, visage: v }, "foulard")];
      const tissu = (p: Portrait) => p.figure.find((c) => c.nom === "cheveux" && c.sorte === "lavis" && c.traces.length)!.traces.at(-1)!.c;
      // L'oreille proche dit de quel côté il regarde.
      const sens = (p: Portrait) => Math.sign(Number(/M(-?[\d.]+)/.exec(p.figure.find((c) => c.nom === "oreille")!.traces[0]!.d)![1]) - (p.tete.x + p.tete.c / 2));
      expect([tissu(g), sens(g)]).toEqual([tissu(f), sens(f)]);
    }
    expect(y.notes.map((n) => n.complet).sort()).toEqual(x.notes.map((n) => n.complet).sort());
  });
});

describe("coiffure et détail du buste", () => {
  it("toutes les combinaisons : le détail annoncé reste visible", () => {
    const outils = new Map(TOUS_METIERS.map((m) => [m.objet[0], m.tenue[0]]));
    const vu = (texte: string) => ({ texte, visible: "joueurs" as const });
    let n = 0;
    const caches: string[] = [];
    for (const [texte, f] of Object.entries(CATALOGUE)) {
      if (!f.corps || f.id === "chapeau-paille") continue;
      for (const coupe of Object.keys(COUPES_DESSINEES)) {
        n++;
        for (const peuple of f.id === "defense-limee" ? (["orc"] as const) : PEUPLES) {
          // Toutes les paires coiffure et détail, chacune sur la moitié des peuples, en alternance.
          if (++n % 2 && f.id !== "defense-limee") continue;
          const m = TOUS_METIERS[(n * 7) % TOUS_METIERS.length]!;
          const a: Apparence = { peuple, genre: n % 4 < 2 ? "f" : "m", age: 40, ageHumain: [22, 38, 66][n % 3]!, carrure: ["sec", "rond", "large", "menu"][n % 4]!, cheveux: { couleur: "bruns", coupe }, tenue: { texte: outils.get(texte) ?? m.tenue[0], pigment: "ocre" }, marques: [vu(texte)], objets: [vu("deux alliances au même doigt")] };
          const v = partVisible(dessinerPortrait(a, `combi/${n}`), f.id)!;
          if (!(v > SEUIL(f.id))) caches.push(`${f.id}, ${coupe}, ${peuple} : ${v.toFixed(2)}`);
        }
      }
    }
    expect(n).toBeGreaterThan(1500);
    expect(caches).toEqual([]);
  }, 180_000);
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
  it("coiffures et articles des phrases écrites à la main", () => {
    const lu = (texte: string) => deduireApparence({ donnees: { resume: "Humain, 40 ans. Fermier.", texte: [texte] } })!;
    for (const [texte, couleur, coupe] of [
      ["Cheveux roux, tressés, une balafre sur la joue.", "roux", "tresses"],
      ["Longs cheveux gris.", "gris", "longs"],
      ["Crâne rasé, le regard dur.", "bruns", "rase"],
      ["Il est chauve.", "bruns", "rase"],
      ["Une tresse blonde lui tombe dans le dos.", "blonds", "tresses"],
      ["Porte un chignon noir. Longe les murs, à ses côtés un chien.", "noirs", "nuque"],
      ["Tignasse rousse.", "roux", "bataille"],
      ["Cheveux courts et blancs, un chapeau.", "blancs", "court"],
      ["Cheveux bruns, bouclés, rasés sur les côtés.", "bruns bouclés", "rases-cotes"],
      ["Marche le long du quai, un gros nez, le bras tatoué.", "bruns", "court"],
    ] as const) {
      const { cheveux } = lu(texte);
      expect([cheveux.couleur, lireCoupe(cheveux.coupe)], texte).toEqual([couleur, coupe]);
    }
    for (const [t, n] of [["une balafre sur la joue", "balafre sur la joue"], ["un anneau d'or", "anneau d'or"], ["des bagues", "bagues"], ["de la boue", "boue"], ["de l'encre", "encre"], ["Une dague", "dague"], ["unique bijou", "unique bijou"], ["dessin plié", "dessin plié"]] as const) expect(raccourcir(t)).toBe(n);
    expect(dessinerPortrait(lu("Cheveux roux, tressés, une balafre sur la joue."), "x").notes[0]!.texte).toBe("balafre sur la joue");
  });
  it("un détail inconnu garde sa note et se signale", () => {
    const a: Apparence = { ...PNJ[0]!.donnees.apparence!, marques: [], objets: [{ texte: "un perroquet empaillé, sans queue", visible: "joueurs" }] };
    const p = dessinerPortrait(a, "x");
    expect(p.notes[0]!.texte).toBe("perroquet empaillé");
    expect(p.nonDessines).toEqual(["un perroquet empaillé, sans queue"]);
  });
});
