// Écarts relevés en relecture (service D3), sur 720 donjons : types, tailles, niveaux 1 à 10, 3 à 6 personnages.
import { describe, expect, it } from "vitest";
import { casesSalle, planVu, TAILLES_DONJON, TYPES_DONJON, type Case, type Donjon } from "../../core/donjon";
import { dessinerPlan } from "../../ui/cartes/plan";
import { PEUPLEMENT, PEUPLEMENTS, vivant } from "../rencontre/peuplements";
import { EN_SALLE, ISSUES_COMMUNES } from "../rencontre/scenes";
import { AMBIANCES, genererDonjon, PARTOUT, SECRETES } from "./generer";
import { BATISSEURS, PASSAGES } from "./histoire";
import { faitsDe, lirePhrase, possibles } from "./phrases";
import { MODELES, type Fonction } from "./salles";

const donjons: Donjon[] = Array.from({ length: 720 }, (_, i) =>
  genererDonjon({ graine: `relecture/${i}`, niveau: 1 + (i % 10), contraintes: { type: TYPES_DONJON[Math.floor(i / 10) % 6], taille: TAILLES_DONJON[Math.floor(i / 60) % 3], personnages: 3 + (Math.floor(i / 180) % 4) } }),
);
const fautifs = (regle: (d: Donjon) => boolean) => donjons.flatMap((d, i) => (regle(d) ? [] : [`relecture/${i} (${d.type}, ${d.taille}, niveau ${d.niveau})`]));
const VOISINES = [[1, 0], [-1, 0], [0, 1], [0, -1]] as const;
const touchent = (l: Case[], sol: Set<string>) => l.some(([x, y]) => VOISINES.some(([i, j]) => sol.has(`${x + i},${y + j}`)));

describe("écart 1 : couloirs", () => {
  it("chaque couloir touche le sol de ses deux salles, et se suit sans trou", () => {
    expect(fautifs((d) => {
      const sols = new Map(d.salles.map((s) => [s.id, new Set(casesSalle(s).map(String))]));
      return d.passages.every((p) => {
        if (!touchent(p.cases, sols.get(p.de)!) || !touchent(p.cases, sols.get(p.vers)!)) return false;
        const reste = new Set(p.cases.map(String));
        const file = [p.cases[0]!];
        reste.delete(String(file[0]));
        for (const [x, y] of file) for (const [i, j] of VOISINES) if (reste.delete(`${x + i},${y + j}`)) file.push([x + i, y + j]);
        return reste.size === 0;
      });
    })).toEqual([]);
  });
  it("chaque salle, explorée seule : son plan joueurs a des couloirs non vides", () => {
    expect(fautifs((d) => d.salles.every((s) => {
      const trouves = { ...d, explorees: [s.id], passages: d.passages.map((p) => (p.secret ? { ...p, secret: { ...p.secret, trouve: true } } : p)) };
      return planVu(trouves, "joueurs").passages.every((p) => p.cases.length > 0);
    }))).toEqual([]);
  });
  it("chaque salle de 60 grottes et mines, explorée seule, se dessine", () => {
    const l = donjons.filter((d) => d.type === "grotte" || d.type === "mine").filter((_, i) => i % 4 === 0);
    expect(l.length).toBe(60);
    for (const d of l) for (const s of d.salles) expect(() => dessinerPlan("x", planVu({ ...d, explorees: [s.id] }, "joueurs"), false)).not.toThrow();
  });
  it("carnet d'avant : un couloir trop court se dessine quand même", () => {
    const d = structuredClone(donjons.find((x) => x.type === "mine")!);
    for (const p of d.passages) p.cases = p.cases.slice(Math.floor(p.cases.length / 2), Math.floor(p.cases.length / 2) + 1);
    for (const s of d.salles) {
      const vu = planVu({ ...d, explorees: [s.id] }, "joueurs");
      expect(vu.passages.every((p) => p.cases.length > 0)).toBe(true);
      expect(() => dessinerPlan("x", vu, false)).not.toThrow();
    }
  });
});

