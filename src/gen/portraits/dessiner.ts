// Le portrait complet : couches posées dans l'ordre du peintre, croquis de marge, flèches et notes.
// Pur : même apparence et même graine = même dessin. Ce qui est réservé au MJ n'arrive ici que si l'apparence le contient
// (core/vue.ts l'a déjà retiré en version joueurs) ; il se dessine à la garance.
import { creerAlea } from "../../core/alea";
import type { Apparence } from "../../core/pnj";
import { barbe, chapeau, type Chapeau, cheveuxDerriere, cheveuxDevant, cheveuxSurEpaule, lireCoupe, tresseLointaine, type OptionsCheveux } from "./cheveux";
import type { Contexte } from "./corps";
import { BOITE, Croquis, HORS_CADRE } from "./croquis";
import { type DetailDessine, detailsDe, raccourcir } from "./details";
import { type Barbe, Corps, morphologie } from "./morphologie";
import { type Couche, GARANCE, INDIGO, LAQUE, OCRE, Pinceau, type Point, SIENNE, VESSIE } from "./pinceau";
import { lireTenue, profondeur, vetements } from "./tenue";
import { cou, type Effets, EXPRESSIONS, oreille, tete, traits } from "./visage";

/** Feuille : figure à gauche, marge à droite. 1 unité = 1 px à l'écran, pour que les notes gardent leur taille. */
export const FEUILLE = { l: 344, h: 252, marge: 222 } as const;
export const RANGEES = [4, 88, 172] as const;

export interface Note {
  /** Rangée de la marge (0, 1, 2). */
  rangee: number;
  texte: string;
  /** Absente en version joueurs. */
  cause?: string;
  mj: boolean;
  /** Texte entier du carnet, au survol. */
  complet: string;
}
export interface Portrait {
  figure: Couche[];
  /** Croquis et flèches de la marge. */
  marge: Couche[];
  notes: Note[];
  /** Carré autour de la tête, pour les vignettes. */
  tete: { x: number; y: number; c: number };
  /** Rangées occupées par un croquis : la figure s'efface dessous. */
  reserves: number[];
  /** Détails sans dessin connu (texte écrit à la main que le catalogue ne reconnaît pas). */
  nonDessines: string[];
}

export interface OptionsPortrait {
  /** Vignette : la tête et ce qu'elle porte, sans marge ni détail réservé. */
  vignette?: boolean;
}

/** Précisions que seul un PNJ écrit à la main peut demander. */
const BARBE_IMPOSEE: [RegExp, Barbe | "aucune"][] = [[/imberbe|rasé de près/, "aucune"], [/chaume|mal rasé/, "chaume"], [/moustache/, "moustache"], [/bouc\b/, "bouc"], [/barbe courte/, "courte"], [/barbe/, "pleine"]];

/** Détails de l'épaule et du col, en plus de ceux qui pendent au cou : une mèche les cacherait. */
const BUSTE = new Set(["torchon", "suie-col", "doublure-raide", "epaule-basse", "griffes-cou", "sursaut", "crible", "ballot"]);
const EPAULE = new Set(["suie-col", "doublure-raide", "fibule-envers", "lampe-col"]);

/** Couches de la tête : elles seules décident de la place laissée aux croquis de marge. */
const TETE = new Set(["peau", "oreille", "cheveux", "couvre-chef", "barbe"]);
/** Bord droit que la tête ne dépasse pas : au-delà commencent les croquis. */
const BORD_TETE = FEUILLE.marge - 10 - BOITE.l - 5;

/** Point le plus à droite de la tête, lu dans ses tracés. */
function bordTete(couches: readonly Couche[]): number {
  let x = 0;
  for (const c of couches) if (TETE.has(c.nom)) for (const t of c.traces) for (const m of t.d.matchAll(/(-?[\d.]+),/g)) x = Math.max(x, Number(m[1]));
  return x;
}

export function dessinerPortrait(a: Apparence, graine: string, o: OptionsPortrait = {}): Portrait {
  const p = tracer(a, graine, o, 1);
  if (o.vignette) return p;
  // Tête large (nains, chapeaux, grandes oreilles) : tout le buste rétrécit, avec ou sans croquis, donc pareil pour joueurs et MJ.
  const x = bordTete(p.figure);
  return x > BORD_TETE ? tracer(a, graine, o, Math.max(0.75, BORD_TETE / x)) : p;
}

