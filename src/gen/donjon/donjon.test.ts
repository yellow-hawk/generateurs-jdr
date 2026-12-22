// 500 donjons de tous types et tailles : le plan tient debout, le danger monte vers le fond, tout le monde a de quoi vivre.
import { performance } from "node:perf_hooks";
import { describe, expect, it } from "vitest";
import { atteignables, casesSalle, planVu, TAILLES_DONJON, TYPES_DONJON, type Donjon } from "../../core/donjon";
import { dessinerPlan } from "../../ui/cartes/plan";
import { touche, type Dessin } from "../../ui/cartes/toile";
import { ContrainteImpossible } from "../pnj/erreurs";
import { CREATURE } from "../rencontre/bestiaire";
import { budget, PASSAGE, pxDe } from "../rencontre/budget";
import { PEUPLEMENT, PEUPLEMENTS } from "../rencontre/peuplements";
import { OBJET, raretesPermises } from "../tresor/objets";
import { genererDonjon, type ContraintesDonjon } from "./generer";
import { occupantsDe } from "./rediger";

const N = 500;
const temps: number[] = [];
const donjons: Donjon[] = Array.from({ length: N }, (_, i) => {
  const contraintes: ContraintesDonjon = { type: TYPES_DONJON[i % 6], taille: TAILLES_DONJON[Math.floor(i / 6) % 3], personnages: 3 + (Math.floor(i / 18) % 4) };
  const t = performance.now();
  const d = genererDonjon({ graine: `essai/${i}`, niveau: 1 + (Math.floor(i / 7) % 10), contraintes });
  temps.push(performance.now() - t);
  return d;
});
const dire = (i: number) => `essai/${i} (${donjons[i]!.type}, ${donjons[i]!.taille}, niveau ${donjons[i]!.niveau})`;
/** Donjons où la règle est rompue : une liste vide est la seule bonne réponse. */
const fautifs = (regle: (d: Donjon, i: number) => boolean) => donjons.flatMap((d, i) => (regle(d, i) ? [] : [dire(i)]));

/** Profondeur recalculée ici, sans croire celle du générateur : passages franchis depuis l'entrée, secrets exclus. */
function profondeurs(d: Donjon): Map<string, number> {
  const p = new Map([[d.acces[0]!.salle, 0]]);
  const file = [d.acces[0]!.salle];
  for (const id of file)
    for (const x of d.passages) {
      if (x.secret) continue;
      const autre = x.de === id ? x.vers : x.vers === id ? x.de : undefined;
      if (autre && !p.has(autre)) p.set(autre, p.get(id)! + 1), file.push(autre);
    }
  return p;
}
export const chevauche = (x: Dessin): string[] => {
  const out: string[] = [];
  x.etiquettes.forEach((a, i) => {
    for (const b of x.etiquettes.slice(i + 1)) if (touche(a, b)) out.push(`${a.texte} / ${b.texte}`);
    if (a.x0 < 0 || a.y0 < 0 || a.x1 > x.w || a.y1 > x.h) out.push(`${a.texte} sort de la feuille`);
  });
  return out;
};

