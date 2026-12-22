// Géographie d'une région : une rivière, des forêts, des reliefs tirés de la graine du monde, puis les lieux du carnet
// posés un par un dans l'ordre des pages. Un lieu ajouté ne déplace donc jamais les autres.
// Coordonnées de 0 à 1 dans les deux sens ; chaque carte les met à son échelle.
import { creerAlea, type Alea } from "../../core/alea";
import type { Entite } from "../../core/types";
import { pageReservee, type ContenuMonde } from "../../core/vue";
import { genererNomLieu } from "../noms/noms";
import { Carte, HABITES, texteDe, type GenreLieu } from "../pnj/lieux";

export type Pt = readonly [number, number];
export type SorteZone = "foret" | "lande" | "colline" | "marais" | "brulis";

export interface Zone {
  sorte: SorteZone;
  c: Pt;
  rx: number;
  ry: number;
  /** Lieu du carnet qui porte cette zone. */
  lieu?: string;
}
export interface Point {
  id: string;
  /** Graine de la page : la main du dessinateur en dépend, pas de l'identifiant, qui change d'une base à l'autre. */
  graine: string;
  p: Pt;
  genre: GenreLieu;
  /** Type du donjon, s'il est connu : il choisit le symbole. */
  donjon?: string;
  nom: string;
  reserve: boolean;
  /** La zone elle-même est le lieu (un bois, une lande) : pas de symbole. */
  zone?: number;
  visite?: number;
}
export interface Route {
  de: string;
  /** Lieu, ou « bord » pour la route qui sort de la région. */
  vers: string;
  trace: Pt[];
  sentier: boolean;
  /** Passage de la rivière. */
  gue?: Pt;
}
export interface Region {
  riviere: { trace: Pt[]; nom: string };
  zones: Zone[];
  points: Point[];
  routes: Route[];
  /** Où la guilde imprime le deuxième donjon du carnet, pour perdre les curieux. Fixé quand il est posé : la carte vendue ne bouge plus. */
  leurre?: { id: string; p: Pt };
  /** Galeries et passages cachés entre deux lieux, visibles du MJ. */
  galeries: { de: Pt; vers: Pt; texte: string }[];
}

const dist = (a: Pt, b: Pt) => Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2);

/** Coins gardés libres : cartouche en haut à droite, légende en bas à gauche, échelle en bas à droite. */
const COINS = (p: Pt) => (p[0] > 0.46 && p[1] < 0.22) || (p[0] < 0.34 && p[1] > 0.8) || (p[0] > 0.66 && p[1] > 0.9);
const DEDANS = (p: Pt) => p[0] > 0.13 && p[0] < 0.87 && p[1] > 0.09 && p[1] < 0.92 && !COINS(p);

/** Parcelle que la guilde exploite dans une forêt : sa place ne dépend que de la forêt. */
export const parcelleDe = (z: Zone): { c: Pt; rx: number; ry: number } => ({ c: [z.c[0] - z.rx * 0.4, z.c[1] - z.ry * 0.3], rx: 0.085, ry: 0.04 });

/** Point de la polyligne le plus proche, avec sa normale. */
export function surTrace(trace: Pt[], p: Pt): { p: Pt; d: number; n: Pt } {
  let r = { p: trace[0]!, d: Infinity, n: [0, 1] as Pt };
  for (let i = 1; i < trace.length; i++) {
    const [a, b] = [trace[i - 1]!, trace[i]!];
    const L = dist(a, b) || 1e-6;
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (L * L)));
    const q: Pt = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    const d = dist(p, q);
    if (d < r.d) r = { p: q, d, n: [-(b[1] - a[1]) / L, (b[0] - a[0]) / L] };
  }
  return r;
}

