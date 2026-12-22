import { renvoisDe, type RenvoiLu } from "../../core/monde";
import type { Entite, TypeEntite } from "../../core/types";
import { pageReservee, versFragments } from "../../core/vue";
import type { Element } from "../../core/pnj";
import { de } from "../../gen/francais";
import { useAtelier, type AtelierGeneres } from "../atelier";
import { Carnet, Fil } from "../composants/Carnet";
import { TexteRiche } from "../composants/Liens";
import { FicheStats5e } from "../composants/FicheStats5e";
import { Creatures } from "../composants/FicheCreature";
import { CaseVide, Renvoi } from "../composants/Renvoi";
import { ecrireObjet, OBJET } from "../../gen/tresor/objets";
import { PageDonjon } from "./PageDonjon";
import { PortraitFiche } from "../portraits/Portrait";
import { routeVersHash, useCarnet } from "../contexte";

/** Titre des groupes de renvois, par type de la page visée. */
const GROUPES: Record<TypeEntite, string> = {
  lieu: "Lieux",
  pnj: "Gens",
  faction: "Factions",
  objet: "Objets, trésors",
  donjon: "Donjons",
  rencontre: "Rencontres",
  carte: "Cartes",
  amelioration: "Améliorations",
};
const ORDRE: TypeEntite[] = ["lieu", "faction", "pnj", "objet", "donjon", "rencontre", "carte", "amelioration"];

/** Ce que tire le bouton « Autre » de chaque ligne. */
const AUTRE: Record<Element, string> = {
  nom: "un autre nom",
  passe: "un autre passé, avec le secret qui en découle",
  motivation: "une autre motivation",
  secret: "un autre secret né du même passé",
  maniere: "une autre façon de parler",
  visage: "un autre visage",
};

