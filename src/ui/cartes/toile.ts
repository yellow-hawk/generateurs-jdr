// Ce dont les cartes sont faites : traits de plume, lavis, textes. Les fonctions de dessin rendent une liste d'éléments,
// et la place de chaque étiquette. Aucun accès au navigateur : tout se teste sans lui.
import { ellipse, Main, type Point } from "../svg/plume";

export type Encre = "encre" | "crayon" | "garance" | "vessie" | "indigo" | "ocre" | "sienne" | "melange" | "gris" | "papier" | "feuille";

export type El =
  | { k: "trait"; d: string; c?: Encre; o?: number }
  | { k: "ligne"; d: string; c?: Encre; e: number; tirets?: string; o?: number }
  | { k: "lavis"; d: string; c: Encre; o: number; f: string }
  | { k: "clip"; id: string; d: string; dans: El[] }
  | { k: "texte"; x: number; y: number; lignes: string[]; t: number; police: Police; c?: Encre; anc?: "start" | "middle" | "end"; gras?: boolean; barre?: boolean; esp?: number }
  | { k: "g"; dans: El[]; tourne?: [number, number, number]; salle?: string; nom?: string; courante?: boolean }
  | { k: "ombre"; x: number; y: number; w: number; h: number }
  | { k: "grain"; x: number; y: number; w: number; h: number };

export type Police = "main" | "texte" | "grav";

export interface Boite {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  /** Chemin : sur une carte pleine, un nom peut l'interrompre, comme le fait un graveur. */
  souple?: boolean;
}
export interface Etiquette extends Boite {
  texte: string;
}
export interface Dessin {
  w: number;
  h: number;
  els: El[];
  /** Place de chaque étiquette, pour le contrôle des chevauchements. */
  etiquettes: Etiquette[];
  /** Symboles et routes que les étiquettes doivent éviter. */
  obstacles: Boite[];
  /** Noms remplacés par un numéro : en liste sur la page, sur un papillon à droite en plein écran. */
  renvois?: { lignes: string[]; w: number; els: El[] };
}

/** Le dessin et son papillon, quand la carte est montrée seule. */
export const avecPapillon = (d: Dessin): Dessin => (d.renvois ? { ...d, w: d.w + d.renvois.w, els: [...d.els, ...d.renvois.els] } : d);

export const touche = (a: Boite, b: Boite, marge = 0): boolean => a.x0 < b.x1 + marge && b.x0 < a.x1 + marge && a.y0 < b.y1 + marge && b.y0 < a.y1 + marge;
export const boite = (x: number, y: number, w: number, h: number): Boite => ({ x0: x, y0: y, x1: x + w, y1: y + h });

