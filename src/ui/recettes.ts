// Recettes de papier et de pinceau (passation v3 §2), en SVG data URI.
// Elles servent de masques CSS : la couleur vient toujours de var(--c), en lavis multiplié.

function uri(svg: string): string {
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Filtre qui déchire / fait trembler un bord (feDisplacementMap). */
function deplace(bf: string, seed: number, echelle: number): string {
  return `<filter id="d"><feTurbulence type="fractalNoise" baseFrequency="${bf}" numOctaves="3" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="${echelle}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
}

const SVG = 'xmlns="http://www.w3.org/2000/svg"';

/** Papier torchon : grosses bosses + grain fin, éclairé en rasant. */
const GRAIN = uri(
  `<svg ${SVG} width="360" height="360"><filter id="g" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="5" seed="4" stitchTiles="stitch"/><feDiffuseLighting surfaceScale="2.2" lighting-color="#f4f4ee" diffuseConstant="1.05"><feDistantLight azimuth="235" elevation="62"/></feDiffuseLighting></filter><rect width="360" height="360" filter="url(#g)"/></svg>`,
);
/** Toile indigo de la couverture. */
const TOILE = uri(
  `<svg ${SVG} width="200" height="200"><filter id="t" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.06" numOctaves="2" seed="9" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .17  0 0 0 0 .2  0 0 0 0 .27  0 0 0 -1.4 1.1"/></filter><rect width="200" height="200" fill="#2a3142"/><rect width="200" height="200" filter="url(#t)" opacity=".55"/></svg>`,
);
const TRAIT_H = uri(
  `<svg ${SVG} viewBox="0 0 200 24" preserveAspectRatio="none">${deplace(".06", 3, 6)}<path filter="url(#d)" d="M4 11 C30 6 70 8 110 6 C150 5 180 8 196 9 C198 14 195 18 188 19 C150 20 100 17 60 19 C30 20 9 18 5 16 Z"/></svg>`,
);
const TRAIT_V = uri(
  `<svg ${SVG} viewBox="0 0 24 200" preserveAspectRatio="none">${deplace(".07", 8, 6)}<path filter="url(#d)" d="M11 4 C6 30 8 70 6 110 C5 150 8 180 9 196 C14 198 18 195 19 188 C20 150 17 100 19 60 C20 30 18 9 16 5 Z"/></svg>`,
);
const TACHE = uri(`<svg ${SVG} viewBox="0 0 40 40">${deplace(".09", 5, 7)}<circle filter="url(#d)" cx="20" cy="20" r="14"/></svg>`);
const DECHIRE = uri(
  `<svg ${SVG} viewBox="0 0 60 200" preserveAspectRatio="none">${deplace(".12 .02", 2, 7)}<rect filter="url(#d)" x="4" y="3" width="56" height="194"/></svg>`,
);
const BANDE = uri(
  `<svg ${SVG} viewBox="0 0 400 60" preserveAspectRatio="none">${deplace(".03 .2", 6, 8)}<rect filter="url(#d)" x="4" y="5" width="392" height="50"/></svg>`,
);

/** Pose les recettes comme variables CSS sur :root. À appeler une fois au démarrage. */
export function appliquerRecettes(racine: HTMLElement = document.documentElement): void {
  const vars: Record<string, string> = {
    "--grain-img": GRAIN,
    "--toile": TOILE,
    "--trait-h": TRAIT_H,
    "--trait-v": TRAIT_V,
    "--tache": TACHE,
    "--dechire": DECHIRE,
    "--bande": BANDE,
  };
  for (const [k, v] of Object.entries(vars)) racine.style.setProperty(k, v);
}