/** Croisement de deux polylignes. */
function croiser(u: Pt[], v: Pt[]): Pt | undefined {
  for (let i = 1; i < u.length; i++)
    for (let j = 1; j < v.length; j++) {
      const [a, b, c, d] = [u[i - 1]!, u[i]!, v[j - 1]!, v[j]!];
      const D = (b[0] - a[0]) * (d[1] - c[1]) - (b[1] - a[1]) * (d[0] - c[0]);
      if (Math.abs(D) < 1e-9) continue;
      const s = ((c[0] - a[0]) * (d[1] - c[1]) - (c[1] - a[1]) * (d[0] - c[0])) / D;
      const t = ((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / D;
      if (s >= 0 && s <= 1 && t >= 0 && t <= 1) return [a[0] + s * (b[0] - a[0]), a[1] + s * (b[1] - a[1])];
    }
  return undefined;
}

/** Lissage simple, pour que rivière et routes n'aient pas d'angle. */
export function lisser(pts: Pt[], fois = 2): Pt[] {
  let l = pts;
  for (let k = 0; k < fois; k++) {
    const r: Pt[] = [l[0]!];
    for (let i = 1; i < l.length; i++) {
      const [a, b] = [l[i - 1]!, l[i]!];
      r.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
    }
    r.push(l[l.length - 1]!);
    l = r;
  }
  return l;
}

/** Relief et eaux : seulement la graine et la description du monde. */
function terrain(graine: string, description: string): { trace: Pt[]; zones: Zone[] } {
  const alea = creerAlea(graine).derive("terrain");
  // La rivière entre à gauche et sort à droite ou en bas, avec deux ou trois méandres.
  const y0 = alea.entre(0.56, 0.74);
  const y1 = alea.entre(0.78, 0.97);
  const n = 7;
  const vague = alea.entre(0.035, 0.07);
  const phase = alea.entre(0, 6.28);
  const brut: Pt[] = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1);
    return [-0.04 + t * 1.08, y0 + (y1 - y0) * t * t + Math.sin(phase + t * 7.5) * vague + alea.entre(-0.015, 0.015)];
  });
  const trace = lisser(brut, 3);
  const d = description.toLowerCase();
  const brule = /br[ûu]l|charbon|cendre|incendi/.test(d);
  const zones: Zone[] = [];
  const poser = (sorte: SorteZone, rx: number, ry: number, ou: (a: Alea) => Pt, pres = 0.05) => {
    for (let k = 0; k < 60; k++) {
      const c = ou(alea);
      if (c[0] < 0.1 || c[0] > 0.88 || c[1] < 0.1 || c[1] > 0.92) continue;
      if (surTrace(trace, c).d < Math.min(rx, ry) + pres) continue;
      if (zones.some((z) => dist(z.c, c) < (z.rx + z.ry + rx + ry) / 2.1)) continue;
      zones.push({ sorte, c, rx, ry });
      return;
    }
  };
  // La grande forêt au-dessus de la rivière, le reste autour.
  poser("foret", alea.entre(0.19, 0.24), alea.entre(0.15, 0.19), (a) => [a.entre(0.58, 0.76), a.entre(0.36, 0.5)]);
  poser("colline", 0.15, 0.09, (a) => [a.entre(0.2, 0.5), a.entre(0.12, 0.3)]);
  if (brule) poser("brulis", 0.13, 0.08, (a) => [a.entre(0.3, 0.8), a.entre(0.1, 0.24)]);
  poser(/marais|tourb/.test(d) ? "marais" : "lande", 0.14, 0.1, (a) => [a.entre(0.12, 0.36), a.entre(0.3, 0.6)]);
  poser("foret", 0.1, 0.08, (a) => [a.entre(0.12, 0.9), a.entre(0.55, 0.92)]);
  poser("colline", 0.11, 0.07, (a) => [a.entre(0.4, 0.9), a.entre(0.6, 0.92)]);
  poser("lande", 0.1, 0.07, (a) => [a.entre(0.1, 0.9), a.entre(0.15, 0.9)]);
  return { trace, zones };
}

const dansZone = (z: Zone, p: Pt) => ((p[0] - z.c[0]) / z.rx) ** 2 + ((p[1] - z.c[1]) / z.ry) ** 2;

