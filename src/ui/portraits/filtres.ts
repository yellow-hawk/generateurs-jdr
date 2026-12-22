// Filtres de lavis des portraits : la recette de la passation (§2) avec un bord moins agité, pour des formes de quelques dizaines
// de pixels, et moins d'octaves de bruit. Posés une fois par page ; repris tels quels dans les vignettes.
const lavis = (id: string, bord: string, g1: number, echelle: number, flaques: string, g2: number, grain: string, g3: number) =>
  `<filter id="${id}" x="-8%" y="-8%" width="116%" height="116%" color-interpolation-filters="sRGB">` +
  `<feTurbulence type="fractalNoise" baseFrequency="${bord}" numOctaves="2" seed="${g1}" result="n"/>` +
  `<feDisplacementMap in="SourceGraphic" in2="n" scale="${echelle}" xChannelSelector="R" yChannelSelector="G" result="d"/>` +
  `<feGaussianBlur in="d" stdDeviation=".55" result="b"/>` +
  `<feTurbulence type="fractalNoise" baseFrequency="${flaques}" numOctaves="2" seed="${g2}" result="p"/>` +
  `<feColorMatrix in="p" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 .14" result="pa"/>` +
  `<feComposite in="b" in2="pa" operator="in" result="flaque"/>` +
  `<feTurbulence type="fractalNoise" baseFrequency="${grain}" numOctaves="2" seed="${g3}" result="g"/>` +
  `<feColorMatrix in="g" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -.62 1.2" result="ga"/>` +
  `<feComposite in="flaque" in2="ga" operator="in" result="gran"/>` +
  `<feMorphology in="b" operator="erode" radius="1.3" result="er"/>` +
  `<feComposite in="b" in2="er" operator="out" result="bord0"/>` +
  `<feGaussianBlur in="bord0" stdDeviation=".5" result="bord"/>` +
  `<feMerge><feMergeNode in="gran"/><feMergeNode in="bord"/></feMerge></filter>`;

export const FILTRES =
  lavis("pl1", ".03", 3, 7, ".013", 41, ".32", 11) + lavis("pl2", ".042", 27, 6, ".018", 8, ".4", 5) + lavis("pl3", ".022", 61, 8, ".011", 77, ".28", 19);

/** Bas de la figure qui s'efface, et papier laissé libre sous les croquis : un masque par combinaison de rangées (« pf », « pf02 »…). */
const TROUS = ['<ellipse cx="193" cy="40" rx="37" ry="46" fill="url(#pr)"/>', '<ellipse cx="193" cy="124" rx="37" ry="46" fill="url(#pr)"/>', '<ellipse cx="193" cy="212" rx="46" ry="54" fill="url(#pr)"/>'];
const COMBINAISONS = [[], [0], [1], [2], [0, 1], [0, 2], [1, 2], [0, 1, 2]];
const CADRE = 'x="-20" y="-20" width="384" height="272"';
export const idMasque = (reserves: readonly number[]): string => `pf${reserves.join("")}`;
export const MASQUES =
  `<linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".8" stop-color="#fff"/><stop offset="1" stop-color="#000"/></linearGradient>` +
  `<radialGradient id="pr"><stop offset="0" stop-color="#000"/><stop offset=".74" stop-color="#000"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>` +
  COMBINAISONS.map((c) => `<mask id="${idMasque(c)}" maskUnits="userSpaceOnUse" ${CADRE}><rect ${CADRE} fill="url(#pg)"/>${c.map((i) => TROUS[i]).join("")}</mask>`).join("");