function tracer(a: Apparence, graine: string, { vignette = false }: OptionsPortrait, k: number): Portrait {
  const base = `${graine}/portrait${a.visage ? `~${a.visage}` : ""}`;
  const alea = creerAlea(base);
  // Le sens du buste et le foulard ne changent pas avec « Autre visage ».
  const fixe = creerAlea(`${graine}/portrait`);
  const details = detailsDe(a).filter((d) => !vignette || d.detail.visible !== "mj");
  const surCorps = details.filter((d) => d.fiche?.corps);
  // Le visage ne dépend que de ce que tout le monde voit : il ne change pas entre la version joueurs et la version MJ.
  const publics = surCorps.filter((d) => d.detail.visible !== "mj");
  const tenue = lireTenue(a.tenue);
  const effets: Effets = Object.assign({}, ...surCorps.map((d) => d.fiche!.corps!.effets), tenue.farine ? { farine: true } : {});
  if (details.some((d) => d.fiche?.id === "porte")) effets.regard = [1, 0.05];
  const mots = `${a.carrure} ${a.cheveux.coupe} ${a.cheveux.couleur}`;
  const demandee = BARBE_IMPOSEE.find(([r]) => r.test(mots))?.[1];
  const m = morphologie(a, alea, { epauleBasse: surCorps.some((d) => d.fiche!.corps!.epauleBasse), ...(demandee ? { barbe: demandee } : {}), ...(/peau grise/.test(a.carrure) ? { peau: "svirfneblin" as const } : {}) });
  // Un objet au cou doit se voir : la barbe longue raccourcit.
  if (m.barbe && ["naine", "fourche", "tresses", "pleine"].includes(m.barbe) && publics.some((d) => d.fiche!.corps!.poitrine)) m.barbe = "courte";
  // Une marque au cou aussi : il ne garde que la moustache.
  if (m.barbe && m.barbe !== "favoris" && publics.some((d) => d.fiche!.id === "griffes-cou")) m.barbe = "moustache";
  // L'oreille droite n'est visible que si le visage regarde vers la droite de la feuille.
  // Sinon il ne se tourne que si aucune flèche ne doit traverser la tête.
  const vuDroite = publics.some((d) => d.fiche!.corps!.cote === "droite") || (fixe.derive("sens").suivant() < 0.35 && !publics.length);
  const c = new Corps(m);
  // Tourné, l'épaule proche passe à gauche : on recule la figure pour qu'elle tienne dans la feuille.
  const axe = m.cx * 2 + Math.max(0, 6 - (m.cx * 2 - c.b(1.03, 0)[0]));
  const p = new Pinceau(base);

  const derriere = (d: DetailDessine) => !!d.fiche!.corps!.derriere;
  const coupe = lireCoupe(a.cheveux.coupe);
  const ch: Chapeau | undefined = surCorps.map((d) => d.fiche!.corps!.chapeau).find(Boolean) ?? (details.some((d) => d.fiche?.id === "chapeau-paille") ? "paille" : tenue.chapeau);
  const oc: OptionsCheveux = { coupe, tissu: fixe.derive("tissu").choisir([INDIGO, LAQUE, OCRE, VESSIE, SIENNE]), ...(tenue.farine ? { farine: true } : {}), degage: surCorps.some((d) => (d.fiche!.corps!.poitrine || BUSTE.has(d.fiche!.id))) };
  // Sous un chapeau, un foulard reste un foulard ; sous un foulard de métier, la coiffure ne se voit plus.
  const coiffe: OptionsCheveux = ch === "foulard" ? { ...oc, coupe: "foulard", tissu: OCRE } : oc;
  const couvert = coiffe.coupe === "foulard" || (!!ch && ch !== "foulard");

  let rang = 0;
  const contextes = new Map<DetailDessine, Contexte>();
  for (const d of surCorps) contextes.set(d, { p, c, couvert, poitrine: Math.min(Math.max(34, profondeur(tenue) + 6), 184 - m.cou.y), epaulePrise: surCorps.some((x) => EPAULE.has(x.fiche!.id)), rang: d.fiche!.corps!.poitrine ? rang++ : 0 });
  const poser = (d: DetailDessine) => {
    p.couche(`detail:${d.fiche!.id}`);
    if (d.detail.visible === "mj") p.encre = GARANCE;
    d.fiche!.corps!.dessin(contextes.get(d)!);
    p.encre = "#3a2c22";
  };
  const poserListe = (f: (d: DetailDessine) => boolean) => surCorps.filter(f).forEach(poser);
  /** Marques du visage : avant les cheveux, pour qu'une mèche passe devant. */
  const VISAGE = ["joues-grelees", "bleu-pommette", "cernes", "cicatrice-joue", "nez-casse"];

  let tempsMarge: Couche[] = [];
  const reserves: number[] = [];
  const notes: Note[] = [];
  const haut = FEUILLE.h * (1 - k);
  const dansSens = (f: () => void) => p.dans({ x: 0, y: haut, k, ...(vuDroite ? { miroir: axe } : {}) }, f);
  /** De la figure à la feuille. */
  const place = ([x, y]: Point, miroir = vuDroite): Point => [(miroir ? axe - x : x) * k, haut + y * k];

  p.dans({ x: 0, y: haut, k }, () => poserListe((d) => d.fiche!.id === "dos-mur"));
  dansSens(() => {
    cheveuxDerriere(p, c, coiffe);
  });
  // Porté sur le dos : par-dessus les cheveux, sous la tête et les épaules.
  p.dans({ x: 0, y: haut, k }, () => poserListe((d) => derriere(d) && d.fiche!.id !== "dos-mur"));
  dansSens(() => {
    cou(p, c, profondeur(tenue) + 6);
    vetements(p, c, tenue);
    if (tenue.chapeau !== "foulard") tresseLointaine(p, c, coiffe);
    poserListe((d) => d.fiche!.id === "griffes-cou" || d.fiche!.id === "suie-col" || d.fiche!.id === "doublure-raide" || d.fiche!.id === "epaule-basse" || d.fiche!.id === "sursaut");
    poserListe((d) => !!d.fiche!.corps!.poitrine);
    tete(p, c);
    poserListe((d) => VISAGE.includes(d.fiche!.id));
    barbe(p, c, tenue.farine);
    traits(p, c, EXPRESSIONS[a.mine ?? "calme"], effets);
    cheveuxDevant(p, c, coiffe);
    if (tenue.chapeau !== "foulard") cheveuxSurEpaule(p, c, coiffe);
    if (ch && ch !== "foulard") chapeau(p, c, ch, INDIGO);
    oreille(p, c, effets);
    const faits = new Set(["griffes-cou", "suie-col", "doublure-raide", "epaule-basse", "sursaut", ...VISAGE]);
    poserListe((d) => !derriere(d) && !d.fiche!.corps!.poitrine && !faits.has(d.fiche!.id));
  });
  if (tenue.hors && !vignette) {
    p.couche(`tenue:${tenue.hors}`);
    p.dans({ x: 0, y: 2, k: 0.74 }, () => HORS_CADRE[tenue.hors!](new Croquis(p, m)));
  }
  const figure = p.couches.slice();

  // ----- marge : une rangée par détail
  if (!vignette) {
    const q = new Pinceau(`${base}/marge`);
    const ancre = (d: DetailDessine): Point | undefined => {
      const x = contextes.get(d);
      if (!x) return undefined;
      const [u, v] = d.fiche!.corps!.ancre(x);
      return place([u, v], vuDroite && !derriere(d));
    };
    const retenus = details.slice(0, 3);
    // Les ancres du haut prennent les rangées du haut, les croquis ce qui reste.
    const [ccx, ctop] = place([m.cx, m.top]);
    const loin = (b: Point) => b[0] < ccx - 14 && b[1] < ctop + 95 * k;
    // Deux flèches qui passent au-dessus du crâne : la plus lointaine part de plus haut et fait la plus grande boucle.
    const places = placer(retenus.map((d) => { const b = ancre(d); return b && (loin(b) ? b[0] * 0.2 - 10 : b[1]); }));
    const boucles = retenus.map(ancre).filter((b): b is Point => !!b && loin(b)).sort((x, y) => x[0] - y[0]);
    retenus.forEach((d, i) => {
      const r = places[i]!;
      const y0 = RANGEES[r]!;
      const mj = d.detail.visible === "mj";
      const note: Note = { rangee: r, texte: d.fiche?.note ?? raccourcir(d.detail.texte), mj, complet: `${d.detail.texte}${d.detail.cause ? ` (${d.detail.cause})` : ""}` };
      if (d.detail.cause) note.cause = d.fiche?.cause ?? d.detail.cause;
      notes.push(note);
      const encre = mj ? GARANCE : "#3a2c22";
      q.encre = encre;
      const depart: Point = [FEUILLE.marge - 3, y0 + 10];
      const but = ancre(d);
      if (d.fiche?.croquis) {
        reserves.push(r);
        q.couche(`detail:${d.fiche.id}`);
        q.dans({ x: FEUILLE.marge - 10 - BOITE.l, y: y0 + 2 }, () => d.fiche!.croquis!(new Croquis(q, m)));
      } else if (but) {
        q.couche(`fleche:${d.fiche!.id}`);
        fleche(q, depart, but, ccx, ctop, loin(but) ? boucles.findIndex((b) => b[0] === but[0]) : -1);
      }
    });
    tempsMarge = q.couches;
  }

  const [tx, ty] = place([m.cx + m.w * 0.12, m.top + m.h * 0.47]);
  const large = k * Math.max(m.h * 1.28, m.w * 2.9) * (ch ? 1.1 : 1);
  return {
    figure,
    marge: tempsMarge,
    notes: notes.sort((x, y) => x.rangee - y.rangee),
    tete: { x: tx - large / 2, y: ty - large / 2 - (ch ? 4 : 0), c: large },
    reserves: reserves.sort(),
    nonDessines: details.filter((d) => !d.fiche).map((d) => d.detail.texte),
  };
}