/** Nom de la rivière écrit dans le carnet (« sur la Sève »), sinon tiré de la graine. */
function nomRiviere(c: ContenuMonde): string {
  const m = /(?:sur|de|traverse|longe|descendre|passe) (la|le) ([A-ZÉÈÂ][a-zà-ÿ]{2,})(?=[ .,;])/;
  for (const e of [...c.entites].sort((a, b) => a.folio - b.folio)) {
    if (e.type !== "lieu" || pageReservee(e)) continue;
    const t = [...texteDe(e).matchAll(new RegExp(m, "g"))].find((x) => !c.entites.some((y) => (y.type === "lieu" || y.type === "donjon") && y.nom.includes(x[2]!)));
    if (t) return `${t[1]} ${t[2]}`;
  }
  return `la ${genererNomLieu(c.monde.graine, "marche", creerAlea(c.monde.graine).derive("riviere"))}`.replace(/^la (Gué|Val|Pont|Mont)-/, "la ");
}

export function regionDe(contenu: ContenuMonde): Region {
  const { monde } = contenu;
  const riviere = nomRiviere(contenu);
  const { trace, zones } = terrain(monde.graine, monde.description ?? "");
  const carte = new Carte(contenu);
  const points: Point[] = [];
  const routes: Route[] = [];
  const parId = new Map<string, Point>();
  const racine = (e: Entite): Entite => {
    const p = carte.parent(e.id);
    return p && p.id !== e.id ? p : e;
  };

  let leurre: Region["leurre"];
  let donjons = 0;
  // Sortie de la région : une route part du premier bourg vers le bord.
  let premier: Point | undefined;

  for (const e of carte.lieux) {
    if (racine(e) !== e) continue;
    const alea = creerAlea(e.graine).derive("place");
    // Un donjon sur la lande est un point sur la lande, pas la lande.
    const lu = carte.genre(e);
    const genre: GenreLieu = e.type === "donjon" && (lu === "foret" || lu === "lande" || HABITES.includes(lu)) ? "ruine" : lu;
    const texte = texteDe(e).toLowerCase();
    const tags = carte.etiquettes({ ...e, donnees: { ...e.donnees } });
    // Un lieu connu avant d'avoir son plan garde sa place et son signe.
    const donjon = e.donnees.donjon?.connu === "ecrit" ? undefined : e.donnees.donjon?.type;
    const base = { id: e.id, graine: e.graine, genre, nom: e.nom.split(",")[0]!, reserve: pageReservee(e), ...(donjon ? { donjon } : {}), ...(e.donnees.visite !== undefined ? { visite: e.donnees.visite } : {}) };

    // Un bois ou une lande prend une zone libre ; à défaut, on en ajoute une.
    if (genre === "foret" || genre === "lande") {
      let i = zones.findIndex((z) => z.sorte === genre && z.lieu === undefined);
      if (i < 0) {
        const c = meilleur(alea, (p) => (DEDANS(p) && surTrace(trace, p).d > 0.12 && zones.every((z) => dist(z.c, p) > (z.rx + z.ry) / 2 + 0.09) && points.every((q) => dist(q.p, p) > 0.12) ? 1 : 0));
        zones.push({ sorte: genre, c, rx: 0.09, ry: 0.065 });
        i = zones.length - 1;
      }
      zones[i]!.lieu = e.id;
      const pt: Point = { ...base, p: zones[i]!.c, zone: i };
      points.push(pt);
      parId.set(e.id, pt);
      continue;
    }

    // Voisins déjà posés : liens du carnet, sinon le bourg le plus proche servira.
    const voisins = carte.liens(e.id).filter((l) => ["voisin", "pres-de", "se-trouve-a"].includes(l.nature)).map((l) => parId.get(l.de === e.id ? l.vers : l.de)).filter((p): p is Point => !!p);
    const eau = (tags.has("eau") || texte.includes(riviere.toLowerCase())) && HABITES.includes(genre) && /rivi|quai|bac\b|\bgu[ée]|port\b|passeur|batelier|autre c[oô]t/.test(`${e.nom} ${texte}`.toLowerCase()) || genre === "moulin";
    const enFace = /autre c[oô]t[ée]|autre rive/.test(texte);
    const affinite = (p: Pt): number => {
      const r = surTrace(trace, p);
      let s = 0;
      if (eau) s -= Math.abs(r.d - 0.045) * 14;
      else if (r.d < 0.07) s -= 3;
      if (eau && voisins.length) {
        const v = surTrace(trace, voisins[0]!.p);
        const cote = Math.sign((p[1] - r.p[1]) * (voisins[0]!.p[1] - v.p[1]));
        s += enFace ? -cote * 1.5 : cote * 0.5;
      }
      const zone = (sorte: SorteZone) => zones.filter((z) => z.sorte === sorte).reduce((m, z) => Math.min(m, dansZone(z, p)), 9);
      if (genre === "mine" || donjon === "mine" || donjon === "grotte") s -= Math.min(zone("colline"), zone("foret"), 3) * 0.9;
      else if (genre === "camp") s -= Math.min(zone("foret"), zone("brulis"), 3);
      else if (donjon === "tombeau" || genre === "ruine") s -= Math.min(zone("lande"), zone("colline"), 3) * 0.6;
      else if (genre === "ferme") s -= Math.min(zone("lande"), 3) * 0.3;
      else if (HABITES.includes(genre)) s -= zones.some((z) => dansZone(z, p) < 1.5) ? 3.5 : 0;
      else if (zones.some((z) => dansZone(z, p) < 0.8)) s -= 0.6;
      const vise = eau && enFace ? 0.14 : HABITES.includes(genre) ? 0.3 : 0.2;
      for (const v of voisins.slice(0, 2)) s -= Math.abs(dist(p, v.zone === undefined ? v.p : v.p) - (v.zone === undefined ? vise : 0.16)) * 5;
      if (!points.length) s -= dist(p, [0.3, 0.6]) * 2;
      for (const z of zones) if (z.sorte === "foret") {
        const q = parcelleDe(z);
        if (Math.abs(p[0] - q.c[0]) < q.rx + 0.03 && Math.abs(p[1] - q.c[1]) < q.ry + 0.03) s -= 2.5;
      }
      return s;
    };
    // Plus le pays est rempli, plus un nouveau lieu cherche la place vide : son nom doit tenir à côté.
    const serre = Math.min(1, points.length / 14);
    const p = meilleur(alea, (q) => {
      if (!DEDANS(q)) return 0;
      const libre = points.reduce((m, o) => Math.min(m, o.zone === undefined ? dist(o.p, q) : dist(o.p, q) + 0.04), leurre ? dist(leurre.p, q) : 9);
      if (libre < 0.12 || surTrace(trace, q).d < 0.028) return 0;
      const presque = routes.reduce((m, r) => Math.min(m, surTrace(r.trace, q).d), 9);
      return Math.exp(affinite(q) * (1 - serre * 0.7) + serre * Math.min(libre, 0.24) * 30) * (presque < 0.045 ? 0.15 : 1);
    });
    const pt: Point = { ...base, p };
    // La route rejoint le lieu habité le plus proche déjà posé.
    const hab = points.filter((o) => o.zone === undefined && !o.reserve && HABITES.includes(o.genre));
    const lies = hab.filter((o) => voisins.includes(o));
    const parDistance = (l: Point[]) => [...l].sort((a, b) => dist(a.p, p) - dist(b.p, p))[0];
    // Le bourg lié par le carnet, sauf si un autre est nettement plus près : le chemin passe alors par lui.
    const [lie, proche] = [parDistance(lies), parDistance(hab)];
    const but = lie && (!proche || dist(lie.p, p) < dist(proche.p, p) * 1.35) ? lie : proche;
    if (but) routes.push(tracer(alea, but, pt, trace, !HABITES.includes(genre), points));
    points.push(pt);
    parId.set(e.id, pt);
    if (e.type === "donjon" && ++donjons === 2) {
      const l = fausseplace(pt, points, trace);
      if (l) leurre = { id: e.id, p: l };
    }
    if (!premier && HABITES.includes(genre) && !pt.reserve) {
      premier = pt;
      const bord: Pt = p[0] < 0.5 ? [-0.03, Math.max(0.1, p[1] - alea.entre(0.12, 0.3))] : [1.03, Math.max(0.3, p[1] - alea.entre(0.1, 0.25))];
      routes.push({ ...tracer(alea, pt, { ...pt, id: "bord", p: bord }, trace, false, points), vers: "bord" });
    }
  }

  // Galeries : un lien secret qui en parle, entre deux pages qu'on sait placer.
  const situer = (id: string): Pt | undefined => {
    const e = carte.pages.get(id);
    if (!e) return undefined;
    const ou = e.type === "pnj" ? carte.lieuDe(e) : e.type === "lieu" || e.type === "donjon" ? e : undefined;
    return ou && parId.get(racine(ou).id)?.p;
  };
  const galeries = carte.contenu.liens
    .filter((l) => l.mjSeul && /galerie|tunnel|souterrain|passage secret/i.test(l.libelle))
    .map((l) => ({ de: situer(l.de), vers: situer(l.vers), texte: l.libelle }))
    .filter((g): g is Region["galeries"][number] => !!g.de && !!g.vers && g.de !== g.vers);

  return { riviere: { trace, nom: riviere }, zones, points, routes, galeries, ...(leurre ? { leurre } : {}) };
}

