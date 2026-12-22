// Carte vendue par une guilde : feuille gravée, coloriée à la main, collée dans le carnet par des bandes gommées.
// Traits réguliers de graveur (pas de plume), et par-dessus, en version MJ, les mensonges entourés à la garance.
import type { CarteGuilde } from "../../gen/carte/guilde";
import { lisser, type Pt } from "../../gen/carte/region";
import { boite, boitesTrace, chemin, couper, couperLarge, dansPolygone, ellipse, Etiqueteur, largeur, nommerTous, Main, tache, tirets, touche, type ANommer, type Boite, type Dessin, type El, type Encre, type Point } from "./toile";

const W = 620;
const H = 720;
const X = (p: Pt): Point => [44 + p[0] * 540, 52 + p[1] * 620];

export function dessinerGuilde(graine: string, c: CarteGuilde, gros = 1): Dessin {
  const { region } = c;
  const main = (nom: string) => new Main(`${graine}/guilde/${nom}`);
  const f: El[] = []; // la feuille, posée un peu de travers
  const obstacles: Boite[] = [];
  const trait = (d: string, e: number, plus: Partial<Extract<El, { k: "ligne" }>> = {}): void => void f.push({ k: "ligne", d, e, ...plus });
  const lavis = (m: Main, pts: Point[], col: Encre, o: number, dx = 0, dy = 0): void => void f.push({ k: "lavis", d: m.lavis(pts, { jit: 3, dx, dy }), c: col, o, f: m.filtre() });

  // ----- papier plié en quatre, cadre double à graduations
  f.push({ k: "ombre", x: 16, y: 15, w: 596, h: 700 }, { k: "grain", x: 12, y: 10, w: 596, h: 700 });
  trait("M310 10V710M12 360H608", 2, { c: "crayon", o: 0.22 });
  trait("M26 24H594V696H26Z", 2.4);
  trait("M33 31H587V689H33Z", 0.8);
  let grad = "";
  for (let x = 54; x < 590; x += 28) grad += `M${x} 24v7M${x} 689v7`;
  for (let y = 52; y < 690; y += 28) grad += `M26 ${y}h7M587 ${y}h7`;
  trait(grad, 0.8);

  // ----- coloriage à la main, d'abord : l'encre passe dessus
  const riv = region.riviere.trace.map(X);
  const net = (pts: readonly Point[]) => pts.filter((p) => p[0] >= 33 && p[0] <= 587 && p[1] >= 31 && p[1] <= 689);
  const mc = main("couleur");
  const axe = net(riv);
  const bande = (l: readonly Point[], w: number): Point[] => {
    const cotes = [1, -1].map((s) => l.filter((_, i) => i % 3 === 0 || i === l.length - 1).map(([x, y], i, t) => {
      const [a, b] = [t[Math.max(0, i - 1)]!, t[Math.min(t.length - 1, i + 1)]!];
      const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      return [x - ((b[1] - a[1]) / n) * w * s + mc.decalage(2), y + ((b[0] - a[0]) / n) * w * s + mc.decalage(2)] as Point;
    }));
    return [...cotes[0]!, ...cotes[1]!.reverse()];
  };
  lavis(mc, bande(axe, 8), "indigo", 0.34, 1, 2);
  // Une zone sous la légende ou l'échelle ne s'imprime pas : il n'en resterait qu'un bout.
  const cachee = (q: Point) => (q[0] < 210 && q[1] > 535) || (q[0] > 390 && q[1] > 625) || (q[0] > 310 && q[1] < 175);
  const zones = region.zones.filter((z) => !cachee(X(z.c))).map((z, i) => {
    const m = main(`zone-${i}`);
    return { z, m, c: X(z.c), rx: z.rx * 540, ry: z.ry * 620, contour: tache(m, X(z.c), z.rx * 540, z.ry * 620, 14, 0.12) };
  });
  for (const q of zones) if (q.z.sorte === "foret") lavis(q.m, q.contour, "vessie", 0.16, 3, 2);

  // ----- parcelles de la guilde : hachurées, à l'ocre, un peu à côté du trait
  c.parcelles.forEach((p, i) => {
    const m = main(`parcelle-${i}`);
    const [x, y] = X(p.c);
    const [w, h] = [p.rx * 540, p.ry * 620];
    const coins: Point[] = [[x - w, y - h + 3], [x + w, y - h - 2], [x + w + 3, y + h - 1], [x - w + 2, y + h + 3]];
    lavis(m, coins, "ocre", 0.45, 4, -3);
    trait(chemin(coins, true), 1.5);
    let ha = "";
    for (let k = x - w + 7; k < x + w - 4; k += 5) ha += `M${k.toFixed(1)} ${(y - h + 5).toFixed(1)}l5 ${(h * 2 - 9).toFixed(1)}`;
    trait(ha, 0.5, { o: 0.65 });
  });

  // ----- rivière gravée : deux berges, un filet au milieu
  trait(chemin(axe), 6);
  trait(chemin(axe), 3.8, { c: "feuille" });
  trait(chemin(axe), 0.5, { o: 0.6, tirets: "14 9" });
  obstacles.push(...boitesTrace(axe, 5));

  // ----- routes, avec la route « gardée » en tirets longs
  region.routes.forEach((r, i) => {
    const t = net(r.trace.map(X));
    if (t.length < 3) return;
    if (i === c.sure) {
      trait(chemin(t), 2.4, { tirets: "11 4" });
    } else if (r.sentier) trait(chemin(t), 1.2, { tirets: "3 4" });
    else trait(chemin(t), 2);
    // Pont : la route passe au-dessus de l'eau.
    if (r.gue && c.ponts.includes(r.gue)) {
      const [x, y] = X(r.gue);
      const k = t.reduce((m, p, j) => (Math.hypot(p[0] - x, p[1] - y) < Math.hypot(t[m]![0] - x, t[m]![1] - y) ? j : m), 0);
      const [a, b] = [t[Math.max(0, k - 1)]!, t[Math.min(t.length - 1, k + 1)]!];
      const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const [ux, uy] = [(b[0] - a[0]) / n, (b[1] - a[1]) / n];
      const cote = (s: number) => `M${x - ux * 8 - uy * 4 * s} ${y - uy * 8 + ux * 4 * s}L${x + ux * 8 - uy * 4 * s} ${y + uy * 8 + ux * 4 * s}`;
      trait(cote(1) + cote(-1), 1.6);
    }
    obstacles.push(...boitesTrace(t, 3).map((b) => ({ ...b, souple: true })));
  });

  // ----- cartouche, légende, échelle, rose : places réservées par la géographie
  const mini = 14 * gros;
  const cartouche: { l: string; t: number; gras?: boolean; filet?: boolean }[] = [
    { l: c.titre, t: Math.max(mini, Math.min(21, (21 * 232) / largeur(c.titre, 21, "grav", true))), gras: true },
    ...couperLarge(c.sousTitre, 262, mini, "grav").map((l) => ({ l, t: mini })), { l: "", t: 8, filet: true },
    ...couperLarge(c.editeur, 262, mini, "grav").map((l) => ({ l, t: mini, gras: true })), ...couperLarge(c.vente, 262, mini, "grav").map((l) => ({ l, t: mini })),
  ];
  const hCartouche = cartouche.reduce((x, l) => x + l.t * 1.3, 0) + 26;
  const wLegende = Math.max(154, 52 + 92 * gros);
  const blocs: Boite[] = [boite(322, 42, 256, hCartouche), boite(42, 560, wLegende, 122), boite(404, 640, 176, 42)];
  obstacles.push(...blocs);

  // ----- signes : carrés pleins pour les bourgs, signes convenus pour le reste
  const plein = (d: string): void => void f.push({ k: "trait", d });
  const carre = (x: number, y: number, s: number) => `M${x - s},${y - s}H${x + s}V${y + s}H${x - s}Z`;
  const taille = (g: string) => (g === "ville" ? 11 : g === "bourg" ? 9 : g === "hameau" ? 6 : 5);
  for (const p of region.points) {
    if (p.zone !== undefined) continue;
    const [x, y] = X(p.p);
    if (c.mentions[p.id]?.startsWith("(ferm")) trait(`M${x - 8} ${y - 8}l16 16M${x + 8} ${y - 8}l-16 16`, 3);
    else if (p.donjon || p.genre === "ruine" || p.genre === "mine") plein(p.genre === "mine" || p.donjon === "mine" ? `M${x - 9},${y + 6}L${x},${y - 10}L${x + 9},${y + 6}ZM${x - 3},${y + 6}V${y}H${x + 3}V${y + 6}Z` : `M${x - 9},${y + 7}L${x},${y - 9}L${x + 9},${y + 7}Z`);
    else if (["ville", "bourg", "hameau"].includes(p.genre)) {
      const s = taille(p.genre);
      if (p.genre !== "hameau") trait(carre(x, y, s + 3), 1);
      plein(carre(x, y, s));
    } else {
      f.push({ k: "ligne", d: `${chemin(ellipse(x, y, 5, 5, 16), true)}`, e: 1.4 });
      plein(chemin(ellipse(x, y, 2, 2, 10), true));
    }
    obstacles.push(boite(x - 12, y - 12, 24, 24));
  }

  // La rose des vents choisit son coin sans les cercles du MJ : elle est au même endroit pour tout le monde.
  const vide = new Etiqueteur(boite(38, 36, 544, 648), [...obstacles], main("etiquettes"));
  const rose = (["564 590", "70 470", "564 330", "70 96", "300 640"] as const).map((s) => s.split(" ").map(Number) as [number, number]).find(([x, y]) => vide.libre(boite(x - 26, y - 44, 52, 74), 4));

  // ----- cercles et flèches du MJ, avant les noms : aucun nom ne doit finir sous une flèche
  const mj: El[] = [];
  const m0 = main("mj");
  const cercles = (c.erreurs ?? []).map((e) => {
      const m = m0;
      const [x, y] = X(e.p);
      const r: [number, number] = e.sorte === "route" ? [46, 22] : e.sorte === "echelle" ? [70, 22] : [26, 21];
      if (e.sorte === "absent") mj.push({ k: "trait", d: m.plume([[x - 8, y - 7], [x + 8, y + 7]], { w: 2.8 }) + m.plume([[x + 7, y - 8], [x - 8, y + 8]], { w: 2.8 }), c: "garance" });
      const tour: Point[] = Array.from({ length: 17 }, (_, i) => {
        const a = -0.4 + (i / 16) * 6.5;
        return [x + Math.cos(a) * r[0] * (1 + i * 0.006), y + Math.sin(a) * r[1] * (1 + i * 0.006)] as Point;
      });
      mj.push({ k: "trait", d: m.plume(tour, { w: 2.4 }), c: "garance" });
      obstacles.push(...boitesTrace(tour, 1).filter((b) => !rose || !touche(b, boite(rose[0] - 28, rose[1] - 46, 56, 78))));
      if (e.vrai) {
        const [vx, vy] = X(e.vrai);
        const L = Math.hypot(vx - x, vy - y);
        const [ux, uy] = [(vx - x) / L, (vy - y) / L];
        const t = lisser([[x + ux * 27, y + uy * 23], [(x + vx) / 2 - uy * 14, (y + vy) / 2 + ux * 14], [vx - ux * 9, vy - uy * 9]], 3) as Point[];
        mj.push({ k: "trait", d: tirets(m, t, { w: 1.9, trait: 14, blanc: 4 }) + m.plume([[vx - ux * 18 - uy * 7, vy - uy * 18 + ux * 7], [vx - ux * 5, vy - uy * 5], [vx - ux * 18 + uy * 7, vy - uy * 18 - ux * 7]], { w: 2 }) + m.plume([[vx - 5, vy - 5], [vx + 5, vy + 5]], { w: 2.4 }) + m.plume([[vx + 5, vy - 5], [vx - 5, vy + 5]], { w: 2.4 }), c: "garance" });
        for (const b of boitesTrace(t, 3)) obstacles.push(b);
        obstacles.push(boite(vx - 8, vy - 8, 16, 16));
      }
      return { e, x, y, r };
    });

  const et = new Etiqueteur(boite(38, 36, 544, 648), obstacles, main("etiquettes"), gros);
  if (rose) {
    const [x, y] = rose;
    trait(`M${x} ${y - 25}L${x + 4} ${y - 4}L${x + 25} ${y}L${x + 4} ${y + 4}L${x} ${y + 25}L${x - 4} ${y + 4}L${x - 25} ${y}L${x - 4} ${y - 4}Z`, 1);
    trait(`M${x + 4} ${y - 4}l9 -9l-9 5M${x + 4} ${y + 4}l9 9l-5 -9M${x - 4} ${y + 4}l-9 9l9 -5M${x - 4} ${y - 4}l-9 -9l5 9`, 0.7);
    plein(`M${x},${y - 25}L${x + 4},${y - 4}L${x},${y}ZM${x + 25},${y}L${x + 4},${y + 4}L${x},${y}ZM${x},${y + 25}L${x - 4},${y + 4}L${x},${y}ZM${x - 25},${y}L${x - 4},${y - 4}L${x},${y}Z`);
    f.push({ k: "texte", x, y: y - 30, lignes: ["N"], t: mini, police: "grav", anc: "middle", gras: true });
    et.poser(boite(x - 26, y - 44, 52, 74), "N");
  }

  // ----- noms gravés
  et.sacres = region.points.filter((p) => p.zone === undefined).map((p) => boite(X(p.p)[0] - 12, X(p.p)[1] - 12, 24, 24));
  c.parcelles.forEach((p) => et.placer({ lignes: [p.nom], t: 14, police: "grav", gras: true, p: X(p.c), r: 2, centre: true, max: 30 }));
  // Un nom de lieu sur une parcelle se lirait comme le sien.
  for (const p of c.parcelles) et.reserver(boite(X(p.c)[0] - p.rx * 540, X(p.c)[1] - p.ry * 620, p.rx * 1080, p.ry * 1240));
  const nommes: ANommer[] = [...region.points].sort((p, q) => rang(p.genre) - rang(q.genre)).map((p) => {
    const grand = ["ville", "bourg"].includes(p.genre);
    const m = c.mentions[p.id];
    if (p.zone !== undefined) return { id: p.id, nom: p.nom.toUpperCase(), long: p.nom, p: X(p.p), r: 2, t: 14.2 };
    return { id: p.id, nom: grand ? p.nom.toUpperCase() : p.nom, long: p.nom, p: X(p.p), r: 11, t: grand ? 17 : 14.6, gras: true, ...(m ? { sous: [m] } : {}) };
  });
  const depart = { obstacles: [...et.obstacles], posees: [...et.posees], sacres: [...et.sacres] };
  const reserves = c.parcelles.map((p) => boite(X(p.c)[0] - p.rx * 540, X(p.c)[1] - p.ry * 620, p.rx * 1080, p.ry * 1240));
  const renvois = nommerTous(() => {
    const e = new Etiqueteur(et.cadre, [...depart.obstacles, ...depart.posees, ...reserves], main("etiquettes"), gros);
    e.sacres = depart.sacres;
    return e;
  }, et, nommes, { police: "grav", mini: 14.2, trait: "encre", max: 100, dense: region.points.length > 12 });
  for (const k of [0.16, 0.7, 0.45, 0.85]) if (et.placer({ lignes: [region.riviere.nom], t: 14, police: "grav", esp: 1.5, p: axe[Math.floor(axe.length * k)]!, r: 7, max: 22 })) break;
  if (c.sure !== undefined) {
    const t = net(region.routes[c.sure]!.trace.map(X));
    for (const k of [0.55, 0.4, 0.7, 0.3]) if (et.placer({ lignes: ["route sûre"], t: 14, police: "grav", p: t[Math.floor(t.length * k)]!, r: 4, max: 40 })) break;
  }

  // ----- écrits du MJ, avant les arbres pour leur prendre la place
  if (cercles.length) {
    et.sacres.push(...cercles.map((q) => boite(q.x - q.r[0] * 0.8, q.y - q.r[1] * 0.8, q.r[0] * 1.6, q.r[1] * 1.6)));
    const { sacres } = et;
    for (const { e, x, y, r } of cercles) {
      const coupes = [30, 24, 19, 38].map((n) => [...couper(e.titre, n), ...couper(e.verite, n)]);
      const d = { t: 14, police: "texte", gras: true, c: "garance", p: [x, y] as Point, r: Math.min(...r), trait: "garance" } as const;
      et.sacres = sacres;
      if (et.auPlusPres(d, coupes)) continue;
      // Carte chargée : le trait peut passer sur un autre cercle ; en dernier recours, le titre seul (le détail est sur la page de droite).
      et.sacres = [];
      if (!et.auPlusPres(d, coupes)) et.auPlusPres(d, [couper(e.titre, 30), couper(e.titre, 16), couper(e.titre, 10)]);
    }
  }

  // ----- arbres, relief et landes : une matrice de graveur, trouée par les noms
  for (const { z, m, c: q, rx, ry, contour } of zones) {
    let d = "";
    const [px, py] = z.sorte === "colline" ? [34, 22] : z.sorte === "lande" ? [30, 20] : [21, 19];
    let rangee = 0;
    for (let y = q[1] - ry; y <= q[1] + ry; y += py, rangee++)
      for (let x = q[0] - rx + (rangee % 2) * (px / 2); x <= q[0] + rx; x += px) {
        const [X0, Y0] = [Math.round(x + m.decalage(1)), Math.round(y + m.decalage(1))];
        const g = z.sorte === "colline" ? 15 : 7;
        if (X0 < 46 || X0 > 574 || Y0 < 50 || Y0 > 680 || !dansPolygone([X0, Y0 - 4], contour) || !et.libre(boite(X0 - g, Y0 - 15, g * 2, 19), 1)) continue;
        if (c.parcelles.some((p) => Math.abs(X(p.c)[0] - X0) < p.rx * 540 + 10 && Math.abs(X(p.c)[1] - Y0) < p.ry * 620 + 12)) continue;
        d += z.sorte === "foret" ? `M${X0 - 6} ${Y0}l6 -14l6 14zM${X0} ${Y0}v4M${X0 + 1} ${Y0 - 9}l3 7M${X0 + 1} ${Y0 - 5}l1.6 4`
          : z.sorte === "colline" ? `M${X0 - 15} ${Y0}q7 -14 15 -14q8 0 15 14M${X0 + 3} ${Y0 - 12}q3 5 3 9M${X0 + 7} ${Y0 - 9}q2 4 2 7M${X0 + 11} ${Y0 - 5}q1 2 1 4`
          : z.sorte === "brulis" ? `M${X0 - 3} ${Y0}v-7M${X0} ${Y0}v-10M${X0 - 3} ${Y0 - 5}l-3 -3M${X0} ${Y0 - 7}l3 -3M${X0 - 6} ${Y0}h12`
          : z.sorte === "marais" ? `M${X0 - 8} ${Y0}h16M${X0 - 3} ${Y0}v-6M${X0} ${Y0}v-8M${X0 + 3} ${Y0}v-6` : `M${X0 - 3} ${Y0}l-2 -5M${X0} ${Y0}v-6M${X0 + 3} ${Y0}l2 -5`;
      }
    if (d) trait(d, 0.9);
  }
  f.push(...et.els.filter((e) => !("c" in e && e.c === "garance")));

  // ----- cartouche
  const by = 42 + hCartouche;
  f.push({ k: "trait", d: `M322,42H578V${by}H322Z`, c: "feuille" });
  trait(`M322 42H578V${by}H322Z`, 1.7);
  trait(`M328 48H572V${by - 6}H328Z`, 0.7);
  trait(`M322 42l12 0M328 54q8 0 6 -6M572 54q-8 0 -6 -6M328 ${by - 12}q8 0 6 6M572 ${by - 12}q-8 0 -6 6`, 0.8);
  let yc = 56;
  for (const l of cartouche) {
    if (l.filet) trait(`M392 ${yc + 6}H508M446 ${yc + 3}l4 3l-4 3l-4 -3z`, 1);
    else f.push({ k: "texte", x: 450, y: yc + l.t * 0.95, lignes: [l.l], t: l.t, police: "grav", anc: "middle", ...(l.gras ? { gras: true } : {}) });
    yc += l.t * 1.3;
  }

  // ----- légende : seulement ce qui est imprimé
  f.push({ k: "trait", d: `M42,560H${42 + wLegende}V682H42Z`, c: "feuille" });
  trait(`M42 560H${42 + wLegende}V682H42Z`, 1.1);
  const leg: [string, (y: number) => void][] = [["bourg", (y) => plein(carre(59, y - 5, 5))], ["route", (y) => trait(`M50 ${y - 5}h18`, 2)]];
  if (c.sure !== undefined) leg.push(["route gardée, sûre", (y) => trait(`M50 ${y - 5}h20`, 2.4, { tirets: "8 3" })]);
  leg.push(["sentier", (y) => trait(`M50 ${y - 5}h18`, 1.2, { tirets: "3 4" })]);
  if (c.parcelles.length) leg.push(["coupe exploitée", (y) => (f.push({ k: "trait", d: `M51,${y - 10}H67V${y}H51Z`, c: "ocre", o: 0.5 }), trait(`M51 ${y - 10}H67V${y}H51Z`, 1))]);
  else leg.push(["ruine, ouvrage", (y) => plein(`M51,${y}L59,${y - 12}L67,${y}Z`)]);
  leg.forEach(([t, d], i) => {
    const y = 584 + i * 22;
    d(y);
    f.push({ k: "texte", x: 78, y, lignes: [t], t: mini, police: "grav" });
  });

  // ----- échelle à quatre cases
  f.push({ k: "trait", d: "M404,640H580V682H404Z", c: "feuille" });
  for (let i = 0; i < 4; i++) (i % 2 ? (d: string) => trait(d, 1) : plein)(`M${420 + i * 34},650H${454 + i * 34}V656H${420 + i * 34}Z`);
  f.push({ k: "texte", x: 420, y: 674, lignes: ["0"], t: mini, police: "grav", anc: "middle" }, { k: "texte", x: 550, y: 674, lignes: [`${c.lieues} lieues`], t: mini, police: "grav", anc: "middle" });

  f.push(...mj, ...et.els.filter((e) => "c" in e && e.c === "garance"));
  const m = main("bandes");
  const bandes: El[] = [[0, 14, -38], [558, 2, 40], [0, 676, 38], [560, 688, -36]].map(([x, y, a]) => ({ k: "g", tourne: [a!, x! + 34, y! + 11], dans: [{ k: "lavis", d: m.lavis([[x!, y!], [x! + 34, y! - 1], [x! + 68, y!], [x! + 69, y! + 22], [x! + 34, y! + 23], [x!, y! + 22]], { jit: 1 }), c: "ocre", o: 0.42, f: "url(#lv2)" }] }));
  // Les noms qui n'ont pas trouvé de place : un papillon à droite de la carte, en plein écran.
  // Sur la page du carnet, où la feuille prend déjà toute la place, ils sont écrits en regard (PageCartes).
  const cote: El[] = [];
  let large = 0;
  const lignesDe = (r: (typeof renvois)[number]) => `${r.n}.\u00a0${r.nom}${r.sous ? ` ${r.sous.join(" ")}` : ""}`;
  if (renvois.length) {
    const t = mini;
    const wCol = 176 * gros;
    const colonnes: { lignes: string[]; y: number }[][] = [[]];
    let y = 64;
    for (const r of renvois) {
      const lignes = couperLarge(lignesDe(r), wCol - 14, t, "grav");
      const h = lignes.length * t * 1.18 + 7;
      if (y + h > H - 50) (colonnes.push([]), (y = 64));
      colonnes.at(-1)!.push({ lignes, y });
      y += h;
    }
    large = colonnes.length * wCol + 26;
    const bas = colonnes.length > 1 ? H - 44 : y + 4;
    cote.push({ k: "ombre", x: W + 6, y: 45, w: large - 14, h: bas - 40 }, { k: "grain", x: W + 2, y: 40, w: large - 14, h: bas - 40 }, { k: "ligne", d: `M${W + 8} 46H${W + large - 18}V${bas - 6}H${W + 8}Z`, e: 0.8 });
    colonnes.forEach((col, i) =>
      col.forEach((r) => {
        const x = W + 18 + i * wCol;
        cote.push({ k: "texte", x, y: r.y + t * 0.9, lignes: r.lignes, t, police: "grav" });
        et.posees.push({ ...boite(x, r.y, Math.max(...r.lignes.map((q) => largeur(q, t, "grav"))), r.lignes.length * t * 1.18), texte: r.lignes.join(" ") });
      }),
    );
  }
  return { w: W, h: H, els: [{ k: "g", tourne: [-1.1, 310, 360], dans: f }, ...bandes], etiquettes: et.posees, obstacles, ...(large ? { renvois: { lignes: renvois.map(lignesDe), w: large, els: cote } } : {}) };
}

const rang = (g: string): number => ({ ville: 0, bourg: 1, hameau: 2 })[g] ?? 3;