/** Largeur d'un texte, sans navigateur : volontairement large, car la police change d'une machine à l'autre. */
export function largeur(t: string, taille: number, police: Police, gras = false, esp = 0): number {
  let w = 0;
  for (const c of t) w += /[ijl.,:;'’!|()[\]°]/.test(c) ? 0.33 : /[ftr\- ]/.test(c) ? 0.4 : /[mwMW—]/.test(c) ? 0.9 : /[A-ZÀ-Ý]/.test(c) ? 0.72 : 0.56;
  return w * taille * { main: 1.02, texte: 1, grav: 1.06 }[police] * (gras ? 1.07 : 1) + esp * t.length;
}

/** Coupe un texte en lignes d'au plus `max` caractères. */
export function couper(t: string, max: number): string[] {
  const out: string[] = [];
  for (const m of t.split(" ")) {
    const l = out[out.length - 1];
    if (l !== undefined && l.length + m.length + 1 <= max) out[out.length - 1] = `${l} ${m}`;
    else out.push(m);
  }
  return out;
}

/** Coupe un texte pour qu'il tienne dans une largeur donnée. */
export function couperLarge(t: string, w: number, taille: number, police: Police): string[] {
  const out: string[] = [];
  for (const m of t.split(" ")) {
    const l = out[out.length - 1];
    if (l !== undefined && largeur(`${l} ${m}`, taille, police) <= w) out[out.length - 1] = `${l} ${m}`;
    else out.push(m);
  }
  return out;
}

export interface DemandeEtiquette {
  lignes: string[];
  /** Mention sous le nom, dans le même bloc : elle ne peut pas passer pour celle du voisin. */
  sous?: string[];
  t: number;
  police: Police;
  c?: Encre;
  gras?: boolean;
  /** Première ligne raturée. */
  barre?: boolean;
  esp?: number;
  /** Point désigné, et rayon du symbole. */
  p: Point;
  r: number;
  /** Trait vers le point si l'étiquette en est loin (absent : jamais). */
  trait?: Encre;
  /** Zone où elle doit rester ; à défaut, tout le cadre. */
  dans?: Boite;
  /** Centrée sur le point si la place est libre (nom d'une forêt, d'une salle). */
  centre?: boolean;
  /** Distance au-delà de laquelle mieux vaut renoncer. */
  max?: number;
  marge?: number;
}

const tSous = (d: DemandeEtiquette, k: number) => Math.min(d.t, 14 * k);

/** Place les étiquettes une à une, sans jamais recouvrir une autre étiquette, un symbole ni une route. */
export class Etiqueteur {
  readonly posees: Etiquette[] = [];
  readonly els: El[] = [];
  private readonly grille = new Map<number, Boite[]>();
  /** `k` : grossit les étiquettes quand la carte s'affiche petite. */
  constructor(readonly cadre: Boite, readonly obstacles: Boite[], private readonly main: Main, private readonly k = 1) {
    for (const o of obstacles) this.ranger(o);
  }

  private cles(b: Boite, marge = 0): number[] {
    const out: number[] = [];
    for (let i = Math.floor((b.x0 - marge) / 40); i <= Math.floor((b.x1 + marge) / 40); i++) for (let j = Math.floor((b.y0 - marge) / 40); j <= Math.floor((b.y1 + marge) / 40); j++) out.push(i * 1000 + j);
    return out;
  }
  private ranger(b: Boite): void {
    for (const c of this.cles(b)) {
      const l = this.grille.get(c);
      if (l) l.push(b);
      else this.grille.set(c, [b]);
    }
  }
  /** Les noms peuvent interrompre un chemin (jamais un signe, l'eau ou un autre nom). */
  passe = false;
  /** Ajoute un obstacle après coup (décor déjà posé). */
  eviter(b: Boite): void {
    this.obstacles.push(b);
    this.ranger(b);
  }
  /** Garde une place libre d'écritures, sans en faire un obstacle à contrôler. */
  reserver(b: Boite): void {
    this.ranger(b);
  }
  libre(b: Boite, marge = 2): boolean {
    const m = Math.max(marge, 3);
    for (const c of this.cles(b, m)) for (const o of this.grille.get(c) ?? []) if (!(this.passe && o.souple) && touche(b, o, marge)) return false;
    return true;
  }

  /** Essaie plusieurs coupes du même texte, et garde celle qui tombe le plus près. */
  auPlusPres(d: Omit<DemandeEtiquette, "lignes">, coupes: string[][]): Etiquette | undefined {
    const notes = coupes.map((lignes) => {
      const b = this.chercher({ ...d, t: d.t * this.k, lignes });
      return { lignes, n: b ? Math.hypot(Math.max(b.x0 - d.p[0], 0, d.p[0] - b.x1), Math.max(b.y0 - d.p[1], 0, d.p[1] - b.y1)) : Infinity };
    });
    const m = notes.reduce((x, y) => (y.n < x.n - 4 ? y : x));
    return m.n === Infinity ? undefined : this.placer({ ...d, lignes: m.lignes });
  }

  /** undefined : aucune place libre, l'étiquette est abandonnée. */
  placer(demande: DemandeEtiquette): Etiquette | undefined {
    const d = { ...demande, t: demande.t * this.k };
    const b = this.chercher(d);
    if (!b) return undefined;
    this.ecrire(d, b);
    if (b.trait) this.els.push({ k: "trait", d: b.trait, c: d.trait });
    return this.posees[this.posees.length - 1];
  }

  /** Numéro de renvoi contre un signe. Sans place libre, il peut couvrir un chemin, jamais un autre texte ni un autre signe. */
  numero(n: number, p: Point, r: number, police: Police): void {
    const d = { lignes: [String(n)], t: 15, police, gras: true, p, r };
    if (this.placer({ ...d, max: 14 })) return;
    const t = d.t * this.k;
    const [w, h] = [largeur(String(n), t, police, true), t * 1.18];
    const signes = this.sacres.filter((b) => !touche(b, boite(p[0] - 1, p[1] - 1, 2, 2)));
    for (let q = r + 6; q < 90; q += 3)
      for (let k = 0; k < 16; k++) {
        const b = boite(p[0] + Math.cos((k * Math.PI) / 8) * (q + w / 2 - 4) - w / 2, p[1] + Math.sin((k * Math.PI) / 8) * (q + h / 2 - 4) - h / 2, w, h);
        if (b.x0 < this.cadre.x0 || b.y0 < this.cadre.y0 || b.x1 > this.cadre.x1 || b.y1 > this.cadre.y1 || this.posees.some((e) => touche(b, e, 1)) || signes.some((e) => touche(b, e))) continue;
        return this.ecrire({ ...d, t }, b);
      }
    this.ecrire({ ...d, t }, boite(p[0] - w / 2, p[1] - h / 2, w, h));
  }

  private chercher(d: DemandeEtiquette): (Boite & { trait?: string }) | undefined {
    const w = Math.max(...d.lignes.map((l) => largeur(l, d.t, d.police, d.gras, d.esp)), ...(d.sous ?? []).map((l) => largeur(l, tSous(d, this.k), d.police)));
    const h = d.t * 1.18 * d.lignes.length + tSous(d, this.k) * 1.18 * (d.sous?.length ?? 0);
    const cadre = d.dans ?? this.cadre;
    const [px, py] = d.p;
    const r = d.r + 3;
    const essais: [number, number][] = [];
    if (d.centre) essais.push([px - w / 2, py - h / 2], [px - w / 2, py - h * 1.3], [px - w / 2, py + h * 0.3]);
    // À droite, à gauche, au-dessus, au-dessous, puis en diagonale, de plus en plus loin.
    for (const e of [0, 5, 11, 18, 27, 38, 52, 70, 92, 120, 150, 190]) {
      const q = r + e;
      essais.push([px + q, py - h / 2], [px - q - w, py - h / 2], [px - w / 2, py - q - h], [px - w / 2, py + q], [px + q * 0.7, py - q * 0.7 - h], [px + q * 0.7, py + q * 0.7], [px - q * 0.7 - w, py - q * 0.7 - h], [px - q * 0.7 - w, py + q * 0.7]);
      if (e > 20) for (let k = 1; k < 16; k++) essais.push([px + Math.cos((k * Math.PI) / 8) * q * 1.2 - w / 2, py + Math.sin((k * Math.PI) / 8) * q * 1.2 - h / 2]);
    }
    for (const [x, y] of essais) {
      const b = boite(x, y, w, h);
      if (b.x0 < cadre.x0 || b.y0 < cadre.y0 || b.x1 > cadre.x1 || b.y1 > cadre.y1) continue;
      const loin = Math.hypot(Math.max(b.x0 - px, 0, px - b.x1), Math.max(b.y0 - py, 0, py - b.y1));
      if (d.max !== undefined && loin > d.max) break;
      if (!this.libre(b, d.marge ?? 2)) continue;
      // Un trait dès que l'étiquette s'éloigne, ou qu'elle est plus près d'un autre signe que du sien.
      const voisin = this.sacres.some((q) => !touche(q, boite(px - 1, py - 1, 2, 2)) && Math.hypot(Math.max(b.x0 - (q.x0 + q.x1) / 2, 0, (q.x0 + q.x1) / 2 - b.x1), Math.max(b.y0 - (q.y0 + q.y1) / 2, 0, (q.y0 + q.y1) / 2 - b.y1)) < loin + 4);
      const trait = d.trait && loin > d.r + (voisin ? 4 : 12) ? this.trait(b, [px, py], d.r) : undefined;
      if (trait === null) continue;
      return trait ? { ...b, trait } : b;
    }
    return undefined;
  }

  /** Symboles qu'un trait de renvoi ne doit pas barrer. */
  sacres: Boite[] = [];
  /** Trait de l'étiquette au point. null : il traverserait une autre étiquette ou un symbole. */
  private trait(b: Boite, p: Point, r: number): string | null {
    const x = Math.max(b.x0, Math.min(b.x1, p[0]));
    const y = Math.max(b.y0, Math.min(b.y1, p[1]));
    const L = Math.hypot(p[0] - x, p[1] - y) || 1;
    const a: Point = [x + ((p[0] - x) / L) * 3, y + ((p[1] - y) / L) * 3];
    const z: Point = [p[0] - ((p[0] - x) / L) * (r + 1), p[1] - ((p[1] - y) / L) * (r + 1)];
    for (let k = 0; k <= 20; k++) {
      const q = boite(a[0] + ((z[0] - a[0]) * k) / 20 - 1, a[1] + ((z[1] - a[1]) * k) / 20 - 1, 2, 2);
      if (this.posees.some((e) => touche(q, e)) || this.sacres.some((e) => touche(q, e) && !touche(boite(p[0] - 1, p[1] - 1, 2, 2), e))) return null;
    }
    return this.main.plume([a, z], { w: 1.1, jit: 0.6 });
  }

  private ecrire(d: DemandeEtiquette, b: Boite): void {
    this.poser(b, [...d.lignes, ...(d.sous ?? [])].join(" "));
    if (d.sous) this.els.push({ k: "texte", x: (b.x0 + b.x1) / 2, y: b.y0 + d.t * 1.18 * d.lignes.length + tSous(d, this.k) * 0.92, lignes: d.sous, t: tSous(d, this.k), police: d.police, anc: "middle" });
    this.els.push({ k: "texte", x: (b.x0 + b.x1) / 2, y: b.y0 + d.t * 0.92, lignes: d.lignes, t: d.t, police: d.police, anc: "middle", ...(d.c ? { c: d.c } : {}), ...(d.gras ? { gras: true } : {}), ...(d.barre ? { barre: true } : {}), ...(d.esp ? { esp: d.esp } : {}) });
  }

  /** Réserve la place d'un texte posé à la main (note de marge, cartouche). */
  poser(b: Boite, texte: string): void {
    this.posees.push({ ...b, texte });
    this.ranger(b);
  }
}

export interface ANommer {
  id: string;
  nom: string;
  /** Nom écrit dans la légende, s'il n'est pas le même (capitales sur la carte). */
  long?: string;
  p: Point;
  r: number;
  /** Corps du texte quand la place ne manque pas. */
  t: number;
  gras?: boolean;
  sous?: string[];
}
/**
 * Nomme tous les lieux d'une carte. On essaie plusieurs ordres, puis des lettres plus petites (jamais sous `mini`).
 * Ce qui ne tient vraiment pas reçoit un numéro près de son signe, et son nom va dans la légende rendue ici : aucun lieu ne reste muet.
 */
export function nommerTous(neuf: () => Etiqueteur, vrai: Etiqueteur, lieux: ANommer[], o: { police: Police; mini: number; trait: Encre; max: number; dense: boolean }): { n: number; nom: string; sous?: string[] }[] {
  const poser = (e: Etiqueteur, l: ANommer[], petit: boolean, passe: boolean): { cout: number; muets: ANommer[] } => {
    let cout = 0;
    const muets: ANommer[] = [];
    for (const x of l) {
      const d = { t: petit ? o.mini : x.t, police: o.police, ...(x.gras ? { gras: true } : {}), p: x.p, r: x.r, trait: o.trait, max: o.max, ...(x.sous ? { sous: x.sous } : {}) };
      const coupes = [22, 15, 10].map((n) => couper(x.nom, n));
      let b = e.auPlusPres(d, coupes);
      if (!b && passe) {
        e.passe = true;
        b = e.auPlusPres(d, coupes);
        e.passe = false;
      }
      if (b) cout += Math.hypot(Math.max(b.x0 - x.p[0], 0, x.p[0] - b.x1), Math.max(b.y0 - x.p[1], 0, x.p[1] - b.y1));
      else cout += 1000, muets.push(x);
    }
    return { cout, muets };
  };
  const cles = [() => 0, (x: ANommer) => x.p[1], (x: ANommer) => -x.p[1], (x: ANommer) => x.p[0], (x: ANommer) => -x.p[0], (x: ANommer) => -x.nom.length - (x.sous ? 40 : 0)];
  let choix: { l: ANommer[]; petit: boolean; passe: boolean; cout: number } | undefined;
  const essayer = (l: ANommer[], petit: boolean, passe: boolean): ANommer[] => {
    const { cout, muets } = poser(neuf(), l, petit, passe);
    if (!choix || cout < choix.cout - 1) choix = { l, petit, passe, cout };
    return muets;
  };
  for (const [petit, passe] of o.dense ? [[true, false], [true, true]] as const : [[false, false], [true, false], [true, true]] as const) {
    for (const c of cles) essayer([...lieux].sort((a, b) => c(a) - c(b)), petit, passe);
    // Les noms restés dehors passent devant, quelques fois de suite : ils ont le moins de places possibles.
    for (let k = 0, l = choix!.l; k < 5 && choix!.cout >= 1000; k++) {
      const muets = essayer(l, petit, passe);
      l = [...muets, ...l.filter((x) => !muets.includes(x))];
    }
    if (choix!.cout < 1000) break;
  }
  const { muets } = poser(vrai, choix!.l, choix!.petit, choix!.passe);
  return muets.sort((a, b) => a.p[1] - b.p[1]).map((x, i) => {
    const n = i + 1;
    vrai.numero(n, x.p, x.r, o.police);
    return { n, nom: x.long ?? x.nom, ...(x.sous ? { sous: x.sous } : {}) };
  });
}

/** Boîtes d'un tracé, pour que les étiquettes l'évitent. */
export function boitesTrace(pts: readonly Point[], demi: number): Boite[] {
  const out: Boite[] = [];
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1]!, pts[i]!];
    const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6));
    for (let k = 0; k < n; k++) {
      const [x0, y0, x1, y1] = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n, a[0] + ((b[0] - a[0]) * (k + 1)) / n, a[1] + ((b[1] - a[1]) * (k + 1)) / n];
      out.push({ x0: Math.min(x0, x1) - demi, y0: Math.min(y0, y1) - demi, x1: Math.max(x0, x1) + demi, y1: Math.max(y0, y1) + demi });
    }
  }
  return out;
}

