import { Carnet, Fil } from "../composants/Carnet";
import { LienCarnet } from "../composants/Liens";
import { useCarnet } from "../contexte";
import { Planche } from "../svg/Planche";

/** Cartes du monde. Lot D1 : liste, bascule joueurs/MJ et planche d'essai ; le dessin arrive au lot D3. */
export function PageCartes({ id }: { id?: string }) {
  const { entites, vue, aller } = useCarnet();
  const cartes = [...entites.values()].filter((e) => e.type === "carte").sort((a, b) => a.folio - b.folio);
  const active = cartes.find((c) => c.id === id) ?? cartes[0];
  const cache = (active?.donnees.cache as [string, string][] | undefined) ?? [];

  const gauche = (
    <>
      <Fil>
        <a href="#/sommaire">Sommaire</a>
        <span className="sep">/</span>
        <span>Cartes</span>
      </Fil>
      <div className="carte-entete">
        <h2>{active?.nom ?? "Aucune carte"}</h2>
        <span className={`etat ${vue === "mj" ? "mj" : "j"}`}>{vue === "mj" ? "Version MJ" : "Version joueurs"}</span>
      </div>
      <div className="carte-zone">{active && <Planche carte={active} />}</div>
    </>
  );

  const droite = (
    <>
      <Fil>Cartes de la Marche et de ses lieux</Fil>
      <h3>Type de carte</h3>
      <div className="types">
        {cartes.map((c) => (
          <button
            key={c.id}
            type="button"
            className="type"
            aria-pressed={c.id === active?.id}
            onClick={() => aller({ ecran: "cartes", id: c.id })}
          >
            <span className="rond" aria-hidden="true" />
            <b>{c.nom}</b>
            <span className="d">{c.donnees.resume}</span>
          </button>
        ))}
      </div>
      {active && (
        <p>
          Page de la carte : <LienCarnet entite={active} />
        </p>
      )}
      <h3>Caché aux joueurs sur cette carte</h3>
      {vue === "mj" ? (
        <ul className="cache-liste">
          {cache.map(([a, b]) => (
            <li key={a}>
              <span className="m mj" aria-hidden="true" />
              <span>
                <b>{a}</b> : {b}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="discret">
          Passez en version MJ (touche <kbd>V</kbd>) pour voir ce qui est caché.
        </p>
      )}
    </>
  );

  return <Carnet gauche={gauche} droite={droite} folios={[3, 4]} titres={["Carte", "Choix de la carte"]} />;
}