/** Page d'une entité : texte à gauche, renvois et cases vides à droite. */
export function PageEntite({ entite }: { entite: Entite }) {
  const { entites, liens, cases, vue, aller } = useCarnet();
  const renvois = renvoisDe(entite.id, liens, entites);
  const secrets = renvois.filter((r) => r.lien.mjSeul && r.lien.nature === "secret");
  const visibles = renvois.filter((r) => !secrets.includes(r));
  const sesCases = cases.filter((c) => c.surEntite === entite.id);
  // Le lieu parent sert au fil d'Ariane.
  const parent = visibles.find((r) => r.autre.type === "lieu" && ["vit-a", "se-trouve-a"].includes(r.lien.nature))?.autre;
  const d = entite.donnees;
  const atelier = useAtelier();
  const generes = atelier?.generes;
  const retirer = vue === "mj" && d.pnj && atelier ? (e: Element) => atelier.regenerer(entite.id, e) : undefined;

  // Pour un PNJ, le texte tient à côté du portrait.
  const paragraphes = d.texte?.map((t, i) => (
    // « On remarque… » : sur un écran bas, les notes du portrait le disent déjà.
    <p key={i} className={d.apparence && versFragments(t)[0] === "On remarque " ? "signes" : undefined}>
      <TexteRiche texte={t} />
    </p>
  ));

  const fil = (
      <Fil>
        <a href="#/sommaire">Sommaire</a>
        {parent && (
          <>
            <span className="sep">/</span>
            <LienFil e={parent} />
          </>
        )}
        <span className="sep">/</span>
        <span>{entite.nom}</span>
        {d.donjon?.connu && d.donjon.explorees.length === 0 && !pageReservee(entite) && <span className="etat mj">Les joueurs connaissent le lieu, pas le plan</span>}
        {pageReservee(entite) && <span className="etat mj">{d.donjon && !entite.mjSeul ? "Caché aux joueurs jusqu'à la première salle explorée" : "Page réservée au MJ"}</span>}
      </Fil>
  );

  const gauche = (
    <>
      {fil}
      <div className={entite.type === "pnj" ? "entete-page avec-portrait" : "entete-page"}>
        {entite.type === "pnj" && <PortraitFiche entite={entite} autre={vue === "mj" && atelier ? () => atelier.regenerer(entite.id, "visage") : undefined} />}
        <div className="entete-txt">
          <h1 className={`lave ${entite.type}`}>{entite.nom}</h1>
          {d.resume && (
            <div className="sous">
              <TexteRiche texte={d.resume} />
            </div>
          )}
          {entite.type === "pnj" && paragraphes}
        </div>
      </div>
      {d.vide && (
        <div className="page-vide">
          <p>
            Page vide : ce type de page s'écrit à la main pour l'instant.
          </p>
        </div>
      )}
      {entite.type !== "pnj" && paragraphes}
      {entite.type === "amelioration" && <DetailAmelioration e={entite} />}
      {entite.type === "donjon" && vue === "mj" && generes && (
        <p>
          <button type="button" className="creer donjon" onClick={() => generes.equiper(entite.id)}>
            Dessiner son plan
          </button>{" "}
          <span className="discret">Le texte de la page reste tel quel.</span>
        </p>
      )}
      {d.rencontre && <DetailRencontre e={entite} atelier={generes} />}
      {d.tresor && <DetailTresor e={entite} atelier={generes} />}
      {d.lieu && generes && vue === "mj" && (
        <div className="actions">
          {AUTRES_LIEU.map(([element, libelle]) => (
            <button key={element} type="button" className="autre" onClick={() => generes.autre(entite.id, element)}>
              {libelle}
            </button>
          ))}
        </div>
      )}
      {(entite.type === "lieu" || entite.type === "donjon") && vue === "mj" && generes && (
        <p className="espace">
          <button type="button" className="autre" aria-pressed={d.visite !== undefined} onClick={() => generes.visiter(entite.id)}>
            {d.visite !== undefined ? `Étape ${d.visite} du groupe : retirer du trajet` : "Le groupe y est passé"}
          </button>{" "}
          <span className="discret">Le relevé d'exploration montre le trajet.</span>
        </p>
      )}
      {entite.type === "carte" && (
        <p>
          <button type="button" className="trait" onClick={() => aller({ ecran: "cartes", id: entite.id })}>
            Voir dans Cartes
          </button>
        </p>
      )}
      {d.faits && d.faits.length > 0 && (
        <dl className={retirer ? "faits avec-tirage" : "faits"}>
          {d.faits.map((f) => (
            <div key={f.libelle} className={f.mjSeul ? "fait-mj" : undefined}>
              <dt>{f.libelle}</dt>
              <dd>
                <TexteRiche texte={f.valeur} />
              </dd>
              {f.element && retirer && (
                <button type="button" className="autre" title={`Tirer ${AUTRE[f.element]}`} aria-label={`Tirer ${AUTRE[f.element]}`} onClick={() => retirer(f.element!)}>
                  Autre
                </button>
              )}
            </div>
          ))}
        </dl>
      )}
      {d.stats && <FicheStats5e stats={d.stats} />}
      {vue === "mj" && (
        <p className="origine">
          Écrite à la séance {entite.creeSeance}, graine {entite.graine}
          {retirer && (
            <>
              {". "}
              <button type="button" className="autre" onClick={() => retirer("nom")}>
                Autre nom
              </button>{" "}
              <kbd>Ctrl</kbd> <kbd>Z</kbd> annule la dernière création ou le dernier tirage.
            </>
          )}
        </p>
      )}
    </>
  );

  const groupes = ORDRE.map((t) => [t, visibles.filter((r) => r.autre.type === t)] as const).filter(([, l]) => l.length);
  const listeRenvois = (
    <>
      <Fil>Renvois {de(entite)}</Fil>
      <div className="renvois">
        {groupes.map(([t, l]) => (
          <Groupe key={t} titre={GROUPES[t]} renvois={l} />
        ))}
        {secrets.length > 0 && (
          <div>
            <div className="groupe">Secret, visible du MJ seul</div>
            {secrets.map((r) => (
              <Renvoi key={r.lien.id} renvoi={r} />
            ))}
          </div>
        )}
        {sesCases.length > 0 && (
          <>
            <div className="groupe">Cases vides</div>
            {sesCases.map((c) => (
              <CaseVide key={c.id} c={c} />
            ))}
          </>
        )}
        {!renvois.length && !sesCases.length && <p className="discret">Aucun renvoi pour l'instant.</p>}
      </div>
    </>
  );

  if (d.donjon || (d.plan && d.plan.salles.length > 0)) return <PageDonjon entite={entite} renvois={listeRenvois} fil={fil} />;
  return (
    <Carnet
      gauche={gauche}
      droite={listeRenvois}
      folios={[entite.folio, entite.folio + 1]}
      titres={[entite.nom, `Renvois ${de(entite)}`]}
    />
  );
}

const AUTRES_LIEU: [string, string][] = [["nom", "Autre nom"], ["vue", "Autre description"], ["detail", "Autre détail"], ["probleme", "Autre problème"]];

/** Une ligne de fait avec son bouton « Autre ». */
function Ligne({ titre, texte, autre }: { titre: string; texte: string; autre?: () => void }) {
  return (
    <div>
      <dt>{titre}</dt>
      <dd>{/[.!?»]$/.test(texte) ? texte : `${texte}.`}</dd>
      {autre && (
        <button type="button" className="autre" onClick={autre} aria-label={`Autre : ${titre.toLowerCase()}`}>
          Autre
        </button>
      )}
    </div>
  );
}

function DetailRencontre({ e, atelier }: { e: Entite; atelier?: AtelierGeneres }) {
  const x = e.donnees.rencontre!;
  const autre = (element: string) => (atelier ? () => atelier.autre(e.id, element) : undefined);
  return (
    <>
      <dl className="faits avec-tirage">
        <Ligne titre="Avant de les voir" texte={x.signe} autre={autre("signe")} />
        <Ligne titre="Ce qu'ils veulent" texte={x.but} autre={autre("scene")} />
        <Ligne titre="Leur attitude" texte={x.attitude} />
        <Ligne titre="Sans combat" texte={x.issue} />
        <Ligne titre="Le terrain" texte={x.usage} autre={autre("terrain")} />
      </dl>
      <div className="rubrique-tete">
        <h3>Créatures</h3>
        {atelier && (
          <button type="button" className="autre" onClick={autre("creatures")}>
            Autres créatures
          </button>
        )}
      </div>
      <Creatures key={x.groupes.map((g) => g.id).join()} groupes={x.groupes} ouvert={x.groupes.length === 1} />
    </>
  );
}

function DetailTresor({ e, atelier }: { e: Entite; atelier?: AtelierGeneres }) {
  const x = e.donnees.tresor!;
  const bouton = (element: string, libelle: string) =>
    atelier && (
      <button type="button" className="autre" onClick={() => atelier.autre(e.id, element)}>
        {libelle}
      </button>
    );
  return (
    <>
      <div className="rubrique-tete">
        <h3>Ce qu'on y trouve</h3>
        {bouton("contenu", "Autre contenu")}
        {bouton("magie", "Autre magie")}
        {bouton("provenance", "Autre provenance")}
      </div>
      <ul className="simple butin">
        {x.lignes.map((l) => (
          <li key={l}>{l}</li>
        ))}
        {x.magie.map((id) => (
          <li key={id}>
            <b>{OBJET[id]!.nom}</b>
            {ecrireObjet(OBJET[id]!).slice(OBJET[id]!.nom.length)}
          </li>
        ))}
      </ul>
    </>
  );
}

function Groupe({ titre, renvois }: { titre: string; renvois: RenvoiLu[] }) {
  return (
    <>
      <div className="groupe">{titre}</div>
      {renvois.map((r) => (
        <Renvoi key={r.lien.id} renvoi={r} />
      ))}
    </>
  );
}

function LienFil({ e }: { e: Entite }) {
  return <a href={routeVersHash({ ecran: "page", id: e.id })}>{e.nom}</a>;
}

function DetailAmelioration({ e }: { e: Entite }) {
  const d = e.donnees as Record<string, string | undefined>;
  return (
    <dl className="faits">
      <div>
        <dt>Bloqué</dt>
        <dd>{d.bloque}</dd>
      </div>
      {d.utilise && (
        <div>
          <dt>Utilisé à la table</dt>
          <dd>{d.utilise}</dd>
        </div>
      )}
      {d.ajoute && (
        <div>
          <dt>Ajouté</dt>
          <dd>{d.ajoute}</dd>
        </div>
      )}
      <div>
        <dt>Statut</dt>
        <dd>{d.statut === "fait" ? "Fait" : "À traiter"}</dd>
      </div>
    </dl>
  );
}
