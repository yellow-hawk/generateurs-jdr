import { useState } from "react";
import type { CaseVide as TCaseVide } from "../../core/types";
import type { RenvoiLu } from "../../core/monde";
import { TYPES_AFFICHAGE, useCarnet } from "../contexte";
import { Vignette } from "./Liens";

/** Ligne de relation : bande du pigment, relation, nom, bouton Ouvrir. */
export function Renvoi({ renvoi }: { renvoi: RenvoiLu }) {
  const { aller } = useCarnet();
  const { autre, relation, lien } = renvoi;
  const classe = lien.mjSeul ? "rv mj mj-seul" : `rv ${autre.type}`;
  // Pour un secret, le nom est le secret lui-même ; la page visée sert de cible.
  const nom = lien.mjSeul ? relation : autre.nom;
  const rel = lien.mjSeul ? (lien.detail ?? autre.nom) : relation;
  return (
    <div className={classe}>
      <span className="bande" aria-hidden="true" />
      <div>
        <div className="rel">{rel}</div>
        <div className="nom">{nom}</div>
        {!lien.mjSeul && lien.detail && <div className="quoi">{lien.detail}</div>}
      </div>
      {autre.type === "pnj" && !lien.mjSeul && <Vignette entite={autre} />}
      <button type="button" className="aller" onClick={() => aller({ ecran: "page", id: autre.id })}>
        {lien.mjSeul ? `Ouvrir ${autre.nom}` : "Ouvrir"}
      </button>
    </div>
  );
}

/** Ce que les règles attendent et qui n'existe pas encore, avec « Créer ici ». */
export function CaseVide({ c, contexte }: { c: TCaseVide; contexte?: string }) {
  const { creerIci } = useCarnet();
  const [occupe, setOccupe] = useState(false);
  const touche = TYPES_AFFICHAGE[c.type].touche;
  return (
    <div className={`rv vide ${c.type}`}>
      <span className="bande" aria-hidden="true" />
      <div>
        <div className="rel">{contexte ?? c.raison}</div>
        <div className="nom">{c.libelle}</div>
      </div>
      <button
        type="button"
        className="creer"
        disabled={occupe}
        onClick={() => {
          setOccupe(true);
          creerIci(c);
        }}
      >
        <span>{occupe ? "Écriture…" : "Créer ici"}</span>
        {touche && <kbd>{touche}</kbd>}
      </button>
    </div>
  );
}
