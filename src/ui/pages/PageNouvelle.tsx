import { useRef, useState } from "react";
import { creerPageVide } from "../../core/monde";
import { base } from "../../core/stockage";
import type { TypeEntite } from "../../core/types";
import { Carnet, Fil } from "../composants/Carnet";
import { LienCarnet } from "../composants/Liens";
import { CaseVide } from "../composants/Renvoi";
import { useCarnet } from "../contexte";

const TYPES: [TypeEntite, string][] = [
  ["pnj", "PNJ"],
  ["lieu", "Lieu"],
  ["donjon", "Donjon"],
  ["faction", "Faction"],
  ["objet", "Trésor"],
  ["rencontre", "Rencontre"],
];

/**
 * Nouvelle page. Lot D1 : création d'une page vide attachée à la page ouverte.
 * Les réglages et règles de génération arrivent avec les générateurs (lots D2, D3).
 */
export function PageNouvelle() {
  const { monde, entites, cases, aller } = useCarnet();
  const [type, setType] = useState<TypeEntite>("pnj");
  const [nom, setNom] = useState("");
  const ouverte = monde.pageOuverte ? entites.get(monde.pageOuverte) : undefined;

  const enCours = useRef(false); // un double clic ne crée qu'une page
  const creer = async () => {
    if (enCours.current) return;
    enCours.current = true;
    const libelle = nom.trim() || `Nouvelle page (${TYPES.find(([t]) => t === type)?.[1]})`;
    const e = await creerPageVide(
      base,
      monde.id,
      type,
      libelle,
      ouverte ? { a: ouverte.id, nature: "attache", libelle: "page ajoutée", libelleInverse: `ajoutée depuis ${ouverte.nom}` } : undefined,
    );
    aller({ ecran: "page", id: e.id });
  };

  const gauche = (
    <>
      <Fil>
        <a href="#/sommaire">Sommaire</a>
        <span className="sep">/</span>
        <span>Nouvelle page</span>
      </Fil>
      <h1 className="lave objet">Nouvelle page</h1>
      <div className="sous">
        Les générateurs arrivent aux lots suivants : noms et PNJ (D2), donjons, rencontres, trésors et cartes (D3). Pour l'instant, la
        page est créée vide et attachée à la page ouverte.
      </div>
      <div className="regles">
        <div className="champ plein-l">
          <span className="etiq" id="etiq-type">Type</span>
          <div className="choix" role="group" aria-labelledby="etiq-type">
            {TYPES.map(([t, l]) => (
              <button key={t} type="button" aria-pressed={t === type} onClick={() => setType(t)}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className="champ plein-l">
          <label htmlFor="nom-page" className="etiq">
            Nom
          </label>
          <input id="nom-page" className="saisie" value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Laisser vide : le générateur le choisira" />
        </div>
        <div className="champ plein-l">
          <span className="etiq">Attachée à</span>
          <span>{ouverte ? <LienCarnet entite={ouverte} /> : "aucune page ouverte"}</span>
        </div>
      </div>
      <button type="button" className="btn-gen" onClick={() => void creer()}>
        Écrire la page vide
      </button>
    </>
  );

  const droite = (
    <>
      <Fil>Cases vides du carnet</Fil>
      <p className="discret">Ce que les règles attendent déjà. « Créer ici » range la page au bon endroit.</p>
      <div className="renvois">
        {cases.map((c) => {
          const sur = entites.get(c.surEntite);
          return <CaseVide key={c.id} c={c} contexte={sur ? `${sur.nom} : ${c.raison}` : c.raison} />;
        })}
      </div>
    </>
  );

  return <Carnet gauche={gauche} droite={droite} folios={[monde.prochainFolio, monde.prochainFolio + 1]} titres={["Nouvelle page", "Cases vides"]} />;
}
