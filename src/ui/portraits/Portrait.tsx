import type { Entite } from "../../core/types";
import { de } from "../../gen/francais";
import { decrirePortrait } from "../../gen/portraits/decrire";
import { FEUILLE } from "../../gen/portraits/dessiner";
import { portraitDe } from "./cache";
import { FILTRES, idMasque, MASQUES } from "./filtres";
import "./portraits.css";

/** Filtres et masques des portraits, une fois par page : les portraits n'ont donc aucun identifiant à eux. */
export function DefsPortraits() {
  return <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: `<defs>${FILTRES}${MASQUES}</defs>` }} />;
}

/** Portrait de la fiche : le dessin, ses croquis de marge et une note par détail. */
export function PortraitFiche({ entite, autre }: { entite: Entite; autre?: () => void }) {
  const p = portraitDe(entite);
  if (!p)
    return (
      <figure className="portrait portrait-vide">
        <span>Personne n'est encore décrit sur cette page</span>
      </figure>
    );
  const { portrait, apparence } = p;
  return (
    <figure className="portrait">
      {/* Le contenu ne vient que du dessin : des nombres, des couleurs et des noms de couches. */}
      <svg
        viewBox={`0 0 ${FEUILLE.l} ${FEUILLE.h}`}
        role="img"
        aria-label={decrirePortrait(de(entite), apparence)}
        dangerouslySetInnerHTML={{ __html: `<g mask="url(#${idMasque(portrait.reserves)})">${p.figure}</g>${p.marge}` }}
      />
      {/* Le texte alternatif dit déjà tout, en phrases entières. */}
      <ul aria-hidden="true">
        {portrait.notes.map((n) => (
          <li key={n.rangee} className={`r${n.rangee}${n.mj ? " frag-mj" : ""}`} title={n.complet}>
            {n.texte}
            {n.cause && <span className="frag-mj">{n.cause}</span>}
          </li>
        ))}
      </ul>
      {autre && (
        <button type="button" className="autre" title="Tirer un autre visage : son histoire ne change pas" onClick={autre}>
          Autre visage
        </button>
      )}
    </figure>
  );
}
