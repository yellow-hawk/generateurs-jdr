// Plan de donjon : murs à la plume, une couche de lavis par niveau de danger, roche hachurée tout autour.
// Les joueurs reçoivent un plan déjà réduit à ce qu'ils connaissent (core/donjon.ts) : ce fichier n'a rien à cacher.
import { casesSalle, type Case, type PlanVu, type SalleVue } from "../../core/donjon";
import { boite, chemin, couper, ellipse, Etiqueteur, largeur, Main, tirets, type Boite, type Dessin, type El, type Encre, type Point } from "./toile";

const W = 620;
const cle = (x: number, y: number) => y * 1000 + x;

/** Contours d'un ensemble de cases, dans le sens où le sol est à droite. `mur(a, b)` : y a-t-il un mur entre deux cases ? */
function contours(sol: Set<number>, mur: (x: number, y: number, X: number, Y: number) => boolean): Case[][] {
  // Arêtes orientées, indexées par leur point de départ.
  const suite = new Map<number, Case[]>();
  const ajouter = (a: Case, b: Case) => {
    const l = suite.get(cle(...a));
    if (l) l.push(b);
    else suite.set(cle(...a), [b]);
  };
  for (const k of sol) {
    const [x, y] = [k % 1000, Math.floor(k / 1000)];
    if (mur(x, y, x, y - 1)) ajouter([x, y], [x + 1, y]);
    if (mur(x, y, x + 1, y)) ajouter([x + 1, y], [x + 1, y + 1]);
    if (mur(x, y, x, y + 1)) ajouter([x + 1, y + 1], [x, y + 1]);
    if (mur(x, y, x - 1, y)) ajouter([x, y + 1], [x, y]);
  }
  const out: Case[][] = [];
  const departs = [...suite.keys()].sort((a, b) => a - b);
  // Les chaînes ouvertes d'abord (murs coupés par une ouverture), puis les boucles.
  const arrivees = new Set([...suite.values()].flat().map((p) => cle(...p)));
  for (const d of [...departs.filter((k) => !arrivees.has(k)), ...departs]) {
    while (suite.get(d)?.length) {
      let p: Case = [d % 1000, Math.floor(d / 1000)];
      const l: Case[] = [p];
      for (let l2 = suite.get(cle(...p)); l2?.length; l2 = suite.get(cle(...p))) {
        p = l2.pop()!;
        l.push(p);
      }
      out.push(l);
    }
  }
  return out;
}

/** Ne garde que les angles. */
function angles(l: Case[]): Case[] {
  return l.filter((p, i) => {
    const [a, b] = [l[i - 1], l[i + 1]];
    return !a || !b || (a[0] - p[0]) * (b[1] - p[1]) !== (a[1] - p[1]) * (b[0] - p[0]);
  });
}

export interface OptionsPlan {
  /** Salle affichée à côté : elle est entourée à l'ocre. */
  courante?: string;
  titre?: string;
  /** Hauteur de la feuille : moins haute, le texte s'affiche plus grand. */
  h?: number;
}