it("écart 4 : rien devant la porte d'entrée jusqu'au bord du plan, et la porte est contre le sol", () => {
  expect(fautifs((d) => {
    const e = d.acces[0]!;
    const sol = new Set(casesSalle(d.salles.find((s) => s.id === e.salle)!).map(String));
    const tout = new Set([...d.salles.flatMap(casesSalle), ...d.passages.flatMap((p) => p.cases)].map(String));
    const [x, y] = e.case;
    if (!sol.has(String(e.case)) || tout.has(`${x},${y + 1}`)) return false;
    for (let k = 1; y + k <= d.hauteur; k++) for (const i of [-1, 0, 1]) if (tout.has(`${x + i},${y + k}`) && !sol.has(`${x + i},${y + k}`)) return false;
    return true;
  })).toEqual([]);
});

describe("écart 7 : textes", () => {
  const de = (d: Donjon, s: Donjon["salles"][number]) => d.occupants.find((o) => o.salles.includes(s.id));
  it("une salle cachée est close : ni ciel, ni vent, ni bête, ni passage récent", () => {
    expect(fautifs((d) => d.salles.every((s) => !s.secrete || !/corneill|vent siffle|pluie|rayon|balayé|lampe à huile|la rue|empreinte|crottes|lumière tombe/i.test(s.lecture)))).toEqual([]);
  });
  it("aucune scène, aucune issue, aucune phrase lue deux fois dans un donjon", () => {
    const doubles = (l: string[]) => new Set(l).size !== l.length;
    expect(fautifs((d) => {
      const c = d.salles.flatMap((s) => (s.combat ? [s.combat] : []));
      return !doubles(c.map((x) => x.activite)) && !doubles(c.map((x) => x.issue)) && !doubles(d.salles.map((s) => s.lecture)) && !doubles(d.salles.map((s) => s.lecture.split(/(?<=[.!?]) /).slice(1).join(" ")));
    })).toEqual([]);
  });
  it("affût dans l'eau : seulement s'il y a de l'eau ; marches : seulement s'il y en a", () => {
    expect(fautifs((d) => d.salles.every((s) => !/dans l'eau/i.test(s.combat?.activite ?? "") || !!s.eau))).toEqual([]);
    expect(fautifs((d) => d.salles.every((s) => !/les marches/.test(s.lecture.split(/(?<=[.!?]) /).slice(1).join(" "))))).toEqual([]);
  });
  it("ni statue, ni mort, ni vase ne part manger", () => {
    expect(fautifs((d) => d.salles.every((s) => !s.combat || !/à chaque repas|qu'on va voir/.test(s.combat.issue) || vivant(PEUPLEMENT[de(d, s)!.peuplement]!)))).toEqual([]);
  });
  it("une salle annoncée comme tenue a des créatures, et l'inverse", () => {
    expect(fautifs((d) => d.salles.every((s) => !!s.combat === !!de(d, s)) && d.occupants.every((o) => o.salles.length > 0))).toEqual([]);
  });
  it("une issue née d'une scène va avec sa scène", () => {
    const paires: [RegExp, RegExp][] = [[/sieste/, /sieste/], [/fin de la ronde/, /ronde/], [/Interrompre le rite/, /rite/], [/novice/, /novice/], [/Reformer le cercle/, /cercle/], [/Rester derrière la ligne/, /ligne/], [/l'invitation/, /place vous attend/], [/le geste qu'ils refont/, /se rejoue/]];
    expect(fautifs((d) => d.salles.every((s) => !s.combat || paires.every(([i, a]) => !i.test(s.combat!.issue) || a.test(s.combat!.activite))))).toEqual([]);
  });

  // Toutes les paires possibles, pas seulement celles tirées : première phrase, puis tout ce qui peut la suivre.
  it("toutes les combinaisons de phrases de tous les lieux : aucune contradiction connue", () => {
    const REGLES: [quoi: string, premiere: RegExp, suite: RegExp][] = [
      ["sans fenêtre, puis dehors", /sans fenêtre|pas de fenêtre|n'entre pas ici|Fenêtre murée/i, /vent siffle|corneill|pluie|tombe de très haut|fente de jour/],
      ["plafond ouvert, puis plafond", /sans toit|ouverte sur le ciel|coupole percée|trou dans le plafond|ouverture du plafond|toit à moitié tombé|la cour est/i, /plafond|voûte|quelque part au-dessus/],
      ["lampes, puis aucune lampe", /trois lampes/, /n'a brûlé|aucune trace de feu/],
      ["eau, puis sol sec", /bassin|une eau |L'eau |mare|canal|puisard/i, /poussière|dalle|sol est (propre|balayé)|a été balayé|tracé à la cendre|mousse est dessiné|pas même une goutte/],
      ["sec, puis humide", /parfaitement sèche/, /humide|goutte|grasse/],
      ["on ne voit pas le plafond, puis on le voit", /n'éclaire plus ni le plafond/, /plafond|stalactite/],
      ["écho, puis pas d'écho", /Le bruit de vos pas revient/, /mange l'écho|ne font plus de bruit/],
      ["air mort, puis souffle", /l'air ne bouge plus|souffle un air froid/, /souffle tiède|sans courant d'air.*se couche|[ '’]vent[ ,.]/],
      ["poussière intacte, puis passage", /poussière n'a pas une trace/, /empreinte|chemin de ronde|poussière retombe|soulèvent un peu de poussière/],
      ["sol couvert, puis sol nu", /couvrent le sol|couvre le sol|en poussière\./, /sol est propre|a été balayé|dalle|croisent dans la poussière|empreinte de pied/],
      ["voûte basse, puis haut", /avancer courbé|voûte basse/, /trop haut|pend du plafond|posé contre le mur, écorcé/],
      ["deux tables", /table/, /Une table (porte|est mise)/],
      ["deux comptes de jours", /comptent les jours/, /comptent les jours/],
    ];
    const fautes = new Set<string>();
    let paires = 0;
    for (const type of TYPES_DONJON) {
      const m = MODELES[type];
      const occupants = PEUPLEMENTS.filter((p) => p.lieux[type]).flatMap((p) => p.signes);
      const traces = [...BATISSEURS[type].flatMap((b) => b.traces), ...PASSAGES.filter((p) => p.types.includes(type)).flatMap((p) => p.traces)].map((t) => t.lu);
      const examiner = (f: Fonction, o: { entree?: boolean; secrete?: boolean }) => {
        for (const brut of f.lu) {
          const p = lirePhrase(brut);
          const faits = faitsDe(f, { type, ...o });
          for (const x of p.ajoute) faits.add(x);
          const suites = o.secrete ? possibles(SECRETES[type], faits) : possibles([...occupants, ...traces, ...AMBIANCES[type], ...PARTOUT], faits);
          expect(suites.length, `${type}, ${f.nom}`).toBeGreaterThan(2);
          for (const s of suites) {
            paires++;
            for (const [quoi, a, b] of REGLES) if (a.test(p.texte) && b.test(s.texte)) fautes.add(`${quoi} : ${type}, ${f.nom} : ${p.texte} ${s.texte}`);
          }
        }
      };
      examiner(m.entree, { entree: true });
      for (const f of [...m.milieu, m.coeur, ...m.annexes]) examiner(f, {});
      for (const f of m.secrete) examiner(f, { secrete: true });
    }
    expect(paires).toBeGreaterThan(5000);
    expect([...fautes]).toEqual([]);
  });
  it("assez de scènes pour six salles, sans rien répéter, pour une créature seule comme pour une bande", () => {
    for (const [c, e] of Object.entries(EN_SALLE)) {
      if (["guet", "veilleur", "vermine", "fielon", "dragon"].includes(c)) continue;
      for (const faits of [["plusieurs", "trois", "poil", "vivant"], ["poil"], ["soie"], ["ailes"], ["esprit"]]) {
        const f = new Set([...faits, c]);
        expect(possibles([...e.vie, ...e.guet], f).length, `${c} ${faits.join(" ")}`).toBeGreaterThanOrEqual(5);
        expect(possibles([...e.issue, ...ISSUES_COMMUNES], f).length, c).toBeGreaterThanOrEqual(5);
      }
    }
  });
});

it("remarque 2 : aucun combat proche de l'entrée ne vaut plus qu'un combat plus profond", () => {
  expect(fautifs((d) => {
    const c = d.salles.filter((s) => s.combat);
    return c.every((a) => c.every((b) => a.profondeur >= b.profondeur || a.combat!.px <= b.combat!.px));
  })).toEqual([]);
});
it("remarque 3 : les mêmes groupes ne reviennent pas de salle en salle", () => {
  const f = fautifs((d) => { const l = d.salles.flatMap((s) => (s.combat ? [JSON.stringify(s.combat.groupes)] : [])); return new Set(l).size === l.length; });
  expect(f.length, f.join(" ; ")).toBeLessThan(720 * 0.03);
});
