import type { ReactNode } from "react";

interface Props {
  gauche: ReactNode;
  droite: ReactNode;
  /** Numéros des deux pages, écrits à la main en bas. */
  folios: [number, number];
  /** Étiquettes ARIA des deux pages. */
  titres: [string, string];
}

/** Double page du carnet : page gauche, dos cousu, page droite. */
export function Carnet({ gauche, droite, folios, titres }: Props) {
  return (
    <>
      <section className="page g" aria-label={titres[0]}>
        <div className="contenu">{gauche}</div>
        <div className="folio">page {folios[0]}</div>
      </section>
      <div className="dos" aria-hidden="true" />
      <section className="page d" aria-label={titres[1]}>
        <div className="contenu">{droite}</div>
        <div className="folio">page {folios[1]}</div>
      </section>
    </>
  );
}

/** Fil d'Ariane en haut de page. */
export function Fil({ children }: { children: ReactNode }) {
  return <nav className="fil" aria-label="Où je suis">{children}</nav>;
}
