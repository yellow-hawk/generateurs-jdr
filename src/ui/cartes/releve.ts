// Relevé d'exploration : dessiné à la plume et au lavis dans le carnet, au fil de la marche.
// Ce que le groupe n'a pas vu reste au crayon ; les notes de marge et les ratures viennent des pages du carnet.
import { lisser, type Point as Lieu, type Pt, type Region } from "../../gen/carte/region";
import { arbre, colline, sapin, souche, symbole, touffe } from "./symboles";
import { boite, boitesTrace, couper, dansPolygone, ellipse, Etiqueteur, nommerTous, largeur, Main, ruban, tache, tirets, type ANommer, type Boite, type Dessin, type El, type Encre, type Point } from "./toile";

const W = 620;
const H = 720;
const MARGE = 474;
/** Étapes du groupe dessinées en trajet. */
const ETAPES = 5;
const X = (p: Pt): Point => [14 + p[0] * 462, 26 + p[1] * 660];

export interface DonneesReleve {
  graine: string;
  region: Region;
  notes: { lieu?: string; texte: string }[];
  mj: boolean;
  /** Ce que le MJ ajoute près d'un lieu. */
  secrets: { lieu: string; texte: string }[];
  /** Grossissement des écritures, pour un petit écran. */
  k?: number;
}

