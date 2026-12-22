import { type CSSProperties, useEffect, useState } from "react";
import type { Entite } from "../../core/types";
import { cleVignette, peindreVignette, vignettePrete } from "./cache";
import "./portraits.css";

/** Tête d'un PNJ dans un rond de papier. Les initiales tiennent la place tant que l'image n'est pas peinte. */
export function Vignette({ entite, taille = 46 }: { entite: Entite; taille?: number }) {
  // Deux fois la taille affichée, pour les écrans denses.
  const px = taille * 2;
  const v = cleVignette(entite, px);
  const [peinte, setPeinte] = useState<{ cle: string; url: string }>();
  const url = v && (vignettePrete(v.cle) ?? (peinte?.cle === v.cle ? peinte.url : undefined));
  const cle = v?.cle;
  useEffect(() => {
    if (!v || url) return;
    let actif = true;
    void peindreVignette(v.cle, v.a, entite.graine, px).then((u) => actif && u && setPeinte({ cle: v.cle, url: u }));
    return () => {
      actif = false;
    };
    // `v` est refait à chaque rendu : sa clé le résume.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle, url]);

  const style = { "--taille": `${taille}px` } as CSSProperties;
  if (url)
    return (
      <span className="vign vign-portrait" style={style} aria-hidden="true">
        <img src={url} alt="" width={taille} height={taille} />
      </span>
    );
  const initiales = entite.nom
    .split(/[\s-]+/)
    .filter((m) => /^[A-ZÀ-Ý]/.test(m))
    .slice(0, 2)
    .map((m) => m[0])
    .join("");
  return (
    <span className={`vign ${entite.type}`} style={style} aria-hidden="true">
      {initiales}
    </span>
  );
}