/** Rangées : chaque ancre au plus près de sa hauteur, sans que deux flèches se croisent. */
function placer(hauteurs: (number | undefined)[]): number[] {
  const n = hauteurs.length;
  const essais = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]];
  const cout = (e: number[]) => {
    let s = 0;
    for (let i = 0; i < n; i++) {
      const h = hauteurs[i];
      s += h === undefined ? e[i]! * 0.6 + (e[i] === 2 ? 0.8 : 0) : Math.abs(h - (RANGEES[e[i]!]! + 14)) / 25;
      for (let j = 0; j < i; j++) {
        const g = hauteurs[j];
        if (h !== undefined && g !== undefined && (h - g) * (e[i]! - e[j]!) < 0) s += 10;
      }
    }
    return s;
  };
  return essais.reduce((m, e) => (cout(e) < cout(m) - 1e-9 ? e : m)).slice(0, n);
}

function fleche(p: Pinceau, a: Point, b: Point, cx: number, top: number, boucle: number): void {
  // Un point caché derrière la tête s'atteint en passant au-dessus du crâne.
  const h = Math.max(3 + boucle * 5, top - 19 + boucle * 8);
  const pts: Point[] = boucle >= 0
    ? [a, [cx + 52 - boucle * 6, h + 3], [cx - 8 + boucle * 6, h], [b[0] - 9 + boucle * 6, Math.max(h + 4, b[1] - 30)], [b[0] - 5 + boucle * 3, b[1] - 4]]
    : (() => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const f = Math.max(0, d - 5) / d; const fin: Point = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; return [a, [a[0] + (fin[0] - a[0]) * 0.5, a[1] + (fin[1] - a[1]) * 0.5 - Math.min(7, d * 0.05)] as const, fin]; })();
  p.plume(pts, { w: 0.95, taper: 0.5, jit: 0.4 });
  const [x1, y1] = pts.at(-1)!;
  const [x0, y0] = pts.at(-2)!;
  const an = Math.atan2(y1 - y0, x1 - x0);
  for (const e of [2.65, -2.65]) p.plume([[x1 + Math.cos(an + e) * 6, y1 + Math.sin(an + e) * 6], [x1, y1]], { w: 1, jit: 0.15, taper: 0.5 });
}