export function dessinerReleve(d: DonneesReleve): Dessin {
  const { region, mj, k: gros = 1 } = d;
  const main = (nom: string) => new Main(`${d.graine}/releve/${nom}`);
  const graineDe = (id: string) => region.points.find((p) => p.id === id)?.graine ?? id;
  const els: El[] = [];
  const obstacles: Boite[] = [];
  const lavis = (m: Main, pts: Point[], c: Encre, o: number, dec = 0): void => void els.push({ k: "lavis", d: m.lavis(pts, { jit: 2, dx: dec, dy: dec }), c, o, f: m.filtre() });
  const publics = region.points.filter((p) => !p.reserve);
  const vus = publics.filter((p) => p.visite !== undefined).sort((a, b) => a.visite! - b.visite!);
  // Au-delà des dernières étapes, le trajet n'est plus qu'un écheveau.
  const etapes = vus.slice(-ETAPES);
  const dense = publics.length > 12;
  // Vu de loin : une zone près d'un lieu visité, ou traversée en chemin.
  const pres = (c: Pt, r: number) => vus.some((v) => Math.hypot(v.p[0] - c[0], v.p[1] - c[1]) < r);

  const riv = region.riviere.trace.map(X).filter((p) => p[0] < MARGE - 8);
  const zones = region.zones.map((z, i) => {
    const m = main(`zone-${i}`);
    const c = X(z.c);
    const [rx, ry] = [z.rx * 462, z.ry * 660];
    const contour = tache(m, c, rx, ry).map(([x, y]) => [Math.min(MARGE - 6, x), y] as Point);
    return { z, m, c, rx, ry, contour, vue: pres(z.c, 0.36 + Math.max(z.rx, z.ry) / 2) || vus.some((v) => v.zone === i) };
  });

  // ----- lavis des paysages connus, hachures au crayon pour le reste
  zones.forEach(({ z, m, c, rx, ry, contour, vue }, i) => {
    if (!vue) {
      const id = `rl${i}`;
      const large = tache(m, c, rx * 1.1, ry * 1.15, 11, 0.1).map(([x, y]) => [Math.min(MARGE - 6, x), y] as Point);
      els.push({ k: "clip", id, d: m.lavis(large, { jit: 3 }), dans: [{ k: "trait", d: m.hachures(c[0] - rx * 1.4, c[1] - ry * 1.4, c[0] + rx * 1.3, c[1] + ry * 1.4, 8).join(""), c: "crayon", o: 0.55 }] });
      return;
    }
    switch (z.sorte) {
      case "foret":
        lavis(m, contour, "vessie", 0.26, 4);
        lavis(m, tache(m, [c[0] + rx * 0.12, c[1] + ry * 0.1], rx * 0.72, ry * 0.7).map(([x, y]) => [Math.min(MARGE - 8, x), y] as Point), "vessie", 0.2);
        lavis(m, tache(m, [c[0] - rx * 0.25, c[1] + ry * 0.3], rx * 0.34, ry * 0.32), "indigo", 0.09);
        break;
      case "lande":
        lavis(m, contour, "ocre", 0.16);
        lavis(m, tache(m, [c[0] + rx * 0.2, c[1] + ry * 0.2], rx * 0.5, ry * 0.45), "melange", 0.07);
        break;
      case "colline":
        lavis(m, contour, "gris", 0.13);
        lavis(m, tache(m, [c[0] + rx * 0.2, c[1] + ry * 0.25], rx * 0.6, ry * 0.5), "sienne", 0.1);
        break;
      case "brulis":
        lavis(m, contour, "gris", 0.22, 2);
        lavis(m, tache(m, c, rx * 0.55, ry * 0.5), "encre", 0.12);
        break;
      case "marais":
        lavis(m, contour, "indigo", 0.12);
        lavis(m, contour, "vessie", 0.13, 3);
    }
  });

  // ----- rivière : deux lavis, deux berges, quelques rides
  const mr = main("riviere");
  const axe = riv.filter((_, i) => i % 3 === 0 || i === riv.length - 1);
  lavis(mr, ruban(mr, axe, 12, 3), "indigo", 0.24);
  lavis(mr, ruban(mr, axe.slice(2, -3).map(([x, y]) => [x, y + 2] as Point), 5, 2), "indigo", 0.18);
  const berge = (s: number): Point[] => axe.map(([x, y], i) => {
    const [a, b] = [axe[Math.max(0, i - 1)]!, axe[Math.min(axe.length - 1, i + 1)]!];
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [x - ((b[1] - a[1]) / n) * 10.5 * s, y + ((b[0] - a[0]) / n) * 10.5 * s] as Point;
  });
  let berges = "";
  for (const s of [1, -1]) {
    const l = berge(s);
    // Plusieurs traits qui se reprennent, comme une main qui lève la plume.
    for (let i = 0; i < l.length - 2; i += 5) berges += mr.plume(l.slice(i, i + 7), { w: 1.5, jit: 0.8 });
  }
  for (let i = 3; i < axe.length - 3; i += 4) berges += mr.plume([[axe[i]![0] - 6, axe[i]![1] - 1], [axe[i]![0], axe[i]![1] - 3], [axe[i]![0] + 7, axe[i]![1] - 1]], { w: 0.7, jit: 0.6 });
  els.push({ k: "trait", d: berges });
  obstacles.push(...boitesTrace(riv, 11));

  // ----- chemins connus, puis le trajet du groupe
  const cote = (id: string) => publics.find((p) => p.id === id);
  const connues = region.routes.filter((r) => cote(r.de) && (r.vers === "bord" ? cote(r.de)?.visite !== undefined : cote(r.vers)));
  const recent = (id: string) => etapes.some((e) => e.id === id);
  const parcouru = (r: Region["routes"][number]) => recent(r.de) && recent(r.vers);
  for (const r of connues) {
    // Pays bien rempli : les chemins dont on a seulement entendu parler ne sont plus tracés.
    if (dense && !parcouru(r) && !(cote(r.de)?.visite !== undefined && cote(r.vers)?.visite !== undefined)) continue;
    const m = main(`route-${graineDe(r.de)}-${graineDe(r.vers)}`);
    const t = r.trace.map(X).filter((p) => p[0] < MARGE - 4 && p[0] > 4);
    if (t.length < 3) continue;
    if (parcouru(r)) els.push({ k: "trait", d: tirets(m, t, { w: 1.5 }) });
    else els.push({ k: "trait", d: tirets(m, t, { w: 1, trait: 5, blanc: 7 }), c: "crayon" });
    obstacles.push(...boitesTrace(t, 3).map((b) => ({ ...b, souple: true })));
  }
  // Pas de route entre deux étapes : le groupe a coupé à travers.
  for (let i = 1; i < etapes.length; i++) {
    const [a, b] = [etapes[i - 1]!, etapes[i]!];
    if (connues.some((r) => [r.de, r.vers].includes(a.id) && [r.de, r.vers].includes(b.id))) continue;
    const m = main(`trajet-${i}`);
    const [p, q] = [X(a.p), X(b.p)];
    const mi: Point = [(p[0] + q[0]) / 2 + m.decalage(26), (p[1] + q[1]) / 2 + m.decalage(26)];
    const t = lisser([p, mi, q], 3) as Point[];
    els.push({ k: "trait", d: tirets(m, t, { w: 1.4 }) });
    obstacles.push(...boitesTrace(t, 3).map((b) => ({ ...b, souple: true })));
  }

  // ----- symboles
  const signe = (p: Lieu): void => {
    if (p.zone !== undefined) return;
    const m = main(`lieu-${p.graine}`);
    const [x, y] = X(p.p);
    const connu = p.visite !== undefined;
    if (!connu && !p.reserve) {
      // Entendu parler, jamais vu : un rond au crayon.
      els.push({ k: "trait", d: m.plume(ellipse(x, y, 9, 7, 12), { w: 1.1, jit: 1 }), c: "crayon" });
      obstacles.push(boite(x - 10, y - 8, 20, 16));
      return;
    }
    const s = symbole(m, p.genre, p.donjon, x, y);
    els.push(...s.els);
    obstacles.push(boite(x - s.rx, y - s.ry, s.rx * 2, s.ry * 2));
  };
  publics.forEach(signe);

  // Les lieux cachés prennent leur place avant les noms, mais seulement quand le MJ regarde.
  const caches = mj ? region.points.filter((q) => q.reserve) : [];
  for (const p of caches) {
    const m = main(`mj-${p.graine}`);
    const [x, y] = X(p.p);
    els.push({ k: "trait", d: m.plume([[x - 7, y - 6], [x + 7, y + 6]], { w: 2.8 }) + m.plume([[x + 6, y - 7], [x - 7, y + 7]], { w: 2.8 }), c: "garance" });
    obstacles.push(boite(x - 9, y - 9, 18, 18));
  }

  const galeries = (mj ? region.galeries : []).map((g, i) => {
    const m = main(`galerie-${i}`);
    const [a, b] = [X(g.de), X(g.vers)];
    const t = lisser([a, [(a[0] + b[0]) / 2 + m.decalage(24), (a[1] + b[1]) / 2 + 18], b], 3) as Point[];
    els.push({ k: "trait", d: tirets(m, t, { w: 2.3, trait: 4, blanc: 6 }), c: "garance" });
    obstacles.push(...boitesTrace(t, 3).map((b) => ({ ...b, souple: true })));
    return { g, t };
  });

  // Feux de camp aux étapes : une nuit sur deux tronçons.
  const nuits: Point[] = [];
  const parcourues = connues.filter(parcouru);
  parcourues.filter((_, i) => i % 2 === 0).forEach((r, i) => {
    const t = r.trace.map(X);
    // Ni dans l'eau, ni sur un lieu : on plante la tente ailleurs sur le chemin.
    const p = [0.5, 0.4, 0.6, 0.3, 0.7, 0.22, 0.78].map((k) => t[Math.floor(t.length * k)]!).find((q) => q[0] < MARGE - 20 && riv.every((e) => Math.hypot(e[0] - q[0] - 9, e[1] - q[1] + 6) > 26) && publics.every((l) => Math.hypot(X(l.p)[0] - q[0], X(l.p)[1] - q[1]) >= 30));
    if (!p) return;
    const m = main(`nuit-${i}`);
    const [x, y] = [p[0] + 9, p[1] - 6];
    els.push({ k: "lavis", d: m.lavis([[x - 6, y + 3], [x, y - 10], [x + 6, y + 3]], { jit: 0.5 }), c: "sienne", o: 0.55, f: m.filtre() }, { k: "trait", d: m.plume([[x - 7, y + 4], [x, y - 10], [x + 7, y + 4], [x - 7, y + 4]], { w: 1.1, jit: 0.3 }) });
    obstacles.push(boite(x - 8, y - 11, 16, 16));
    nuits.push([x, y]);
  });

  // ----- étiquettes : les lieux d'abord, les paysages ensuite
  const et = new Etiqueteur(boite(6, 14, MARGE - 14, H - 24), obstacles, main("etiquettes"), gros);
  // Nord et échelle, en bas à droite de la page de gauche.
  const mn = main("nord");
  const outils: El[] = [{ k: "trait", d: mn.plume([[424, 640], [425, 610], [425, 584]], { w: 1.5 }) + mn.plume([[416, 597], [425, 582], [433, 598]], { w: 1.3 }) }, { k: "texte", x: 425, y: 576, lignes: ["N"], t: 16 * gros, police: "main", anc: "middle" }];
  const placeNord = [[424, 612], [440, 60], [30, 60], [30, 640]].find(([x, y]) => et.libre(boite(x! - 16, y! - 52, 32, 84), 4)) ?? [424, 612];
  const [nx, ny] = [placeNord[0]! - 424, placeNord[1]! - 612];
  els.push({ k: "g", dans: decaler(outils, nx, ny) });
  et.eviter(boite(placeNord[0]! - 16, placeNord[1]! - 52, 32, 84));
  const km = "≈ 5 km";
  const oE = [[40, 690], [330, 690], [180, 700]].find(([x, y]) => et.libre(boite(x! - 4, y! - 26, 100, 36), 3)) ?? [40, 690];
  const [ex, ey] = oE as [number, number];
  els.push({ k: "trait", d: mn.plume([[ex, ey], [ex + 82, ey + 1]], { w: 1.3 }) + mn.plume([[ex, ey - 6], [ex, ey + 6]], { w: 1 }) + mn.plume([[ex + 41, ey - 4], [ex + 41, ey + 4]], { w: 1 }) + mn.plume([[ex + 82, ey - 5], [ex + 82, ey + 6]], { w: 1 }) });
  els.push({ k: "texte", x: ex, y: ey - 11, lignes: ["2 km"], t: 14 * gros, police: "main", barre: true }, { k: "texte", x: ex + 42 * gros, y: ey - 11, lignes: [km], t: 14 * gros, police: "main" });
  et.poser(boite(ex - 2, ey - 11 - 14 * gros, 98 * gros, 20 + 14 * gros), "échelle");

  et.sacres.push(...region.points.filter((p) => p.zone === undefined && (mj || !p.reserve)).map((p) => boite(X(p.p)[0] - 17, X(p.p)[1] - 14, 34, 28)));
  // Les noms, lieux et bois ensemble : du plus grand au plus petit, puis des numéros renvoyés en marge.
  const nommes: ANommer[] = publics.map((p) => {
    const connu = p.visite !== undefined;
    const z = p.zone === undefined ? undefined : zones[p.zone];
    const nom = connu || z?.vue ? p.nom : `${p.nom}\u00a0?`;
    if (z) return { id: p.id, nom, p: [Math.min(z.c[0], MARGE - 70), z.c[1] - z.ry * 0.35], r: 2, t: 16 };
    const sy = symbole(main("mesure"), p.genre, p.donjon, 0, 0);
    return { id: p.id, nom, p: X(p.p), r: connu ? Math.max(sy.rx, sy.ry) * 0.86 : 10, t: connu ? 17 : 15 };
  });
  const depart = { obstacles: [...et.obstacles], posees: [...et.posees] };
  const renvois = nommerTous(() => {
    const e = new Etiqueteur(et.cadre, [...depart.obstacles, ...depart.posees], main("etiquettes"), gros);
    e.sacres = et.sacres;
    return e;
  }, et, nommes, { police: "main", mini: 14.2, trait: "encre", max: 100, dense });
  for (const p of caches) et.auPlusPres({ t: 14, police: "texte", gras: true, c: "garance", p: X(p.p), r: 10, trait: "garance" }, [couper(p.nom, 24), couper(p.nom, 12)]);
  // Passages de la rivière : une rature où le pont n'est plus.
  region.routes.filter((r) => connues.includes(r) && r.gue).slice(0, 2).forEach((r, i) => {
    const p = X(r.gue!);
    if (p[0] > MARGE - 30) return;
    if (parcouru(r) && i === 0) {
      et.placer({ lignes: ["pont", "effondré, passer", "au gué"], t: 14, police: "main", p, r: 14, barre: true, max: 90 });
    } else et.placer({ lignes: ["gué ?"], t: 14, police: "main", p, r: 14, max: 60 });
  });
  zones.forEach(({ z, c, vue }) => {
    if (z.lieu && region.points.some((p) => p.id === z.lieu && !p.reserve)) return;
    if (!vue) return void et.placer({ lignes: [{ foret: "bois ?", lande: "landes ?", colline: "crêtes ?", marais: "marais ?", brulis: "pas allé : cendres" }[z.sorte]], t: 15, police: "main", p: c, r: 4, centre: true, max: 60 });
    if (z.sorte === "brulis" || z.sorte === "marais") et.placer({ lignes: [z.sorte === "brulis" ? "cendres" : "tourbe"], t: 14, police: "main", p: c, r: 4, centre: true, max: 50 });
  });
  const mR = riv[Math.floor(riv.length * 0.6)]!;
  for (const k of [0.6, 0.35, 0.8, 0.2]) if (et.placer({ lignes: [region.riviere.nom], t: 16, police: "main", c: "indigo", p: riv[Math.floor(riv.length * k)] ?? mR, r: 13, max: 26 })) break;
  nuits.forEach((p, i) => et.placer({ lignes: [`nuit ${i + 1}`], t: 14, police: "main", p, r: 9, max: 50 }));

  // ----- couche du MJ : ce qu'il sait des galeries et des occupants
  for (const { g, t } of galeries) et.placer({ lignes: couper(g.texte, 28), t: 14, police: "texte", gras: true, c: "garance", p: t[Math.floor(t.length / 2)]!, r: 6, trait: "garance" });
  if (mj)
    for (const s of d.secrets) {
      const p = region.points.find((q) => q.id === s.lieu);
      if (p) et.placer({ lignes: couper(s.texte, 26), t: 14, police: "texte", gras: true, c: "garance", p: X(p.p), r: 22, trait: "garance" });
    }

  // ----- grands blancs : ce que personne n'a vu, au crayon
  const blancs = ([[0.12, 0.12], [0.8, 0.1], [0.85, 0.62], [0.5, 0.94], [0.1, 0.92], [0.78, 0.9], [0.46, 0.08]] as Pt[])
    .filter((p) => !pres(p, 0.3) && region.zones.every((z) => Math.hypot(z.c[0] - p[0], z.c[1] - p[1]) > (z.rx + z.ry) / 2 + 0.09))
    .slice(0, 2);
  blancs.forEach((p, i) => {
    const m = main(`blanc-${i}`);
    const [x, y] = X(p);
    if (!et.libre(boite(x - 34, y - 26, 68, 52), 2)) return;
    els.push({ k: "clip", id: `bl${i}`, d: m.lavis(tache(m, [x, y], 52, 40, 10, 0.12), { jit: 3 }), dans: [{ k: "trait", d: m.hachures(x - 70, y - 46, x + 60, y + 46, 9).join(""), c: "crayon", o: 0.5 }] });
    et.placer({ lignes: ["?"], t: 20, police: "main", p: [x, y], r: 2, centre: true, max: 20 });
  });

  // ----- décor : jamais sous une étiquette, un symbole ou un chemin
  zones.forEach(({ z, contour, c, rx, ry, vue }, i) => {
    if (!vue) return;
    const m = main(`decor-${i}`);
    let dessin = "";
    const poses: Point[] = [];
    const pas = { foret: 15, brulis: 19, lande: 24, colline: 30, marais: 20 }[z.sorte];
    const l: Point[] = [];
    for (let y = c[1] - ry; y <= c[1] + ry + 4; y += pas * 0.82) for (let x = c[0] - rx; x <= c[0] + rx; x += pas) l.push([x + m.decalage(pas * 0.42), y + m.decalage(pas * 0.34)]);
    for (const [x, y] of l) {
      const s = 0.85 + m.decalage(0.18) + 0.1;
      const g = z.sorte === "colline" ? 1 : 0.55;
      const b = boite(x - 9 * g * 1.6, y - 13, 18 * g * 1.6, 17);
      if (x > MARGE - 14 || x < 14 || !dansPolygone([x, y - 3], contour) || !et.libre(b, 1) || poses.some((p) => Math.hypot(p[0] - x, p[1] - y) < pas * 0.62)) continue;
      // Quelques trous dans la forêt : une clairière se voit, un semis régulier non.
      if (z.sorte === "foret" && m.decalage(1) > 0.72) continue;
      poses.push([x, y]);
      dessin += z.sorte === "foret" ? (m.decalage(1) > 0.35 ? sapin(m, x, y, s * 0.95) : arbre(m, x, y, s)) : z.sorte === "brulis" ? souche(m, x, y, s) : z.sorte === "colline" ? colline(m, x, y, s) : touffe(m, x, y, s);
    }
    if (dessin) els.push({ k: "trait", d: dessin, o: z.sorte === "lande" ? 0.75 : 1 });
  });
  els.push(...et.els);

  // ----- marge : pli au crayon, notes du voyageur reliées à ce dont elles parlent
  const mm = main("marge");
  els.push({ k: "trait", d: mm.plume([[MARGE, 10], [MARGE - 2, 360], [MARGE, 712]], { w: 0.7, taper: 0.6 }), c: "crayon" });
  // La légende des numéros passe avant les notes du voyageur, qui se poussent.
  const legende = renvois.flatMap(({ n, nom }) => couper(`${n}.\u00a0${nom}`, Math.floor(17 / gros)).map((t, i) => ({ t, i })));
  const pas = 17 * gros;
  const hLegende = legende.length ? legende.length * pas + 34 : 0;
  if (legende.length) {
    const y0 = H - 24 - hLegende + pas;
    els.push({ k: "texte", x: MARGE + 11, y: y0, lignes: legende.map((l) => (l.i ? `\u00a0\u00a0\u00a0${l.t}` : l.t)), t: 14 * gros, police: "main" });
    et.poser(boite(MARGE + 11, y0 - 13 * gros, Math.max(...legende.map((l) => largeur(l.t, 14 * gros, "main") + (l.i ? 12 : 0))), legende.length * pas), legende.map((l) => l.t).join(" "));
  }
  let place = H - 60 - hLegende - (legende.length ? 0 : 74);
  const notes = d.notes.filter((n) => (place -= couper(n.texte, Math.floor(17 / gros)).length * 18 * gros + 14) > 0);
  const colonnes = notes.map((n) => ({ ...n, lignes: couper(n.texte, Math.floor(17 / gros)), y: n.lieu ? X(region.points.find((p) => p.id === n.lieu)!.p)[1] : undefined }));
  const haut = colonnes.reduce((s, n) => s + n.lignes.length * 18 * gros, 0);
  const croquis = legende.length ? 0 : 74;
  const vide = Math.max(12, (H - 60 - hLegende - haut - croquis) / Math.max(1, colonnes.length));
  let y = 44;
  // Un croquis sous la première note qui en appelle un : une clé pour un lieu fouillé, une feuille pour un bois.
  const dessinee = colonnes.sort((a, b) => (a.y ?? 200) - (b.y ?? 200)).findIndex((n) => n.lieu && region.points.some((p) => p.id === n.lieu && (p.donjon || p.zone !== undefined)));
  colonnes.forEach((n, i) => {
    const yn = Math.max(y, Math.min((n.y ?? y) - 20, y + vide * 0.8));
    const w = Math.max(...n.lignes.map((l) => largeur(l, 14 * gros, "main")));
    els.push({ k: "texte", x: MARGE + 11, y: yn, lignes: n.lignes, t: 14 * gros, police: "main" });
    et.poser(boite(MARGE + 11, yn - 13 * gros, w, n.lignes.length * 17 * gros), n.texte);
    if (n.lieu && n.y !== undefined) els.push({ k: "trait", d: mm.plume([[MARGE + 8, yn + 2], [MARGE - 3, yn + 5]], { w: 1 }) });
    y = yn + n.lignes.length * 17 * gros + 16;
    if (croquis && i === Math.max(0, dessinee)) {
      const p = region.points.find((q) => q.id === n.lieu);
      els.push(...croquisMarge(mm, MARGE + 66, y + 22, p?.donjon ? 2 : p?.zone !== undefined ? 1 : 0));
      y += croquis;
    }
  });
  return { w: W, h: H, els, etiquettes: et.posees, obstacles };
}

