// Des couches au SVG. Rien ici ne vient d'un texte du carnet : seulement des nombres, des couleurs et des noms de couches.
import type { Couche } from "./pinceau";

/** Filtres de lavis des portraits, posés une seule fois dans la page (ui/portraits/Defs.tsx) : aucun identifiant par portrait. */
export const FILTRES_LAVIS = ["pl1", "pl2", "pl3"] as const;

const attr = (o?: number) => (o === undefined || o >= 1 ? "" : ` fill-opacity="${Math.round(o * 100) / 100}"`);

export function groupe(c: Couche, i: number, filtres: boolean): string {
  const lavis = c.sorte === "lavis";
  const traces = c.traces.map((t) => `<path d="${t.d}" fill="${t.c}"${attr(t.o)}/>`).join("");
  const style = lavis ? `${filtres ? ` filter="url(#${FILTRES_LAVIS[i % 3]})"` : ""} style="mix-blend-mode:multiply"` : "";
  return `<g data-couche="${c.nom}" data-sorte="${c.sorte}"${style}>${traces}</g>`;
}

export const versSvg = (couches: readonly Couche[], filtres = true): string => couches.map((c, i) => groupe(c, i, filtres)).join("");
