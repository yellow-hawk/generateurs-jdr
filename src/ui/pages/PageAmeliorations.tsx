import { renvoisDe } from "../../core/monde";
import { Carnet, Fil } from "../composants/Carnet";
import { Renvoi } from "../composants/Renvoi";
import { routeVersHash, useCarnet } from "../contexte";

/** Ce qui a bloqué en séance. Lot D1 : lecture ; l'écriture automatique par la phrase arrive au lot D4. */
export function PageAmeliorations() {
  const { entites, liens } = useCarnet();
  const entrees = [...entites.values()]
    .filter((e) => e.type === "amelioration")
    .sort((a, b) => b.creeSeance - a.creeSeance || b.folio - a.folio);
  const alternatives = entrees.flatMap((e) => renvoisDe(e.id, liens, entites).filter((r) => r.lien.nature === "alternative"));

  const gauche = (
    <>
      <Fil>
        <a href="#/sommaire">Sommaire</a>
        <span className="sep">/</span>
        <span>Améliorations</span>
      </Fil>
      <h1 className="lave amelioration">Améliorations</h1>
      <div className="sous">Ce qui a bloqué pendant les séances, pour y revenir après.</div>
      <div className="amel">
        {entrees.map((e) => {
          const d = e.donnees as Record<string, string | undefined>;
          const fait = d.statut === "fait";
          return (
            <div className="am" key={e.id}>
              <div className="quand">
                <b>{d.date}</b>
                Séance {e.creeSeance}
                {d.heure && (
                  <>
                    <br />
                    {d.heure}
                  </>
                )}
              </div>
              <div>
                <div className="phrase">
                  <a href={routeVersHash({ ecran: "page", id: e.id })}>« {d.phrase} »</a>
                  <span className={`statut ${fait ? "ok" : ""}`}>{fait ? "Fait" : "À traiter"}</span>
                </div>
                {fait ? (
                  <div>
                    <span className="k">Ajouté :</span> {d.ajoute}
                  </div>
                ) : (
                  <>
                    <div>
                      <span className="k">Bloqué :</span> {d.bloque}
                    </div>
                    <div>
                      <span className="k">Utilisé à la table :</span> {d.utilise}
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );

  const droite = (
    <>
      <Fil>Après la séance</Fil>
      <h2>Alternatives restées dans le carnet</h2>
      <p className="discret">L'alternative utilisée à la table reste reliée à la bonne page.</p>
      <div className="renvois">
        {alternatives.map((r) => (
          <Renvoi key={r.lien.id} renvoi={r} />
        ))}
      </div>
      <p className="discret espace">Le classement par ce qui manque arrive avec l'analyse de phrase (lot D4).</p>
    </>
  );

  return <Carnet gauche={gauche} droite={droite} folios={[40, 41]} titres={["Améliorations", "Alternatives"]} />;
}
