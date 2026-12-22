// Affiche un dessin de carte, avec zoom (molette, boutons) et déplacement (glisser).
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import type { Dessin, El, Encre, Police } from "./toile";

const COULEUR: Record<Encre, string> = {
  encre: "var(--encre)", crayon: "var(--crayon)", garance: "var(--garance)", vessie: "var(--vessie)", indigo: "var(--indigo)", ocre: "var(--ocre)", sienne: "var(--sienne)", melange: "var(--melange)", gris: "#6d6a66", papier: "var(--papier)", feuille: "#f8f7f2",
};
const POLICE: Record<Police, string> = { main: "var(--main)", texte: "var(--texte)", grav: "var(--grav)" };

function rendre(e: El, i: number, clic?: (salle: string) => void): ReactNode {
  switch (e.k) {
    case "trait":
      return <path key={i} d={e.d} fill={COULEUR[e.c ?? "encre"]} opacity={e.o} />;
    case "ligne":
      return <path key={i} d={e.d} fill="none" stroke={COULEUR[e.c ?? "encre"]} strokeWidth={e.e} strokeDasharray={e.tirets} strokeLinejoin="round" opacity={e.o} />;
    case "lavis":
      return <path key={i} d={e.d} fill={COULEUR[e.c]} fillOpacity={e.o} filter={e.f} style={{ mixBlendMode: "multiply" }} />;
    case "clip":
      return (
        <g key={i}>
          <clipPath id={e.id}>
            <path d={e.d} />
          </clipPath>
          <g clipPath={`url(#${e.id})`}>{e.dans.map((x, j) => rendre(x, j))}</g>
        </g>
      );
    case "ombre":
      return <rect key={i} x={e.x} y={e.y} width={e.w} height={e.h} fill="#000" opacity={0.18} filter="url(#ombre)" />;
    case "grain":
      return (
        <g key={i}>
          <rect x={e.x} y={e.y} width={e.w} height={e.h} fill="#f8f7f2" />
          <rect x={e.x} y={e.y} width={e.w} height={e.h} fill="#f8f7f2" filter="url(#grain)" opacity={0.38} />
        </g>
      );
    case "texte":
      return (
        <text key={i} x={e.x} y={e.y} fontSize={e.t} textAnchor={e.anc} fontWeight={e.gras ? 700 : undefined} letterSpacing={e.esp} className="ecrit" style={{ fontFamily: POLICE[e.police], fill: COULEUR[e.c ?? "encre"], stroke: e.police === "grav" ? "#f8f7f2" : undefined }}>
          {e.lignes.length === 1 && !e.barre
            ? e.lignes[0]
            : e.lignes.map((l, j) => (
                <tspan key={j} x={e.x} dy={j ? "1.18em" : 0} textDecoration={e.barre && !j ? "line-through" : undefined}>
                  {l}
                </tspan>
              ))}
        </text>
      );
    case "g": {
      const dans = e.dans.map((x, j) => rendre(x, j));
      if (!e.salle) return <g key={i} transform={e.tourne ? `rotate(${e.tourne.join(" ")})` : undefined}>{dans}</g>;
      if (!clic) return null;
      return (
        <g
          key={i}
          className="salle"
          data-salle={e.salle}
          role="button"
          tabIndex={0}
          aria-label={e.nom}
          aria-pressed={e.courante}
          onClick={() => clic(e.salle!)}
          onKeyDown={(k) => (k.key === "Enter" || k.key === " ") && (k.preventDefault(), clic(e.salle!))}
        >
          <title>{e.nom}</title>
          {dans}
        </g>
      );
    }
  }
}

const MAX = 5;

export function CarteSvg({ dessin, titre, onSalle, boutons = true, cle }: { dessin: Dessin; titre: string; onSalle?: (salle: string) => void; boutons?: boolean; /** Change de carte : le zoom repart de zéro. */ cle?: string }) {
  const { w, h } = dessin;
  const [vue, setVue] = useState({ x: 0, y: 0, z: 1 });
  const svg = useRef<SVGSVGElement>(null);
  const glisse = useRef<{ x: number; y: number; vx: number; vy: number; bouge: boolean } | null>(null);
  useEffect(() => setVue({ x: 0, y: 0, z: 1 }), [cle]);

  const borner = useCallback((v: { x: number; y: number; z: number }) => ({ z: v.z, x: Math.min(Math.max(v.x, 0), w - w / v.z), y: Math.min(Math.max(v.y, 0), h - h / v.z) }), [w, h]);
  /** Zoom autour d'un point, en unités de la carte. */
  const zoomer = useCallback((facteur: number, px?: number, py?: number) => {
    setVue((v) => {
      const z = Math.min(MAX, Math.max(1, v.z * facteur));
      const cx = px ?? v.x + w / v.z / 2;
      const cy = py ?? v.y + h / v.z / 2;
      return borner({ z, x: cx - ((cx - v.x) * v.z) / z, y: cy - ((cy - v.y) * v.z) / z });
    });
  }, [borner, w, h]);

  // La molette doit empêcher le défilement de la page : écouteur non passif.
  useEffect(() => {
    const el = svg.current;
    if (!el) return;
    const surMolette = (e: WheelEvent) => {
      const m = el.getScreenCTM();
      if (!m) return;
      e.preventDefault();
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      zoomer(e.deltaY < 0 ? 1.2 : 1 / 1.2, p.x, p.y);
    };
    el.addEventListener("wheel", surMolette, { passive: false });
    return () => el.removeEventListener("wheel", surMolette);
  }, [zoomer]);

  return (
    <div className="carte-cadre">
      <svg
        ref={svg}
        className={`carte-svg${vue.z > 1 ? " zoom" : ""}`}
        viewBox={`${vue.x} ${vue.y} ${w / vue.z} ${h / vue.z}`}
        role={onSalle ? "group" : "img"}
        aria-label={titre}
        onPointerDown={(e) => {
          if (e.button === 0) glisse.current = { x: e.clientX, y: e.clientY, vx: vue.x, vy: vue.y, bouge: false };
        }}
        onPointerMove={(e) => {
          const g = glisse.current;
          const r = svg.current?.getScreenCTM()?.a;
          if (!g || !r || vue.z === 1) return;
          if (!g.bouge && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5) return;
          g.bouge = true;
          setVue((v) => borner({ ...v, x: g.vx - (e.clientX - g.x) / r, y: g.vy - (e.clientY - g.y) / r }));
        }}
        onPointerUp={() => setTimeout(() => (glisse.current = null), 0)}
        onPointerLeave={() => (glisse.current = null)}
      >
        {dessin.els.map((e, i) => rendre(e, i, onSalle && ((s) => !glisse.current?.bouge && onSalle(s))))}
      </svg>
      {boutons && (
        <div className="zoom-boutons" role="group" aria-label="Zoom">
          <button type="button" onClick={() => zoomer(1.4)} disabled={vue.z >= MAX} aria-label="Agrandir" title="Agrandir (molette)">
            +
          </button>
          <button type="button" onClick={() => zoomer(1 / 1.4)} disabled={vue.z <= 1} aria-label="Réduire" title="Réduire (molette)">
            −
          </button>
        </div>
      )}
    </div>
  );
}
