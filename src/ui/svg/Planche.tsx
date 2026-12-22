// Planche d'essai d'une carte (lot D1) : elle montre les recettes plume, lavis, hachures
// et étiquettes à liseré. Le vrai dessin des trois types de carte arrive au lot D3.
import { useMemo } from "react";
import type { Entite } from "../../core/types";
import type { Vue } from "../../core/vue";
import { ellipse, Main, type Point } from "./plume";

const ENCRE = "var(--encre)";

export function Planche({ carte, vue }: { carte: Entite; vue: Vue }) {
  // Même graine de carte, même dessin.
  const d = useMemo(() => dessiner(carte.graine), [carte.graine]);
  return (
    <svg className="planche" viewBox="0 0 620 560" role="img" aria-label={`${carte.nom} : planche d'essai, dessin complet au lot D3`}>
      {/* rivière : lavis indigo le long d'un trajet */}
      <path d={d.riviere} fill="var(--indigo)" fillOpacity={0.3} filter={d.f[0]} style={{ mixBlendMode: "multiply" }} />
      <path d={d.rive} fill={ENCRE} />
      {/* bois : lavis de vessie, contour à la plume */}
      <path d={d.bois} fill="var(--vessie)" fillOpacity={0.32} filter={d.f[1]} style={{ mixBlendMode: "multiply" }} />
      <path d={d.boisContour} fill={ENCRE} />
      {/* zone jamais vue : hachures au crayon, sans lavis */}
      <clipPath id={`cl-${d.id}`}>
        <path d={d.inconnue} />
      </clipPath>
      <g clipPath={`url(#cl-${d.id})`} opacity={0.5} fill="var(--crayon)">
        {d.hachures.map((h, i) => (
          <path key={i} d={h} />
        ))}
      </g>
      {/* trajet du groupe en tirets */}
      <g fill={ENCRE}>
        {d.trajet.map((t, i) => (
          <path key={i} d={t} />
        ))}
      </g>
      {/* danger : 5 couches de lavis superposées (décision 2026-12-22) */}
      <g>
        {vue === "mj" && d.danger.map((p, i) => (
          <path key={i} d={p} fill="var(--vessie)" fillOpacity={0.15} filter={d.f[i % 3]} style={{ mixBlendMode: "multiply" }} />
        ))}
      </g>
      <text className="etiquette main" x={250} y={300}>
        Gué-Sombre
      </text>
      <text className="etiquette main" x={70} y={120}>
        jamais vu ?
      </text>
      {vue === "mj" && (
        <text className="etiquette mj-txt" x={390} y={402}>
          Fosse piégée, DD 13
        </text>
      )}
      <text className="etiquette note" x={310} y={536} textAnchor="middle">
        Planche d'essai : le dessin de cette carte arrive au lot D3
      </text>
    </svg>
  );
}

function dessiner(graine: string) {
  const m = new Main(graine);
  const ondule = (pts: Point[]) => pts.map(([x, y]) => [x + m.decalage(18), y + m.decalage(18)] as Point);
  const riviereAxe: Point[] = ondule([[40, 470], [180, 400], [300, 330], [420, 300], [580, 220]]);
  const haut = riviereAxe.map(([x, y]) => [x, y - 14] as Point);
  const bas = riviereAxe.map(([x, y]) => [x, y + 14] as Point).reverse();
  const bois = ellipse(450, 140, 110, 70, 12);
  const inconnue: Point[] = [[30, 40], [230, 30], [250, 170], [140, 210], [30, 190]];
  const danger = [0, 1, 2, 3, 4].map((k) => m.lavis(ellipse(450, 400, 90 - k * 14, 55 - k * 8, 10), { dx: 3, dy: 2 }));
  return {
    id: graine.replace(/[^a-z0-9]/gi, ""),
    f: [m.filtre(), m.filtre(), m.filtre()],
    riviere: m.lavis([...haut, ...bas], { dx: 3, dy: 3 }),
    rive: m.plume(haut, { w: 1.5 }),
    bois: m.lavis(bois, { dx: 4, dy: 3 }),
    boisContour: m.plume(bois, { w: 1.5 }),
    inconnue: "M" + inconnue.map(([x, y]) => `${x},${y}`).join(" L") + "Z",
    hachures: m.hachures(20, 20, 260, 220),
    trajet: [
      ...m.plumeTirets([200, 520], [260, 320], { w: 1.1 }),
      ...m.plumeTirets([260, 320], [400, 180], { w: 1.1 }),
    ],
    danger,
  };
}
