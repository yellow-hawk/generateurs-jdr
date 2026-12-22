// Définitions SVG partagées : filtres de lavis lv1, lv2, lv3 (passation §2), ombre, grain.
// Posées une seule fois dans la page ; les dessins y renvoient par url(#lv1)…

interface ReglageLavis {
  id: string;
  bord: [string, number, number]; // baseFrequency, seed, scale
  flou: number;
  flaques: [string, number];
  grain: [string, number];
  erosion: number;
}

const LAVIS: ReglageLavis[] = [
  { id: "lv1", bord: [".028", 3, 13], flou: 0.8, flaques: [".011", 41], grain: [".3", 11], erosion: 2.4 },
  { id: "lv2", bord: [".04", 27, 10], flou: 0.7, flaques: [".016", 8], grain: [".38", 5], erosion: 2 },
  { id: "lv3", bord: [".018", 61, 16], flou: 1, flaques: [".009", 77], grain: [".26", 19], erosion: 2.8 },
];

function FiltreLavis({ r }: { r: ReglageLavis }) {
  return (
    <filter id={r.id} x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
      {/* 1. bord irrégulier */}
      <feTurbulence type="fractalNoise" baseFrequency={r.bord[0]} numOctaves={3} seed={r.bord[1]} result="n" />
      <feDisplacementMap in="SourceGraphic" in2="n" scale={r.bord[2]} xChannelSelector="R" yChannelSelector="G" result="d" />
      {/* 2. léger flou */}
      <feGaussianBlur in="d" stdDeviation={r.flou} result="b" />
      {/* 3. flaques de pigment : bruit lent qui module l'alpha */}
      <feTurbulence type="fractalNoise" baseFrequency={r.flaques[0]} numOctaves={2} seed={r.flaques[1]} result="p" />
      <feColorMatrix in="p" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.5 0 0 0 -0.05" result="pa" />
      <feComposite in="b" in2="pa" operator="in" result="flaque" />
      {/* 4. granulation */}
      <feTurbulence type="fractalNoise" baseFrequency={r.grain[0]} numOctaves={3} seed={r.grain[1]} result="g" />
      <feColorMatrix in="g" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -1 1.2" result="ga" />
      <feComposite in="flaque" in2="ga" operator="in" result="gran" />
      {/* 5. bord plus foncé */}
      <feMorphology in="b" operator="erode" radius={r.erosion} result="er" />
      <feComposite in="b" in2="er" operator="out" result="bord0" />
      <feGaussianBlur in="bord0" stdDeviation={0.6} result="bord" />
      <feMerge>
        <feMergeNode in="gran" />
        <feMergeNode in="bord" />
        <feMergeNode in="bord" />
      </feMerge>
    </filter>
  );
}

export function Filtres() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
      <defs>
        {LAVIS.map((r) => (
          <FiltreLavis key={r.id} r={r} />
        ))}
        <filter id="ombre" x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation={5} />
        </filter>
        <filter id="grain" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.55" numOctaves={3} seed={2} result="t" />
          <feDiffuseLighting in="t" surfaceScale={1.6} lightingColor="#f2f2ec" result="l">
            <feDistantLight azimuth={235} elevation={58} />
          </feDiffuseLighting>
          <feComposite in="l" in2="SourceGraphic" operator="in" />
        </filter>
      </defs>
    </svg>
  );
}