/** Petit croquis dans la marge : empreintes, feuille ou clé. */
function croquisMarge(m: Main, x: number, y: number, k: number): El[] {
  if (k === 1) {
    const l: Point[] = [[x - 22, y + 16], [x - 14, y - 8], [x + 4, y - 18], [x + 22, y - 16], [x + 14, y + 4], [x - 4, y + 14]];
    return [{ k: "lavis", d: m.lavis(l, { jit: 1 }), c: "vessie", o: 0.35, f: m.filtre() }, { k: "trait", d: m.plume([...l, l[0]!], { w: 1.1 }) + m.plume([[x - 30, y + 26], [x - 8, y + 4], [x + 18, y - 13]], { w: 1.1 }) + [0, 1, 2].map((i) => m.plume([[x - 10 + i * 9, y + 6 - i * 7], [x - 12 + i * 11, y - 6 - i * 5]], { w: 0.7 })).join("") }];
  }
  if (k === 2)
    return [{ k: "lavis", d: m.lavis(ellipse(x - 18, y, 9, 9, 10), { jit: 1 }), c: "ocre", o: 0.4, f: m.filtre() }, { k: "trait", d: m.plume(ellipse(x - 18, y, 9, 9, 14), { w: 1.6 }) + m.plume(ellipse(x - 18, y, 4, 4, 9), { w: 1 }) + m.plume([[x - 9, y], [x + 26, y + 1]], { w: 2 }) + m.plume([[x + 16, y], [x + 16, y + 9]], { w: 1.6 }) + m.plume([[x + 23, y], [x + 23, y + 7]], { w: 1.6 }) }];
  const out: El[] = [];
  for (const [dx, dy, r] of [[-30, 6, -0.2], [0, 16, 0.15], [28, 2, -0.1]] as const) {
    const [X0, Y0] = [x + dx, y + dy];
    out.push({ k: "lavis", d: m.lavis(ellipse(X0, Y0, 5, 7, 8), { jit: 0.6 }), c: "encre", o: 0.24, f: "url(#lv2)" });
    out.push({ k: "trait", d: [-5, 0, 5].map((t) => m.plume([[X0 + t * 0.6, Y0 - 6], [X0 + t + r * 10, Y0 - 14]], { w: 1, jit: 0.3 })).join("") });
  }
  return out;
}

/** Déplace des éléments simples (nord, textes) sans les redessiner. */
function decaler(els: El[], dx: number, dy: number): El[] {
  const bouger = (d: string) => d.replace(/(-?[\d.]+),(-?[\d.]+)/g, (_, a: string, b: string) => `${Math.round((Number(a) + dx) * 10) / 10},${Math.round((Number(b) + dy) * 10) / 10}`);
  return els.map((e) => (e.k === "trait" ? { ...e, d: bouger(e.d) } : e.k === "texte" ? { ...e, x: e.x + dx, y: e.y + dy } : e));
}