export function dessinerPlan(graine: string, brut: PlanVu, mj: boolean, o: OptionsPlan = {}): Dessin {
  // Un couloir sans case (carnet abîmé) ne se dessine pas, et n'empêche pas le reste.
  const plan: PlanVu = { ...brut, passages: brut.passages.filter((p) => p.cases.length > 0) };
  const H = o.h ?? 720;
  const main = (nom: string) => new Main(`${graine}/plan/${nom}`);
  const creuse = plan.type === "grotte" || plan.type === "mine";
  // Une flèche d'accès au nord a besoin de place sous le titre.
  const haut = (o.titre ? 62 : 26) + (plan.acces.some((a) => a.cote === "n") ? 40 : 0);
  // Le plan remplit la page, sans qu'une seule salle devienne énorme.
  const c = Math.min((W - (mj ? 150 : 70)) / Math.max(plan.largeur, 6), (H - haut - 76) / Math.max(plan.hauteur, 6), 30);
  const ox = (W - plan.largeur * c) / 2;
  const oy = haut + Math.max(0, (H - haut - 70 - plan.hauteur * c) / 2) + 8;
  const P = (x: number, y: number): Point => [ox + x * c, oy + y * c];
  const els: El[] = [];
  const obstacles: Boite[] = [];

  // ----- qui possède chaque case
  const aQui = new Map<number, string>();
  const secrets = new Set<string>();
  for (const p of plan.passages) {
    if (p.mj?.secret) secrets.add(p.id);
    for (const [x, y] of p.cases) aQui.set(cle(x, y), p.id);
  }
  for (const s of plan.salles) for (const [x, y] of casesSalle(s)) aQui.set(cle(x, y), s.id);
  // Ouvertures : là où un couloir touche une salle qu'il dessert.
  const ouvert = new Set<string>();
  for (const p of plan.passages) {
    const bouts = p.largeur > 1 ? p.cases : [p.cases[0]!, p.cases[p.cases.length - 1]!];
    for (const [x, y] of bouts) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const q = aQui.get(cle(x + i, y + j));
      if (q && q !== p.id && plan.salles.some((s) => s.id === q)) ouvert.add(`${cle(x, y)}|${cle(x + i, y + j)}`).add(`${cle(x + i, y + j)}|${cle(x, y)}`);
    }
  }
  const entrees = new Map(plan.acces.map((a) => [cle(...a.case), a]));
  const DIR = { n: [0, -1], s: [0, 1], e: [1, 0], o: [-1, 0] } as const;
  // Couloir dont on ne connaît que le début : pas de mur au bout, il continue.
  const amorces = new Map(plan.passages.filter((p) => p.amorce).map((p) => [p.id, new Set(p.cases.slice(-p.largeur).map(([x, y]) => cle(x, y)))]));
  const perdu = (id: string, x: number, y: number, X: number, Y: number) => !!amorces.get(id)?.has(cle(x, y)) && aQui.has(cle(2 * x - X, 2 * y - Y));
  const mur = (x: number, y: number, X: number, Y: number): boolean => {
    const [a, b] = [aQui.get(cle(x, y)), aQui.get(cle(X, Y))];
    if (a === b) return false;
    if (!b && a && perdu(a, x, y, X, Y)) return false;
    const e = entrees.get(cle(x, y));
    if (e && !b && !e.mj?.secret && X - x === DIR[e.cote][0] && Y - y === DIR[e.cote][1]) return false;
    return !b || !ouvert.has(`${cle(x, y)}|${cle(X, Y)}`);
  };

  // ----- roche : petites hachures croisées, au crayon et à l'encre, tout autour du sol
  const mh = main("roche");
  let roche = "";
  for (const [k] of aQui) {
    const [x, y] = [k % 1000, Math.floor(k / 1000)];
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (aQui.has(cle(x + i, y + j))) continue;
      for (const t of c > 18 ? [0.25, 0.75] : [0.5]) {
        const prof = 0.34 + mh.decalage(0.1);
        const [cx, cy] = P(x + 0.5 + i * (0.5 + prof) + (j ? t - 0.5 : 0), y + 0.5 + j * (0.5 + prof) + (i ? t - 0.5 : 0));
        const a = mh.decalage(1.57);
        const [dx, dy] = [Math.cos(a), Math.sin(a)];
        const L = c * 0.3;
        for (const n of [-1, 0, 1]) roche += mh.plume([[cx - dx * L - dy * n * c * 0.15, cy - dy * L + dx * n * c * 0.15], [cx + dx * L - dy * n * c * 0.15, cy + dy * L + dx * n * c * 0.15]], { w: 0.75, jit: 0.4, taper: 0.3 });
      }
    }
  }
  els.push({ k: "trait", d: roche, o: 0.42 });

  // ----- sols : papier d'abord, pour couper les hachures, puis les couches de lavis
  const solDe = (cases: Case[]) => new Set(cases.map(([x, y]) => cle(x, y)));
  /** Paroi naturelle : les marches des cases sont adoucies, puis la main tremble. `ferme` : le tracé fait une boucle. */
  const lisse = (l: Case[], m: Main, ferme = true): Point[] => {
    let pts: Point[] = (ferme ? l.slice(0, -1) : l).map(([x, y]) => P(x, y));
    const n = pts.length;
    for (let k = 0; k < 3; k++)
      pts = pts.map((q, i) => {
        if (!ferme && (i === 0 || i === n - 1)) return q;
        const [u, v] = [pts[(i + n - 1) % n]!, pts[(i + 1) % n]!];
        return [(u[0] + v[0] + q[0] * 1.4) / 3.4, (u[1] + v[1] + q[1] * 1.4) / 3.4];
      });
    return pts.map((q, i) => (!ferme && (i === 0 || i === n - 1) ? q : [q[0] + m.decalage(c * 0.07), q[1] + m.decalage(c * 0.07)]));
  };
  /** Points rapprochés le long des murs droits : sans eux, le lavis lissé gonflerait hors de la salle. */
  const serrer = (pts: Point[]): Point[] => pts.flatMap((q, i) => {
    const z = pts[(i + 1) % pts.length]!;
    const k = Math.max(1, Math.round(Math.hypot(z[0] - q[0], z[1] - q[1]) / 14));
    return Array.from({ length: k }, (_, j) => [q[0] + ((z[0] - q[0]) * j) / k, q[1] + ((z[1] - q[1]) * j) / k] as Point);
  });
  const contourDe = (cases: Case[], m: Main, mou: boolean): Point[] => {
    const l = contours(solDe(cases), (x, y, X, Y) => !solSet.has(cle(X, Y)) || !solSet.has(cle(x, y)));
    const g = l.sort((a, b) => b.length - a.length)[0]!;
    return mou ? lisse(g, m) : serrer(angles(g).slice(0, -1).map(([x, y]) => P(x, y)));
  };
  let solSet = new Set<number>();
  const formes = new Map<string, Point[]>();
  for (const s of plan.salles) {
    const cases = casesSalle(s);
    solSet = solDe(cases);
    formes.set(s.id, contourDe(cases, main(`salle-${s.id}`), !!s.masque));
  }
  for (const p of plan.passages) for (const [x, y] of creuse && !secrets.has(p.id) ? [] : p.cases) {
    const [X0, Y0] = P(x, y);
    els.push({ k: "trait", d: `M${X0 - 0.4},${Y0 - 0.4}h${c + 0.8}v${c + 0.8}h${-c - 0.8}Z`, c: "papier" });
  }
  if (creuse) {
    // Dans la roche, le lavis des couloirs suit la paroi : un seul fond, sous les salles, sans case qui dépasse.
    const m = main("fond");
    solSet = new Set([...aQui].filter(([, id]) => !secrets.has(id)).map(([k]) => k));
    const tours = contours(solSet, (x, y, X, Y) => !solSet.has(cle(X, Y)) || !solSet.has(cle(x, y))).map((l) => lisse(l, m));
    els.push({ k: "trait", d: tours.map((t) => chemin(t, true)).join(""), c: "papier" }, { k: "lavis", d: tours.map((t) => m.lavis(t, { jit: 1 })).join(""), c: "gris", o: 0.13, f: m.filtre() });
  }
  for (const s of plan.salles) els.push({ k: "trait", d: chemin(formes.get(s.id)!, true), c: "papier" });
  for (const p of plan.passages) {
    const m = main(`couloir-${p.id}`);
    if (creuse && !secrets.has(p.id)) continue;
    solSet = solDe(p.cases);
    if (secrets.has(p.id)) els.push({ k: "lavis", d: m.lavis(contourDe(p.cases, m, false), { jit: 1 }), c: "garance", o: 0.12, f: "url(#lv2)" });
    else els.push({ k: "lavis", d: m.lavis(contourDe(p.cases, m, false), { jit: 1.5, dx: 1, dy: 1 }), c: "gris", o: 0.13, f: m.filtre() });
  }
  for (const s of plan.salles) {
    const m = main(`salle-${s.id}`);
    const n = s.mj ? s.mj.danger : 1;
    const dans: El[] = [];
    if (s.id === o.courante) dans.push({ k: "ligne", d: chemin(formes.get(s.id)!, true), e: Math.max(9, c * 0.55), c: "ocre", o: 0.75 });
    for (let i = 0; i < n; i++) dans.push({ k: "lavis", d: m.lavis(formes.get(s.id)!, { jit: 2, dx: m.decalage(2.5), dy: m.decalage(2.5) }), c: "vessie", o: s.mj ? 0.15 : 0.2, f: m.filtre() });
    if (s.id === o.courante) dans.push({ k: "ligne", d: chemin(formes.get(s.id)!, true), e: 2, c: "papier" });
    els.push(...dans);
  }

  // ----- quadrillage au crayon : une case, 1,50 m
  let cases = "";
  for (const s of plan.salles) {
    const sol = solDe(casesSalle(s));
    for (const k of sol) {
      const [x, y] = [k % 1000, Math.floor(k / 1000)];
      const [X0, Y0] = P(x, y);
      if (sol.has(cle(x + 1, y))) cases += `M${X0 + c} ${Y0 + 2}v${c - 4}`;
      if (sol.has(cle(x, y + 1))) cases += `M${X0 + 2} ${Y0 + c}h${c - 4}`;
    }
  }
  els.push({ k: "ligne", d: cases, e: 0.5, c: "crayon", o: 0.42 });

  // ----- décor de chaque salle, puis les murs par-dessus
  for (const s of plan.salles) els.push(...decorer(main(`decor-${s.id}`), s, P, c, plan));
  const mm = main("murs");
  const parRegion = (ids: (id: string) => boolean): Set<number> => new Set([...aQui].filter(([, id]) => ids(id)).map(([k]) => k));
  const murs = (sol: Set<number>, secret: boolean): string => {
    let d = "";
    for (const l of contours(sol, (x, y, X, Y) => mur(x, y, X, Y) && !(secret && aQui.has(cle(X, Y)) && !secrets.has(aQui.get(cle(X, Y))!)))) {
      const ferme = l.length > 2 && l[0]![0] === l[l.length - 1]![0] && l[0]![1] === l[l.length - 1]![1];
      if (secret) d += tirets(mm, angles(l).map(([x, y]) => P(x, y)), { w: 1.6, trait: 5, blanc: 4 });
      else if (creuse) {
        const pts = lisse(l, mm, ferme);
        const tour = ferme ? [...pts, pts[0]!] : pts;
        // La main lève la plume tous les quelques pas, et reprend un peu avant.
        for (let i = 0; i < tour.length - 1; i += 7) d += mm.plume(tour.slice(i, i + 9), { w: 2.5, jit: 0.5, taper: 0.55 });
      } else {
        const a = angles(l);
        for (let i = 1; i < a.length; i++) {
          const [p, q] = [P(...a[i - 1]!), P(...a[i]!)];
          const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
          const dep = (lim: boolean) => (lim ? 0.5 : 1.5 + Math.abs(mm.decalage(2.5)));
          const [e0, e1] = [dep(i === 1 && !ferme), dep(i === a.length - 1 && !ferme)];
          const [ux, uy] = [(q[0] - p[0]) / L, (q[1] - p[1]) / L];
          d += mm.plume([[p[0] - ux * e0, p[1] - uy * e0], [(p[0] + q[0]) / 2 + mm.decalage(0.8), (p[1] + q[1]) / 2 + mm.decalage(0.8)], [q[0] + ux * e1, q[1] + uy * e1]], { w: 2.7, jit: 0.4, taper: 0.6 });
        }
      }
    }
    return d;
  };
  // Une salle ronde dans un lieu bâti garde un mur courbe.
  const rondes = creuse ? [] : plan.salles.filter((s) => s.masque);
  els.push({ k: "trait", d: murs(parRegion((id) => !secrets.has(id) && !rondes.some((s) => s.id === id)), false) });
  for (const s of rondes) {
    const pts = ellipse(s.rect.x + s.rect.w / 2, s.rect.y + s.rect.h / 2, s.rect.w / 2, s.rect.h / 2, 44);
    const sol = [...aQui].filter(([, id]) => plan.passages.some((p) => p.id === id)).map(([k]) => k);
    let arc: Point[] = [];
    let d = "";
    const fin = () => {
      if (arc.length > 2) d += mm.plume(arc, { w: 2.7, jit: 0.4, taper: 0.6 });
      arc = [];
    };
    for (const [x, y] of pts) {
      if (sol.some((k) => x > (k % 1000) - 0.05 && x < (k % 1000) + 1.05 && y > Math.floor(k / 1000) - 0.15 && y < Math.floor(k / 1000) + 1.15)) fin();
      else arc.push(P(x, y));
    }
    fin();
    els.push({ k: "trait", d });
  }
  if (secrets.size) els.push({ k: "trait", d: murs(parRegion((id) => secrets.has(id)), true), c: "garance" });

  // ----- portes
  for (const p of plan.passages) {
    if (!p.porte) continue;
    const m = main(`porte-${p.id}`);
    const { case: [x, y], sens } = p.porte;
    const L = p.largeur * c;
    const [X0, Y0] = P(x, y);
    const e = Math.max(5, c * 0.3);
    const s = plan.salles.map((q) => q.rect).find((r) => (sens === "h" ? x >= r.x && x < r.x + r.w && (y === r.y - 1 || y === r.y + r.h) : y >= r.y && y < r.y + r.h && (x === r.x - 1 || x === r.x + r.w)));
    const apres = s ? (sens === "h" ? y < s.y : x < s.x) : true;
    const b: [number, number, number, number] = sens === "h" ? [X0 + 2, apres ? Y0 + c - e / 2 : Y0 - e / 2, L - 4, e] : [apres ? X0 + c - e / 2 : X0 - e / 2, Y0 + 2, e, L - 4];
    const cadre: Point[] = [[b[0], b[1]], [b[0] + b[2], b[1]], [b[0] + b[2], b[1] + b[3]], [b[0], b[1] + b[3]]];
    els.push({ k: "trait", d: chemin(cadre, true), c: "papier" }, { k: "lavis", d: m.lavis(cadre, { jit: 0.4 }), c: "sienne", o: 0.55, f: "url(#lv2)" }, { k: "trait", d: cadre.map((q, i) => m.plume([q, cadre[(i + 1) % 4]!], { w: 1.4, jit: 0.3 })).join("") });
    if (p.porte.verrou) els.push({ k: "trait", d: chemin(ellipse(b[0] + b[2] / 2, b[1] + b[3] / 2, Math.min(3.4, e * 0.36), Math.min(3.4, e * 0.36), 10), true), c: "garance" });
    obstacles.push(boite(b[0], b[1], b[2], b[3]));
  }
  // Porte secrète : une barre à la garance là où le couloir part.
  for (const p of plan.passages.filter((q) => secrets.has(q.id))) {
    const m = main(`secret-${p.id}`);
    for (const [x, y] of [p.cases[0]!, p.cases[p.cases.length - 1]!]) for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      const q = aQui.get(cle(x + i, y + j));
      if (!q || q === p.id || !ouvert.has(`${cle(x, y)}|${cle(x + i, y + j)}`)) continue;
      const [cx, cy] = P(x + 0.5 + i * 0.5, y + 0.5 + j * 0.5);
      const [ux, uy] = [Math.abs(j) * c * 0.5, Math.abs(i) * c * 0.5];
      els.push({ k: "trait", d: m.plume([[cx - ux, cy - uy], [cx + ux, cy + uy]], { w: Math.max(5, c * 0.26), jit: 0.3, taper: 0.8 }), c: "garance" });
    }
  }
  // Suite inconnue : le couloir se perd au crayon.
  for (const p of plan.passages.filter((q) => q.amorce)) {
    const fin = p.cases.slice(-p.largeur);
    const [cx, cy] = P(fin.reduce((s, q) => s + q[0], 0) / fin.length + 0.5, fin.reduce((s, q) => s + q[1], 0) / fin.length + 0.5);
    els.push({ k: "texte", x: cx, y: cy + 6, lignes: ["?"], t: Math.max(16, c * 0.8), police: "main", anc: "middle" });
    obstacles.push(boite(cx - 8, cy - 10, 16, 20));
  }

  // ----- entrées
  for (const a of plan.acces) {
    const m = main(`acces-${a.nom}`);
    const [i, j] = DIR[a.cote];
    const [cx, cy] = P(a.case[0] + 0.5 + i * 0.5, a.case[1] + 0.5 + j * 0.5);
    const enc: Encre = a.mj?.secret ? "garance" : "encre";
    let d = "";
    for (let k = 0; k < 4; k++) {
      const w = (0.46 - k * 0.07) * c;
      const [px, py] = [cx + i * (3 + k * 5), cy + j * (3 + k * 5)];
      d += m.plume([[px - Math.abs(j) * w, py - Math.abs(i) * w], [px + Math.abs(j) * w, py + Math.abs(i) * w]], { w: 1.5, jit: 0.3 });
    }
    const [fx, fy] = [cx + i * 40, cy + j * 40];
    const [tx, ty] = [cx + i * 23, cy + j * 23];
    d += m.plume([[fx, fy], [tx, ty]], { w: 1.6 }) + m.plume([[tx + i * 8 - j * 6, ty + j * 8 - i * 6], [tx, ty], [tx + i * 8 + j * 6, ty + j * 8 + i * 6]], { w: 1.4 });
    els.push({ k: "trait", d, c: enc });
    obstacles.push(boite(Math.min(cx, fx) - 9, Math.min(cy, fy) - 9, Math.abs(fx - cx) + 18, Math.abs(fy - cy) + 18));
  }

  // ----- écritures
  const sols = [...aQui.keys()].map((k) => boite(...P(k % 1000, Math.floor(k / 1000)), c, c));
  const et = new Etiqueteur(boite(8, haut - 6, W - 16, H - haut - 8), obstacles, main("etiquettes"));
  const me = main("echelle");
  const pas = c >= 20 ? 4 : 6;
  // Échelle et nord dans un coin libre du sol.
  const coin = ([[W - 40 - pas * c, H - 24], [30, H - 24], [30, haut + 24], [W - 40 - pas * c, haut + 24]] as Point[]).find(([x, y]) => sols.every((s) => s.x1 < x - 34 || s.x0 > x + pas * c + 8 || s.y1 < y - 30 || s.y0 > y + 10) && et.libre(boite(x - 30, y - 28, pas * c + 34, 36), 2)) ?? [W - 40 - pas * c, H - 14];
  const [ex, ey] = coin;
  els.push({ k: "trait", d: me.plume([[ex, ey], [ex + pas * c, ey]], { w: 1.3 }) + [0, pas / 2, pas].map((k) => me.plume([[ex + k * c, ey - 5], [ex + k * c, ey + 5]], { w: 1 })).join("") + me.plume([[ex - 18, ey + 6], [ex - 18, ey - 20]], { w: 1.4 }) + me.plume([[ex - 23, ey - 13], [ex - 18, ey - 21], [ex - 13, ey - 13]], { w: 1.2 }) });
  els.push({ k: "texte", x: ex + (pas * c) / 2, y: ey - 10, lignes: [`${pas} cases, ${String(pas * 1.5).replace(".", ",")} m`], t: 14, police: "main", anc: "middle" });
  et.poser(boite(ex - 28, ey - 26, pas * c + 36, 34), "échelle");
  if (o.titre) {
    const t = Math.min(23, (23 * (W - 60)) / largeur(o.titre, 23, "main"));
    els.push({ k: "texte", x: 28, y: 32, lignes: [o.titre], t, police: "main" }, { k: "texte", x: 28, y: 53, lignes: [mj ? "Plus le lavis est foncé, plus c'est dangereux." : "Relevé au pas."], t: 14, police: "main" });
    et.poser(boite(28, 10, largeur(o.titre, t, "main"), 48), "titre");
  }

  // Le numéro d'abord : il doit tenir dans la salle, quoi qu'il arrive.
  const dedans = (s: SalleVue): Boite => {
    const [x0, y0] = P(s.rect.x, s.rect.y);
    return boite(x0 + 1, y0 + 1, s.rect.w * c - 2, s.rect.h * c - 2);
  };
  const centre = (s: SalleVue): Point => P(s.rect.x + s.rect.w / 2, s.rect.y + s.rect.h / 2);
  const autres = (s: SalleVue) => plan.salles.filter((q) => q !== s);
  if (mj) {
    const z = Math.max(16, Math.min(22, c * 0.95));
    for (const s of plan.salles) {
      const w = largeur(String(s.mj!.numero), z, "texte", true);
      const place = ([x, y]: Point) => boite(x - w / 2, y - z * 0.6, w, z * 1.15);
      const [mx, my] = centre(s);
      // Au centre, sinon un peu à côté du signe qui s'y trouve.
      const [cx, cy] = ([[0, 0], [0, -14], [0, 14], [-14, 0], [14, 0], [-14, -14], [14, -14], [-14, 14], [14, 14]] as Point[]).map(([i, j]): Point => [mx + i, my + j]).find((q) => et.libre(place(q), 0)) ?? [mx, my];
      const b = place([cx, cy]);
      els.push({ k: "texte", x: cx, y: cy + z * 0.34, lignes: [String(s.mj!.numero)], t: z, police: "texte", anc: "middle", gras: true, ...(s.mj!.secrete ? { c: "garance" as const } : {}) });
      et.poser(b, String(s.mj!.numero));
      if (s.mj!.vue) els.push({ k: "trait", d: main(`vue-${s.id}`).plume(ellipse(cx, cy, w / 2 + 6, z * 0.72, 16), { w: 1.2, jit: 0.8 }) });
    }
    // Pièges et trésors : un signe, le détail est sur la page.
    for (const s of plan.salles) {
      const m = main(`signes-${s.id}`);
      const [x0, y0] = P(s.rect.x, s.rect.y);
      const [w, h] = [s.rect.w * c, s.rect.h * c];
      const coins: Point[] = [[x0 + w * 0.76, y0 + h * 0.77], [x0 + w * 0.24, y0 + h * 0.77], [x0 + w * 0.76, y0 + h * 0.25], [x0 + w * 0.24, y0 + h * 0.25]];
      for (const [on, dessin] of [
        [!!s.mj!.piege, ([x, y]: Point): El[] => [{ k: "trait", d: m.plume([[x - 6, y - 6], [x + 6, y + 6]], { w: 3 }) + m.plume([[x + 6, y - 6], [x - 6, y + 6]], { w: 3 }), c: "garance" }]],
        [!!s.mj!.butin, ([x, y]: Point): El[] => [{ k: "trait", d: chemin(ellipse(x, y, 6, 6, 14), true), c: "ocre" }, { k: "trait", d: m.plume(ellipse(x, y, 6, 6, 14), { w: 1.3, jit: 0.3 }) }]],
      ] as const) {
        if (!on) continue;
        const p = coins.find((q) => et.libre(boite(q[0] - 7, q[1] - 7, 14, 14), 1));
        if (!p) continue;
        els.push(...dessin(p));
        et.eviter(boite(p[0] - 7, p[1] - 7, 14, 14));
      }
    }
  }
  // Noms, puis occupants : dans la salle, sinon juste à côté sur la roche, jamais sur une autre salle.
  const couloirs = plan.passages.flatMap((p) => p.cases.map(([x, y]) => boite(...P(x, y), c, c)));
  /** Hors de la salle, le numéro dit à laquelle le texte se rapporte. */
  const placerNom = (s: SalleVue, lignes: string[], t: number, plus: { police: "main" | "texte"; c?: Encre; gras?: boolean }, max: number): boolean => {
    const large = Math.max(...lignes.map((l) => largeur(l, t, plus.police, plus.gras)));
    const p = centre(s);
    const d = { lignes, t, ...plus, p, r: mj ? 11 : 0 };
    if (large < s.rect.w * c - 4 && et.placer({ ...d, dans: dedans(s), centre: !mj })) return true;
    const hors = new Etiqueteur(et.cadre, [...et.obstacles, ...et.posees, ...couloirs, ...autres(s).map((q) => boite(...P(q.rect.x, q.rect.y), q.rect.w * c, q.rect.h * c)), boite(...P(s.rect.x, s.rect.y), s.rect.w * c, s.rect.h * c)], main(`hors-${s.id}`));
    // Contre un côté de la salle.
    const [x0, y0] = P(s.rect.x, s.rect.y);
    const [w, h] = [s.rect.w * c, s.rect.h * c];
    for (const [q, r] of [[[p[0], y0], 4], [[p[0], y0 + h], 4], [[x0 + w, p[1]], 4], [[x0, p[1]], 4]] as [Point, number][]) {
      const e = hors.placer({ ...d, lignes: mj ? [`${s.mj!.numero}${plus.c ? " : " : ". "}${lignes[0]}`, ...lignes.slice(1)] : lignes, p: q, r, max });
      if (!e) continue;
      et.poser(e, e.texte);
      els.push(...hors.els);
      return true;
    }
    return false;
  };
  for (const s of plan.salles) {
    const t = mj ? 14 : Math.min(17, Math.max(14, c * 0.72));
    const police = mj ? "texte" : "main";
    [[s.nom], couper(s.nom, 14), couper(s.nom, 9)].some((l) => placerNom(s, l, t, { police }, 30));
  }
  if (mj) for (const s of plan.salles) if (s.mj!.occupants) [couper(s.mj!.occupants, 26), couper(s.mj!.occupants, 17)].some((l) => placerNom(s, l, 14, { police: "texte", c: "garance", gras: true }, 34));
  els.push(...et.els);

  // ----- zones à cliquer, tout au-dessus
  const clics: El[] = plan.salles.map((s) => ({ k: "g", salle: s.id, nom: s.mj ? `${s.mj.numero}. ${s.nom}` : s.nom, courante: s.id === o.courante, dans: [{ k: "trait", d: chemin(formes.get(s.id)!, true), c: "papier", o: 0 }] }));
  return { w: W, h: H, els: [...els, ...clics], etiquettes: et.posees, obstacles };
}