export const chemin = (pts: readonly Point[], ferme = false): string => `M${pts.map(([x, y]) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`).join(" L")}${ferme ? "Z" : ""}`;

/** Ruban le long d'un tracé (rivière), de largeur variable. */
export function ruban(m: Main, pts: readonly Point[], w: number, varie: number): Point[] {
  const haut: Point[] = [];
  const bas: Point[] = [];
  pts.forEach(([x, y], i) => {
    const [a, b] = [pts[Math.max(i - 1, 0)]!, pts[Math.min(i + 1, pts.length - 1)]!];
    const n = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const k = w + m.decalage(varie);
    haut.push([x - ((b[1] - a[1]) / n) * k, y + ((b[0] - a[0]) / n) * k]);
    bas.push([x + ((b[1] - a[1]) / n) * k, y - ((b[0] - a[0]) / n) * k]);
  });
  return [...haut, ...bas.reverse()];
}

/** Tirets de plume le long d'un tracé : le trait suit la courbe. */
export function tirets(m: Main, pts: readonly Point[], o: { w?: number; trait?: number; blanc?: number } = {}): string {
  const { w = 1.3, trait = 9, blanc = 6 } = o;
  let [acc, on] = [0, true];
  let cur: Point[] = [pts[0]!];
  let out = "";
  for (let i = 1; i < pts.length; i++) {
    let a = pts[i - 1]!;
    const b = pts[i]!;
    let L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    while (L > 0) {
      const reste = (on ? trait : blanc) - acc;
      if (L < reste) {
        acc += L;
        cur.push(b);
        break;
      }
      const c: Point = [a[0] + ((b[0] - a[0]) * reste) / L, a[1] + ((b[1] - a[1]) * reste) / L];
      cur.push(c);
      if (on) out += m.plume([cur[0]!, cur[Math.floor(cur.length / 2)]!, c], { w, jit: 0.3 });
      [on, acc, cur, a, L] = [!on, 0, [c], c, L - reste];
    }
  }
  return out;
}

/** Contour irrégulier d'une zone, toujours le même pour une même main. */
export function tache(m: Main, c: Point, rx: number, ry: number, n = 14, force = 0.16): Point[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (2 * Math.PI * i) / n;
    const k = 1 + m.decalage(force);
    return [c[0] + Math.cos(a) * rx * k, c[1] + Math.sin(a) * ry * k] as Point;
  });
}

export function dansPolygone(p: Point, poly: readonly Point[]): boolean {
  let r = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [a, b] = [poly[i]!, poly[j]!];
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0]) r = !r;
  }
  return r;
}

export { ellipse, Main, type Point };
