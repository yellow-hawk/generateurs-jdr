import { useState } from "react";
import type { CaseVide as TCaseVide } from "../../core/types";
import type { RenvoiLu } from "../../core/monde";
import { TYPES_AFFICHAGE, useCarnet } from "../contexte";
import { Vignette } from "./Liens";

/** Ligne de relation : bande du pigment, relation, nom, bouton Ouvrir. */
export function Renvoi({ renvoi }: { renvoi: RenvoiLu }) {
  const { aller } = useCarnet();
  const { autre, relation, lien } = renvoi;
  // Un lien réservé au MJ qui n'est pas un secret garde sa ligne normale, avec la relation à la garance.
  const secret = lien.mjSeul && lien.nature === "secret";
  const classe = secret ? "rv mj" : `rv ${autre.type}${lien.mjSeul ? " reserve" : ""}`;
  // Pour un secret, le nom est le secret lui-même ; la page visée sert de cible.
  const nom = secret ? relation : autre.nom;
  const rel = secret ? (lien.detail ?? autre.nom) : relation;
  return (
    <div className={classe}>
      <span className="bande" aria-hidden="true" />
      <div>
        <div className="rel">
          {lien.mjSeul && !secret && "MJ : "}
          {rel}
        </div>
        <div className="nom">{nom}</div>
        {!secret && lien.detail && <div className="quoi">{lien.detail}</div>}
      </div>
      {autre.type === "pnj" && !secret && <Vignette entite={autre} />}
      <button type="button" className="aller" onClick={() => aller({ ecran: "page", id: autre.id })}>
        {secret ? `Ouvrir ${autre.nom}` : "Ouvrir"}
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
    <div className={`rv vide ${c.type}${c.mjSeul ? " reserve" : ""}`}>
      <span className="bande" aria-hidden="true" />
      <div>
        <div className="rel">
          {c.mjSeul && "MJ : "}
          {contexte ?? c.raison}
        </div>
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