// ---------- décor ----------

function decorer(m: Main, s: SalleVue, P: (x: number, y: number) => Point, c: number, plan: PlanVu): El[] {
  const { x, y, w, h } = s.rect;
  const [x0, y0] = P(x, y);
  const [L, H0] = [w * c, h * c];
  const [cx, cy] = [x0 + L / 2, y0 + H0 / 2];
  const out: El[] = [];
  const t = (d: string, col: Encre = "encre", o = 0.85): void => void out.push({ k: "trait", d, c: col, o });
  const l = (pts: Point[], col: Encre, o: number, f = m.filtre()): void => void out.push({ k: "lavis", d: m.lavis(pts, { jit: 1 }), c: col, o, f });
  const u = c * 0.5;
  const rect = (X: number, Y: number, a: number, b: number, w0 = 1.1): string =>
    ([[[X, Y], [X + a, Y]], [[X + a, Y], [X + a, Y + b]], [[X + a, Y + b], [X, Y + b]], [[X, Y + b], [X, Y]]] as Point[][]).map((q) => m.plume(q, { w: w0, jit: 0.4 })).join("");
  const rond = (X: number, Y: number, r: number, w0 = 1.1): string => m.plume(ellipse(X, Y, r, r, 12), { w: w0, jit: 0.4 });
  const semer = (n: number, marge = 0.2): Point[] => Array.from({ length: n }, () => [cx + m.decalage(L * (0.5 - marge)), cy + m.decalage(H0 * (0.5 - marge))] as Point).filter(([X, Y]) => {
    const i = Math.floor((X - x0) / c);
    const j = Math.floor((Y - y0) / c);
    return (!s.masque || s.masque[j]?.[i] === "1") && Math.hypot(X - cx, Y - cy) > c * 0.9;
  });
  for (const d of s.decor)
    switch (d) {
      case "colonnes":
        for (const i of [0.2, 0.8]) for (const j of h > 6 ? [0.2, 0.5, 0.8] : [0.24, 0.76]) t(chemin(ellipse(x0 + L * i, y0 + H0 * j, u * 0.42, u * 0.42, 12), true), "encre", 0.8);
        break;
      case "statues":
        for (const i of [0.13, 0.87]) for (const j of [0.25, 0.5, 0.75]) t(rect(x0 + L * i - u * 0.4, y0 + H0 * j - u * 0.4, u * 0.8, u * 0.8) + rond(x0 + L * i, y0 + H0 * j, u * 0.2));
        break;
      case "niches":
        for (let k = 0.18; k < 0.9; k += 0.2) for (const i of [0, 1]) t(m.plume([[x0 + (i ? L : 0), y0 + H0 * k - u * 0.4], [x0 + (i ? L - u * 0.5 : u * 0.5), y0 + H0 * k - u * 0.3], [x0 + (i ? L - u * 0.5 : u * 0.5), y0 + H0 * k + u * 0.3], [x0 + (i ? L : 0), y0 + H0 * k + u * 0.4]], { w: 1 }));
        break;
      case "sarcophage": {
        const [a, b] = [u * 1.5, u * 2.7];
        const [X, Y] = [cx + L * 0.24 - a / 2, cy - b / 2];
        l([[X, Y], [X + a, Y], [X + a, Y + b], [X, Y + b]], "gris", 0.35);
        t(rect(X, Y, a, b, 1.6) + rect(X + 3, Y + 3, a - 6, b - 6, 0.8) + m.plume([[X + a / 2, Y + b * 0.2], [X + a / 2, Y + b * 0.8]], { w: 0.8 }) + m.plume([[X + a * 0.3, Y + b * 0.36], [X + a * 0.7, Y + b * 0.36]], { w: 0.8 }));
        break;
      }
      case "autel":
        l([[cx - u * 1.6, y0 + u * 0.7], [cx + u * 1.6, y0 + u * 0.7], [cx + u * 1.6, y0 + u * 1.7], [cx - u * 1.6, y0 + u * 1.7]], "gris", 0.3);
        t(rect(cx - u * 1.6, y0 + u * 0.7, u * 3.2, u, 1.5) + [-1, 1].map((k) => rond(cx + k * u * 1.1, y0 + u * 1.2, u * 0.16)).join(""));
        break;
      case "bassin":
        l(ellipse(cx - L * 0.02, cy - H0 * 0.22, Math.min(L * 0.3, u * 2.4), Math.min(H0 * 0.16, u * 1.2), 12), "indigo", 0.45);
        t(m.plume(ellipse(cx - L * 0.02, cy - H0 * 0.22, Math.min(L * 0.3, u * 2.4), Math.min(H0 * 0.16, u * 1.2), 16), { w: 1.4 }));
        break;
      case "eau": {
        const b: Point[] = [[x0 + L * 0.1, y0 + H0 * 0.42], [x0 + L * 0.28, y0 + H0 * 0.14], [x0 + L * 0.62, y0 + H0 * 0.1], [x0 + L * 0.86, y0 + H0 * 0.24], [x0 + L * 0.8, y0 + H0 * 0.4], [x0 + L * 0.45, y0 + H0 * 0.38]];
        l(b, "indigo", 0.42);
        l(b.map(([X, Y]) => [X * 0.7 + (x0 + L * 0.5) * 0.3, Y * 0.7 + (y0 + H0 * 0.27) * 0.3] as Point), "indigo", 0.25);
        t(m.plume([...b, b[0]!], { w: 1.1, jit: 1 }) + [0, 1, 2].map((k) => m.plume([[x0 + L * (0.34 + k * 0.13), y0 + H0 * (0.22 + (k % 2) * 0.06)], [x0 + L * (0.4 + k * 0.13), y0 + H0 * (0.2 + (k % 2) * 0.06)], [x0 + L * (0.46 + k * 0.13), y0 + H0 * (0.22 + (k % 2) * 0.06)]], { w: 0.7 })).join(""));
        break;
      }
      case "puits":
        l(ellipse(x0 + L * 0.27, y0 + H0 * 0.32, u * 0.8, u * 0.8, 10), "indigo", 0.5);
        t(rond(x0 + L * 0.27, y0 + H0 * 0.32, u * 1.05, 1.6) + rond(x0 + L * 0.27, y0 + H0 * 0.32, u * 0.7, 0.9));
        break;
      case "gouffre": {
        const g = ellipse(x0 + L * 0.7, y0 + H0 * 0.32, L * 0.2, H0 * 0.2, 12).map(([X, Y]) => [X + m.decalage(c * 0.25), Y + m.decalage(c * 0.25)] as Point);
        l(g, "encre", 0.42);
        l(g.map(([X, Y]) => [X * 0.6 + (x0 + L * 0.7) * 0.4, Y * 0.6 + (y0 + H0 * 0.32) * 0.4] as Point), "encre", 0.4);
        t(m.plume([...g, g[0]!], { w: 1.5 }) + g.map(([X, Y]) => m.plume([[X, Y], [X * 0.82 + (x0 + L * 0.7) * 0.18, Y * 0.82 + (y0 + H0 * 0.32) * 0.18]], { w: 0.7 })).join(""));
        break;
      }
      case "lits":
        for (let k = 0; k < Math.min(5, w - 2); k++) {
          const X = x0 + u * 0.7 + (k * (L - u * 1.4)) / Math.min(5, w - 2);
          t(rect(X, y0 + u * 0.5, u * 1.1, u * 1.9) + m.plume([[X, y0 + u * 0.95], [X + u * 1.1, y0 + u * 0.95]], { w: 0.8 }));
        }
        break;
      case "table":
        l([[x0 + L * 0.58, y0 + H0 * 0.62], [x0 + L * 0.88, y0 + H0 * 0.62], [x0 + L * 0.88, y0 + H0 * 0.8], [x0 + L * 0.58, y0 + H0 * 0.8]], "sienne", 0.28);
        t(rect(x0 + L * 0.58, y0 + H0 * 0.62, L * 0.3, H0 * 0.18, 1.2) + [0.64, 0.73, 0.82].map((k) => rond(x0 + L * k, y0 + H0 * 0.88, u * 0.22)).join(""));
        break;
      case "bancs":
        for (let k = 0.3; k < 0.9; k += 0.12) for (const i of [0.2, 0.62]) t(m.plume([[x0 + L * i, y0 + H0 * k], [x0 + L * (i + 0.18), y0 + H0 * k + 0.5]], { w: 2 }), "encre", 0.6);
        break;
      case "etageres":
        t(rect(x0 + u * 0.4, y0 + u * 0.35, L - u * 0.8, u * 0.7) + Array.from({ length: w }, (_n, k) => m.plume([[x0 + u + k * c * 0.9, y0 + u * 0.35], [x0 + u + k * c * 0.9, y0 + u * 1.05]], { w: 0.7 })).join(""));
        break;
      case "tonneaux": case "jarres":
        for (const [X, Y] of [[0.14, 0.78], [0.14, 0.88], [0.24, 0.86], [0.86, 0.2], [0.78, 0.16]] as Point[]) {
          l(ellipse(x0 + L * X, y0 + H0 * Y, u * 0.38, u * 0.38, 8), "sienne", 0.35, "url(#lv2)");
          t(rond(x0 + L * X, y0 + H0 * Y, u * 0.42) + rond(x0 + L * X, y0 + H0 * Y, u * 0.2, 0.7));
        }
        break;
      case "foyer":
        l(ellipse(x0 + L * 0.24, y0 + H0 * 0.74, u * 0.7, u * 0.6, 9), "sienne", 0.5);
        t(Array.from({ length: 7 }, (_n, k) => rond(x0 + L * 0.24 + Math.cos(k * 0.9) * u * 0.8, y0 + H0 * 0.74 + Math.sin(k * 0.9) * u * 0.7, u * 0.18, 0.9)).join(""));
        break;
      case "coffre":
        l([[x0 + L * 0.78 - u * 0.7, y0 + H0 * 0.2 - u * 0.4], [x0 + L * 0.78 + u * 0.7, y0 + H0 * 0.2 - u * 0.4], [x0 + L * 0.78 + u * 0.7, y0 + H0 * 0.2 + u * 0.45], [x0 + L * 0.78 - u * 0.7, y0 + H0 * 0.2 + u * 0.45]], "ocre", 0.45, "url(#lv2)");
        t(rect(x0 + L * 0.78 - u * 0.7, y0 + H0 * 0.2 - u * 0.4, u * 1.4, u * 0.85, 1.3) + m.plume([[x0 + L * 0.78 - u * 0.7, y0 + H0 * 0.2 - u * 0.05], [x0 + L * 0.78 + u * 0.7, y0 + H0 * 0.2 - u * 0.05]], { w: 0.8 }));
        break;
      case "rails": {
        const v = h >= w;
        const [a, b] = v ? [y0 + 2, y0 + H0 - 2] : [x0 + 2, x0 + L - 2];
        const e = (v ? x0 + L * 0.72 : y0 + H0 * 0.7) + 0;
        const pt = (k: number, z: number): Point => (v ? [z, k] : [k, z]);
        const dans = (k: number) => {
          const [X, Y] = pt(k, e);
          return !s.masque || s.masque[Math.floor((Y - y0) / c)]?.[Math.floor((X - x0) / c)] === "1";
        };
        const q = Array.from({ length: Math.floor((b - a) / 5) }, (_n, k) => a + k * 5).filter(dans);
        if (q.length < 4) break;
        const [q0, q1] = [q[0]!, q[q.length - 1]!];
        t(m.plume([pt(q0, e - 3.4), pt((q0 + q1) / 2, e - 3), pt(q1, e - 3.4)], { w: 1.1 }) + m.plume([pt(q0, e + 3.4), pt((q0 + q1) / 2, e + 3.8), pt(q1, e + 3.4)], { w: 1.1 }) + q.filter((_k, k) => k % 2 === 0).map((k) => m.plume([pt(k, e - 5.6), pt(k, e + 5.6)], { w: 1 })).join(""));
        break;
      }
      case "etais":
        for (const [X, Y] of [[0.24, 0.24], [0.76, 0.24], [0.24, 0.78], [0.76, 0.78]] as Point[]) t(rect(x0 + L * X - 2.5, y0 + H0 * Y - 2.5, 5, 5, 1.4));
        break;
      case "eboulis":
        for (const [X, Y] of semer(12, 0.14)) {
          const r = 2 + Math.abs(m.decalage(c * 0.16));
          t(m.plume(ellipse(X, Y, r, r * 0.8, 6), { w: 0.9, jit: 0.7 }), "encre", 0.7);
        }
        break;
      case "stalagmites":
        for (const [X, Y] of semer(9, 0.14)) t(m.plume([[X - 3, Y + 3], [X, Y - 5], [X + 3, Y + 3]], { w: 1 }) + m.plume([[X + 0.5, Y - 2], [X + 1.4, Y + 2]], { w: 0.6 }), "encre", 0.75);
        break;
      case "champignons":
        for (const [X, Y] of semer(9, 0.14)) {
          l([[X - 4, Y - 2], [X, Y - 6], [X + 4, Y - 2]], "melange", 0.35, "url(#lv2)");
          t(m.plume([[X - 4.5, Y - 1.5], [X, Y - 6], [X + 4.5, Y - 1.5], [X - 4.5, Y - 1.5]], { w: 0.9 }) + m.plume([[X, Y - 1.5], [X, Y + 3.5]], { w: 1 }));
        }
        break;
      case "cristaux":
        for (const [X, Y] of semer(9, 0.12)) {
          l([[X - 3, Y + 3], [X - 1, Y - 7], [X + 3, Y + 2]], "melange", 0.4, "url(#lv2)");
          t(m.plume([[X - 3, Y + 3], [X - 1, Y - 7], [X + 3, Y + 2], [X - 3, Y + 3]], { w: 0.9, jit: 0.3 }));
        }
        break;
      case "ossements":
        for (const [X, Y] of semer(10, 0.14)) {
          const a = m.decalage(1.5);
          const [i, j] = [Math.cos(a) * 5, Math.sin(a) * 5];
          t(m.plume([[X - i, Y - j], [X + i, Y + j]], { w: 1.1 }) + rond(X - i, Y - j, 1.3, 0.8) + rond(X + i, Y + j, 1.3, 0.8), "encre", 0.7);
        }
        break;
      case "armes":
        t(rect(x0 + u * 0.35, y0 + H0 * 0.3, u * 0.6, H0 * 0.4) + [0.36, 0.44, 0.52, 0.6].map((k) => m.plume([[x0 + u * 0.35, y0 + H0 * k], [x0 + u * 1.5, y0 + H0 * k]], { w: 0.9 })).join(""));
        break;
      case "marches": {
        const e = plan.acces.find((a) => a.case[0] >= x && a.case[0] < x + w && a.case[1] >= y && a.case[1] < y + h && !a.mj?.secret);
        if (e) t([1, 2, 3, 4].map((k) => m.plume([[x0 + L * 0.3, y0 + H0 - k * u * 0.5], [x0 + L * 0.7, y0 + H0 - k * u * 0.5]], { w: 1 })).join(""), "encre", 0.7);
        else t([0, 1, 2, 3, 4, 5].map((k) => m.plume([[x0 + L * 0.68, y0 + H0 * (0.2 + k * 0.06)], [x0 + L * 0.92, y0 + H0 * (0.2 + k * 0.06)]], { w: 1 })).join(""), "encre", 0.7);
        break;
      }
      case "fresque":
        t(Array.from({ length: Math.floor(L / 9) }, (_n, k) => m.plume([[x0 + 5 + k * 9, y0 + 5], [x0 + 9 + k * 9, y0 + 9], [x0 + 13 + k * 9, y0 + 5]], { w: 0.9, jit: 0.3 })).join(""), "sienne", 0.9);
        break;
      case "cages":
        t(Array.from({ length: Math.max(2, Math.floor(w / 1.6)) }, (_n, k, a = Math.max(2, Math.floor(w / 1.6))) => rect(x0 + 3 + (k * (L - 6)) / a, y0 + 3, (L - 6) / a - 2, u * 1.6) + [0.3, 0.6].map((z) => m.plume([[x0 + 3 + ((k + z) * (L - 6)) / a, y0 + 3], [x0 + 3 + ((k + z) * (L - 6)) / a, y0 + 3 + u * 1.6]], { w: 0.7 })).join("")).join(""));
        break;
      case "paille":
        for (const [X, Y] of semer(14, 0.12)) t(m.plume([[X - 4, Y + m.decalage(3)], [X + 4, Y + m.decalage(3)]], { w: 0.9 }), "ocre", 1);
        break;
      case "grille":
        t(m.plume([[x0 + 2, y0 + H0 * 0.2], [x0 + L - 2, y0 + H0 * 0.2]], { w: 1.4 }) + Array.from({ length: Math.floor(L / 7) }, (_n, k) => m.plume([[x0 + 5 + k * 7, y0 + H0 * 0.2 - 4], [x0 + 5 + k * 7, y0 + H0 * 0.2 + 4]], { w: 1 })).join(""));
        break;
      case "enclume":
        t(rect(x0 + L * 0.68, y0 + H0 * 0.7, u * 1.3, u * 0.5, 1.8) + m.plume([[x0 + L * 0.68 + u * 0.65, y0 + H0 * 0.7 + u * 0.5], [x0 + L * 0.68 + u * 0.65, y0 + H0 * 0.7 + u]], { w: 3 }));
        break;
      case "tapis":
        l([[x0 + L * 0.3, y0 + H0 * 0.35], [x0 + L * 0.72, y0 + H0 * 0.35], [x0 + L * 0.72, y0 + H0 * 0.7], [x0 + L * 0.3, y0 + H0 * 0.7]], "sienne", 0.3);
        t(rect(x0 + L * 0.3, y0 + H0 * 0.35, L * 0.42, H0 * 0.35, 0.9), "sienne");
    }
  return out;
}