describe(`${N} donjons`, () => {
  it("connexes : tout s'atteint, et seules les salles cachées demandent un passage secret", () => {
    expect(fautifs((d) => atteignables(d, { secrets: true }).size === d.salles.length)).toEqual([]);
    expect(fautifs((d) => { const v = atteignables(d); return d.salles.every((s) => v.has(s.id) !== !!s.secrete); })).toEqual([]);
  });
  it("aucune clé derrière sa porte, aucun indice derrière son secret", () => {
    expect(fautifs((d) => atteignables(d, { secrets: true, cles: true }).size === d.salles.length)).toEqual([]);
    // Le témoin : une clé enfermée est bien vue comme une faute.
    const d = structuredClone(donjons.find((x) => x.passages.some((p) => p.porte?.verrou))!);
    const p = d.passages.find((x) => x.porte?.verrou)!;
    const derriere = [p.de, p.vers].find((s) => !atteignables({ ...d, passages: d.passages.filter((x) => x !== p) }).has(s))!;
    p.porte!.verrou!.cle = derriere;
    expect(atteignables(d, { secrets: true, cles: true }).size).toBeLessThan(d.salles.length);
  });
  it("une boucle ou un second accès, et au moins un secret trouvable dans les moyens et les grands", () => {
    expect(fautifs((d) => d.acces.length > 1 || d.passages.length >= d.salles.length)).toEqual([]);
    expect(fautifs((d) => d.taille === "petite" || d.passages.some((p) => p.secret))).toEqual([]);
    expect(fautifs((d) => d.passages.every((p) => !p.secret || (p.secret.dd >= 10 && p.secret.dd <= 20 && d.salles.find((s) => s.id === p.secret!.salleIndice)!.notes.some((n) => n.startsWith("Indice")))))).toEqual([]);
  });
  it("le danger ne baisse jamais en descendant : 1 à l'entrée, 5 au fond", () => {
    expect(fautifs((d) => {
      const prof = profondeurs(d);
      const l = d.salles.filter((s) => !s.secrete).sort((a, b) => prof.get(a.id)! - prof.get(b.id)!);
      const croit = l.every((a) => l.every((b) => prof.get(a.id)! >= prof.get(b.id)! || a.danger <= b.danger));
      return croit && l[0]!.danger === 1 && l.filter((s) => s.danger === 1).length === 1 && l.at(-1)!.danger === 5 && l.every((s) => s.profondeur === prof.get(s.id));
    })).toEqual([]);
  });
  it("occupants compatibles avec le type, et qui passent par les couloirs qu'ils utilisent", () => {
    expect(fautifs((d) => d.occupants.every((o) => { const p = PEUPLEMENT[o.peuplement]!; return !!(p.lieux[d.type] || p.gardien) && o.salles.length > 0; }))).toEqual([]);
// Du plus petit au plus gros, chacun a pu venir de l'entrée jusqu'à la salle où on le trouve.
    expect(fautifs((d) => d.salles.every((s) => !s.combat || s.combat.groupes.every((g) => atteignables(d, { largeur: PASSAGE[CREATURE[g.id]!.taille] }).has(s.id))))).toEqual([]);
    expect(fautifs((d) => d.salles.every((s) => !s.combat || s.combat.groupes.every((g) => d.occupants.some((o) => o.salles.includes(s.id) && [...PEUPLEMENT[o.peuplement]!.membres, ...PEUPLEMENT[o.peuplement]!.chefs].includes(g.id)))))).toEqual([]);
  });
  it("écologie : eau, vivres et repos à portée de l'antre, pour qui en a besoin", () => {
    const S = (d: Donjon, id: string) => d.salles.find((s) => s.id === id)!;
    const besoin = (d: Donjon) => d.occupants.filter((o) => PEUPLEMENT[o.peuplement]!.boire !== undefined);
    expect(fautifs((d) => besoin(d).every((o) => o.eau && o.vivres && o.repos))).toEqual([]);
    expect(fautifs((d) => besoin(d).every((o) => {
      const v = atteignables(d, { largeur: o.passage, depuis: o.salles[0] });
      const sortie = v.has(d.acces[0]!.salle) || d.acces.some((a) => v.has(a.salle));
      return !!S(d, o.eau!).eau && v.has(o.eau!) && (o.vivres === "dehors" ? sortie : v.has(o.vivres!)) && v.has(o.repos!);
    }))).toEqual([]);
  });
  it("aucune salle ne chevauche une autre, aucun couloir ne traverse une salle étrangère", () => {
    expect(fautifs((d) => {
      const a = new Map<string, string>();
      for (const s of d.salles) for (const c of casesSalle(s)) { if (a.has(String(c))) return false; a.set(String(c), s.id); }
      return d.passages.every((p) => p.cases.every((c) => { const s = a.get(String(c)); return !s || s === p.de || s === p.vers; }));
    })).toEqual([]);
  });
  it("chaque combat tient dans le budget de sa salle, chaque créature est à portée", () => {
    expect(fautifs((d) => d.salles.every(({ combat: c }) => !c || (c.px === pxDe(c.groupes) && c.px <= c.budget && c.budget === budget(d.niveau, d.personnages, c.difficulte) && c.groupes.every((g) => CREATURE[g.id]!.fp <= d.niveau))))).toEqual([]);
  });
  it("chaque salle a un nom, deux phrases à lire et une raison d'être ; aucun trou dans les textes", () => {
    expect(fautifs((d) => d.salles.every((s) => s.nom && s.raison && s.lecture.split(/[.!?]\s+/).length === 2))).toEqual([]);
    expect(fautifs((d) => !/undefined|NaN|\[object|\{X|  /.test(JSON.stringify(d)))).toEqual([]);
    expect(fautifs((d) => d.eres.length >= 3 && new Set(d.salles.map((s) => s.nom)).size === d.salles.length)).toEqual([]);
  });
  it("trésors : raretés permises au niveau, aucun objet magique en double", () => {
    expect(fautifs((d) => { const m = d.salles.flatMap((s) => s.butin?.magie ?? []); return new Set(m).size === m.length && m.every((id) => raretesPermises(d.niveau).includes(OBJET[id]!.rarete)); })).toEqual([]);
  });
  it("plan : aucune étiquette n'en recouvre une autre, ni un symbole, ni le bord (500 plans MJ, 50 plans joueurs)", () => {
    const fautes: string[] = [];
    donjons.forEach((d, i) => {
      const e = { ...d, explorees: d.salles.filter((s) => !s.secrete).slice(0, 4).map((s) => s.id) };
      for (const vue of i % 10 ? (["mj"] as const) : (["mj", "joueurs"] as const)) {
        const x = dessinerPlan(`essai/${i}`, planVu(e, vue, occupantsDe), vue === "mj", { titre: "Le Tombeau du Bailli noyé" });
        fautes.push(...chevauche(x).map((f) => `${dire(i)} ${vue} : ${f}`));
        for (const a of x.etiquettes) for (const o of x.obstacles) if (touche(a, o)) fautes.push(`${dire(i)} ${vue} : ${a.texte} sur un symbole`);
        if (vue === "mj") for (const s of d.salles) if (!x.etiquettes.some((a) => a.texte.startsWith(String(s.numero)))) fautes.push(`${dire(i)} : salle ${s.numero} sans numéro`);
        if (vue === "joueurs") for (const s of d.salles) if (e.explorees.includes(s.id) !== x.etiquettes.some((a) => a.texte === s.nom)) fautes.push(`${dire(i)} : ${s.nom}, nom absent ou en trop`);
      }
    });
    expect(fautes).toEqual([]);
  }, 30000);
  it("même graine, même donjon et même dessin ; chacun sous 300 ms", () => {
    for (let i = 0; i < N; i += 25) {
      const d = donjons[i]!;
      const bis = genererDonjon({ graine: `essai/${i}`, niveau: d.niveau, contraintes: { type: d.type, taille: d.taille, personnages: d.personnages } });
      expect(bis).toEqual(d);
      expect(dessinerPlan("x", planVu(bis, "mj", occupantsDe), true)).toEqual(dessinerPlan("x", planVu(d, "mj", occupantsDe), true));
    }
    expect(new Set(donjons.map((d) => JSON.stringify(d))).size).toBe(N);
    const t = [...temps].sort((a, b) => a - b);
    console.log(`génération : médiane ${t[N / 2]!.toFixed(0)} ms, 95 % sous ${t[Math.floor(N * 0.95)]!.toFixed(0)} ms, maximum ${t.at(-1)!.toFixed(0)} ms`);
    expect(t[Math.floor(N * 0.99)]).toBeLessThan(300);
  });
});

describe("contraintes impossibles", () => {
  it("chaque alternative proposée fonctionne", () => {
    let refus = 0;
    const vues = new Set<string>();
    for (const type of TYPES_DONJON)
      for (const p of PEUPLEMENTS)
        for (const niveau of [1, 9]) {
          const contraintes = { type, peuplement: p.id, taille: "petite" } as const;
          try {
            genererDonjon({ graine: "r", niveau, contraintes });
          } catch (e) {
            if (!(e instanceof ContrainteImpossible)) throw e;
            refus++;
            expect(e.alternatives.length, `${type} ${p.id} ${niveau}`).toBeGreaterThan(0);
            for (const a of e.alternatives.filter((x) => !vues.has(JSON.stringify(x.contraintes)) && vues.add(JSON.stringify(x.contraintes)))) expect(() => genererDonjon({ graine: "r", niveau, contraintes: a.contraintes as ContraintesDonjon }), `${type} ${p.id} ${niveau} : ${a.libelle}`).not.toThrow();
          }
        }
    expect(refus).toBeGreaterThan(100);
  }, 30000);
});