/** De l'autre côté du bourg le plus proche, loin de ce qui est déjà posé. */
function fausseplace(vrai: Point, points: Point[], riviere: Pt[]): Pt | undefined {
  const l = [[0.17, 0.02], [-0.17, 0.03], [0.02, -0.17], [0.03, 0.17], [0.13, -0.13], [-0.13, 0.13]]
    .map(([x, y]): Pt => [vrai.p[0] + x!, vrai.p[1] + y!])
    .filter((q) => DEDANS(q))
    .map((q) => ({ q, l: Math.min(surTrace(riviere, q).d * 1.5, ...points.filter((o) => o !== vrai).map((o) => dist(o.p, q))) }))
    .sort((x, y) => y.l - x.l)[0];
  return l && l.l > 0.08 ? l.q : undefined;
}

/** Meilleur de cent essais ; le même tirage donne le même point. */
function meilleur(alea: Alea, note: (p: Pt) => number): Pt {
  let r: { p: Pt; n: number } = { p: [0.5, 0.5], n: -1 };
  for (let k = 0; k < 420; k++) {
    const p: Pt = [alea.entre(0.12, 0.88), alea.entre(0.08, 0.92)];
    const n = note(p);
    if (n > r.n && (n > 0 || r.n < 0)) r = { p, n };
  }
  return r.p;
}

