// Portraits déjà dessinés. Les vignettes sont peintes une seule fois, en image : les filtres de lavis coûtent trop cher
// pour être recalculés à chaque affichage d'une liste.
import type { Apparence } from "../../core/pnj";
import type { Entite } from "../../core/types";
import { apparenceDe } from "../../gen/portraits/deduire";
import { dessinerPortrait, type Portrait } from "../../gen/portraits/dessiner";
import { versSvg } from "../../gen/portraits/svg";
import { FILTRES } from "./filtres";

const MAX = 300;
class Memoire<T> {
  private readonly m = new Map<string, T>();
  lire(cle: string, faire: () => T): T {
    const vu = this.m.get(cle);
    if (vu !== undefined) { this.m.delete(cle); this.m.set(cle, vu); return vu; }
    const v = faire();
    this.m.set(cle, v);
    if (this.m.size > MAX) this.m.delete(this.m.keys().next().value!);
    return v;
  }
  voir = (cle: string) => this.m.get(cle);
  oublier = (cle: string) => this.m.delete(cle);
}

const cleDe = (a: Apparence, graine: string) => `${graine}|${JSON.stringify(a)}`;

const fiches = new Memoire<{ portrait: Portrait; figure: string; marge: string }>();
/** Portrait d'une page, avec sa marge. `entite` est déjà filtrée pour la vue. */
export function portraitDe(entite: Entite) {
  const a = apparenceDe(entite);
  if (!a) return undefined;
  const v = fiches.lire(cleDe(a, entite.graine), () => {
    const portrait = dessinerPortrait(a, entite.graine);
    return { portrait, figure: versSvg(portrait.figure), marge: versSvg(portrait.marge) };
  });
  return { apparence: a, ...v };
}

/** SVG autonome de la tête, filtres compris. */
export function svgVignette(a: Apparence, graine: string, px: number): string {
  const p = dessinerPortrait(a, graine, { vignette: true });
  const { x, y, c } = p.tete;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${px}" height="${px}" viewBox="${[x, y, c, c].map((n) => Math.round(n * 10) / 10).join(" ")}"><defs>${FILTRES}</defs>${versSvg(p.figure)}</svg>`;
}

const vignettes = new Memoire<Promise<string | undefined>>();
const pretes = new Map<string, string>();
/** Une vignette à la fois : la page reste libre entre deux. */
let file: Promise<unknown> = Promise.resolve();

export function cleVignette(entite: Entite, px: number): { cle: string; a: Apparence } | undefined {
  const a = apparenceDe(entite);
  if (!a) return undefined;
  // Un détail réservé ne se voit pas sur une tête de 46 px : joueurs et MJ partagent la même image.
  const publique: Apparence = { ...a, marques: a.marques.filter((d) => d.visible !== "mj").map(({ texte, visible }) => ({ texte, visible })), objets: a.objets.filter((d) => d.visible !== "mj").map(({ texte, visible }) => ({ texte, visible })) };
  return { cle: `${px}|${cleDe(publique, entite.graine)}`, a: publique };
}
export const vignettePrete = (cle: string) => pretes.get(cle);

export function peindreVignette(cle: string, a: Apparence, graine: string, px: number): Promise<string | undefined> {
  return vignettes.lire(cle, () => {
    const travail = file.then(respirer).then(() => peindre(svgVignette(a, graine, px), px)).catch(() => undefined);
    file = travail;
    return travail.then((url) => {
      if (url) {
        pretes.set(cle, url);
        if (pretes.size > MAX) pretes.delete(pretes.keys().next().value!);
      } else vignettes.oublier(cle);
      return url;
    });
  });
}

/** Rend la main au navigateur : une vignette par trame au plus. */
const respirer = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r)));

async function peindre(svg: string, px: number): Promise<string | undefined> {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const toile = document.createElement("canvas");
  toile.width = toile.height = px;
  const ctx = toile.getContext("2d");
  if (!ctx) return undefined;
  ctx.drawImage(img, 0, 0, px, px);
  return toile.toDataURL("image/png");
}
