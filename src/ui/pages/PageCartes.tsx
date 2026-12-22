import { useGeneres } from "../atelier";
import { CarteSvg } from "../cartes/CarteSvg";
import type { Dessin } from "../cartes/toile";
import { Garde } from "../composants/Garde";
import { Carnet, Fil } from "../composants/Carnet";
import { LienCarnet } from "../composants/Liens";
import { useCarnet } from "../contexte";
import { useEcranBas } from "../ecran";

/** Le dessin est calculé ici, sous la garde : une carte en panne laisse le reste de la page. */
const Dessinee = ({ dessiner, bas, titre, cle }: { dessiner: (bas?: boolean) => Dessin; bas: boolean; titre: string; cle: string }) => <CarteSvg dessin={dessiner(bas)} titre={titre} cle={cle} />;

/** Les noms remplacés par un numéro, faute de place sur la feuille. */
function Renvois({ dessiner, bas }: { dessiner: (bas?: boolean) => Dessin; bas: boolean }) {
  const lignes = dessiner(bas).renvois?.lignes;
  if (!lignes) return null;
  return (
    <>
      <h3 className="espace">Numéros sur la carte</h3>
      <ul className="numeros-carte">
        {lignes.map((l) => (
          <li key={l}>{l}</li>
        ))}
      </ul>
    </>
  );
}

/** Cartes du monde : relevé d'exploration, carte de guilde, un plan par donjon. */
export function PageCartes({ id }: { id?: string }) {
  const { monde, entites, vue, aller, basculerVue, cartes, montrer } = useCarnet();
  const atelier = useGeneres();
  const liste = cartes();
  const active = liste.find((c) => c.id === id) ?? liste[0]!;
  const bas = useEcranBas();
  const donjon = active.donjon ? entites.get(active.donjon) : undefined;
  const page = active.page ? entites.get(active.page) : undefined;

  const gauche = (
    <>
      <Fil>
        <a href="#/sommaire">Sommaire</a>
        <span className="sep">/</span>
        <span>Cartes</span>
      </Fil>
      <div className="carte-entete">
        <h2>{active.titre}</h2>
        <span className={`etat ${vue === "mj" ? "mj" : "j"}`}>{vue === "mj" ? "Version MJ" : "Version joueurs"}</span>
      </div>
      <div className="carte-zone">
        {active.dessiner ? (
          <Garde cle={active} vue={vue} quoi="carte">
            <Dessinee dessiner={active.dessiner} bas={bas} titre={active.titre} cle={active.id} />
          </Garde>
        ) : (
          <div className="page-vide">
            <p>{vue === "mj" ? "Ce donjon a été écrit à la main : il n'a pas encore de plan." : "Personne n'y est encore entré."}</p>
            {vue === "mj" && donjon && (
              <button type="button" className="creer donjon" onClick={() => atelier?.equiper(donjon.id)}>
                Dessiner son plan
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );

  const droite = (
    <>
      <Fil>Cartes de {monde.nom.replace(/^L(?=a |es |e )/, "l")} et de ses lieux</Fil>
      <h3>Type de carte</h3>
      <div className="types">
        {liste.map((c) => (
          <button key={c.id} type="button" className="type" aria-pressed={c.id === active.id} onClick={() => aller({ ecran: "cartes", id: c.id })}>
            <span className="rond" aria-hidden="true" />
            <b>{c.titre}</b>
            <span className="d">{c.detail}</span>
          </button>
        ))}
      </div>
      <h3>Qui regarde</h3>
      <div className="qui" role="group" aria-label="Qui regarde (touche V)">
        <button type="button" className="creer lieu" aria-pressed={vue === "joueurs"} onClick={() => vue !== "joueurs" && basculerVue()}>
          <b>Joueurs</b>
          <span>ce que les personnages savent</span>
        </button>
        <button type="button" className="creer mj" aria-pressed={vue === "mj"} onClick={() => vue !== "mj" && basculerVue()}>
          <b>MJ</b>
          <span>tout, à l'encre de garance</span>
        </button>
      </div>
      <button type="button" className="creer lieu plein-l" onClick={() => montrer(active.id)}>
        Montrer aux joueurs en plein écran <kbd>M</kbd>
      </button>
      {(page || donjon) && (
        <p className="espace">
          {donjon ? "Salle par salle : " : "Page de la carte : "}
          <LienCarnet entite={(donjon ?? page)!} />
        </p>
      )}
      {active.dessiner && (
        <Garde cle={active} vue={vue} quoi="carte">
          <Renvois dessiner={active.dessiner} bas={bas} />
        </Garde>
      )}
      {active.caches.length > 0 && (
        <>
          <h3 className="espace">Caché aux joueurs sur cette carte</h3>
          <ul className="cache-liste">
            {active.caches.map(([a, b], i) => (
              <li key={i}>
                <span className="m mj" aria-hidden="true" />
                <span>
                  <b>{a}</b> : {b}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );

  return <Carnet gauche={gauche} droite={droite} folios={[3, 4]} titres={["Carte", "Choix de la carte"]} />;
}