function tracer(alea: Alea, a: Point, b: Point, riviere: Pt[], sentier: boolean, autres: Point[]): Route {
  const [p, q] = [a.p, b.p];
  const L = dist(p, q);
  const n: Pt = [-(q[1] - p[1]) / (L || 1), (q[0] - p[0]) / (L || 1)];
  // Trois tracés possibles ; on garde celui qui passe le plus loin des autres lieux.
  const essais = [1, -1, 0.25].map((s) => {
    const k = s * L * alea.entre(0.1, 0.2);
    const m = (t: number, j: number): Pt => [p[0] + (q[0] - p[0]) * t + n[0] * k * j, p[1] + (q[1] - p[1]) * t + n[1] * k * j];
    const t = lisser([p, m(0.3, 0.9), m(0.62, 0.7), q], 3);
    const loin = autres.filter((o) => o.id !== a.id && o.id !== b.id && o.zone === undefined).reduce((r, o) => Math.min(r, surTrace(t, o.p).d), 1);
    return { t, loin };
  });
  const trace = essais.sort((x, y) => Number(y.loin > 0.06) - Number(x.loin > 0.06) || y.loin - x.loin)[0]!.t;
  const gue = croiser(trace, riviere);
  return { de: a.id, vers: b.id, trace, sentier, ...(gue ? { gue } : {}) };
}
