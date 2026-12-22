import { renvoisDe, type RenvoiLu } from "../../core/monde";
import type { Entite, TypeEntite } from "../../core/types";
import { pageReservee, versFragments } from "../../core/vue";
import type { Element } from "../../core/pnj";
import { de } from "../../gen/francais";
import { useAtelier } from "../atelier";
import { Carnet, Fil } from "../composants/Carnet";
import { TexteRiche } from "../composants/Liens";
import { FicheStats5e } from "../composants/FicheStats5e";
import { CaseVide, Renvoi } from "../composants/Renvoi";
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
  const retirer = vue === "mj" && d.pnj && atelier ? (e: Element) => atelier.regenerer(entite.id, e) : undefined;

  // Pour un PNJ, le texte tient à côté du portrait.
  const paragraphes = d.texte?.map((t, i) => (
    // « On remarque… » : sur un écran bas, les notes du portrait le disent déjà.
    <p key={i} className={d.apparence && versFragments(t)[0] === "On remarque " ? "signes" : undefined}>
      <TexteRiche texte={t} />
    </p>
  ));

  const gauche = (
    <>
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
        {pageReservee(entite) && <span className="etat mj">Page réservée au MJ</span>}
      </Fil>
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
            Page créée vide. Le générateur de ce type arrive plus tard (lieux, donjons, rencontres et trésors : lot D3).
          </p>
        </div>
      )}
      {entite.type !== "pnj" && paragraphes}
      {entite.type === "amelioration" && <DetailAmelioration e={entite} />}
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
  const droite = (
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

  return (
    <Carnet
      gauche={gauche}
      droite={droite}
      folios={[entite.folio, entite.folio + 1]}
      titres={[entite.nom, `Renvois ${de(entite)}`]}
    />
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
