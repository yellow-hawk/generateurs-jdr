import { useRef, useState } from "react";
import { base, exporterMonde, importerMonde, MondeDejaPresent } from "../../core/stockage";
import { renvoisDe } from "../../core/monde";
import type { Entite, Monde } from "../../core/types";
import { a } from "../../gen/francais";
import { Carnet, Fil } from "../composants/Carnet";
import { LienCarnet, Vignette } from "../composants/Liens";
import { CaseVide } from "../composants/Renvoi";
import { routeVersHash, TYPES_AFFICHAGE, useCarnet } from "../contexte";
import { accroche, minusculeInitiale } from "./outils";

const INDEX = ["pnj", "lieu", "faction", "donjon", "objet"] as const;

export function PageSommaire() {
  const { monde, entites, liens, cases, vue, creerIci } = useCarnet();
  const lieu = monde.lieuDuGroupe ? entites.get(monde.lieuDuGroupe) : undefined;
  const recents = monde.recents.map((id) => entites.get(id)).filter((e): e is Entite => !!e);
  const croises = lieu
    ? renvoisDe(lieu.id, liens, entites)
        .filter((r) => r.autre.type === "pnj" && !r.lien.mjSeul)
        .map((r) => r.autre)
        .slice(0, 3)
    : [];
  const casesLieu = lieu ? cases.filter((c) => c.surEntite === lieu.id) : [];
  const casePnj = casesLieu.find((c) => c.type === "pnj");
  const compte = (t: string) => [...entites.values()].filter((e) => e.type === t).length;
  const secrets = liens.filter((l) => l.nature === "secret").length;
  const aTraiter = [...entites.values()].filter((e) => e.type === "amelioration" && e.donnees.statut !== "fait");
  // Entretien du carnet : utile au MJ seulement.
  const sansRenvoi = [...entites.values()].filter(
    (e) => vue === "mj" && e.type !== "amelioration" && !liens.some((l) => l.de === e.id || l.vers === e.id),
  );

  const gauche = (
    <>
      <Fil>Carnet</Fil>
      <h1 className="grand-titre lave lieu">{monde.nom}</h1>
      <div className="graine">
        <span>Graine <b>{monde.graine}</b></span>
        <span>Groupe niveau <b>{monde.niveauGroupe}</b></span>
        <span>Séance <b>{monde.seanceEnCours}</b></span>
        {lieu && (
          <span>
            Groupe <b>{a(lieu)}</b>
          </span>
        )}
      </div>
      {monde.description && <p>{monde.description}</p>}
      <h2 className="espace">Rouvrir</h2>
      <div>
        {recents.map((e) => {
          const n = renvoisDe(e.id, liens, entites).length;
          const v = cases.filter((c) => c.surEntite === e.id).length;
          return (
            <div className="recent" key={e.id}>
              {e.type === "pnj" ? <Vignette entite={e} taille={40} /> : <span className={`m ${e.type}`} aria-hidden="true" />}
              <span className="t">
                <LienCarnet entite={e} />
                {accroche(e) && <span className="acc">, {minusculeInitiale(accroche(e))}</span>}
              </span>
              <span className="q">
                {n} renvoi{n > 1 ? "s" : ""}
                {v ? `, ${v} case${v > 1 ? "s" : ""} vide${v > 1 ? "s" : ""}` : ""}
              </span>
            </div>
          );
        })}
      </div>
      {lieu && (
        <>
          <h2 className="espace">Croisés {a(lieu)}</h2>
          <div className="croises">
            {croises.map((p) => (
              <a key={p.id} className="croquis" href={routeVersHash({ ecran: "page", id: p.id })}>
                <Vignette entite={p} taille={96} />
                <span>{p.nom}</span>
              </a>
            ))}
            {casePnj && (
              <button type="button" className="croquis vide pnj" onClick={() => creerIci(casePnj)}>
                <span className="cadre">
                  Créer ici <kbd>P</kbd>
                </span>
                <span>un habitant</span>
              </button>
            )}
          </div>
        </>
      )}
    </>
  );

  const droite = (
    <>
      <Fil>Index du carnet</Fil>
      <div className="index">
        {INDEX.map((t) => (
          <div key={t} className={`idx ${t}`}>
            <span className="n">{compte(t)}</span>
            <span className="q">{TYPES_AFFICHAGE[t].pluriel}</span>
            <span className="pig">{TYPES_AFFICHAGE[t].pigment}</span>
          </div>
        ))}
        {vue === "mj" && (
          <div className="idx secret">
            <span className="n">{secrets}</span>
            <span className="q">Secrets</span>
            <span className="pig">encre seule</span>
          </div>
        )}
      </div>
      {(aTraiter.length > 0 || sansRenvoi.length > 0) && (
        <>
          <h2>Après la séance {monde.seanceEnCours - 1}</h2>
          <div className="alerte">
            {aTraiter.length > 0 && (
              <p>
                <b>
                  {aTraiter.length} demande{aTraiter.length > 1 ? "s ont" : " a"} bloqué en partie.
                </b>{" "}
                Elles sont notées dans <a href="#/ameliorations" className="fort">Améliorations</a>, avec l'alternative utilisée à la table.
              </p>
            )}
            {sansRenvoi.length > 0 && (
              <p className="discret">
                Pages sans renvoi :{" "}
                {sansRenvoi.map((e, i) => (
                  <span key={e.id}>
                    {i > 0 && ", "}
                    <LienCarnet entite={e} />
                  </span>
                ))}
              </p>
            )}
          </div>
        </>
      )}
      {lieu && casesLieu.length > 0 && (
        <>
          <h2 className="espace">Pendant la séance</h2>
          <div className="renvois">
            {casesLieu.map((c) => (
              <CaseVide key={c.id} c={c} />
            ))}
          </div>
        </>
      )}
      <p className="astuce">
        Ou tapez <kbd>/</kbd> et décrivez ce qui se passe à la table, en une phrase.
      </p>
      <Sauvegarde />
    </>
  );

  return <Carnet gauche={gauche} droite={droite} folios={[1, 2]} titres={["Sommaire", "Index du carnet"]} />;
}

/** Sauvegarde fichier : export et import JSON du monde. */
function Sauvegarde() {
  const { monde, ouvrirMonde } = useCarnet();
  const fichier = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  /** Sauvegarde d'un monde déjà présent, en attente de l'accord du MJ. */
  const [aConfirmer, setAConfirmer] = useState<{ brut: unknown; present: Monde }>();

  const exporter = async () => {
    const s = await exporterMonde(base, monde.id);
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `${monde.id}-seance-${monde.seanceEnCours}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMessage("Carnet sauvegardé dans un fichier.");
  };
  const importer = async (brut: unknown, remplacer = false) => {
    setAConfirmer(undefined);
    try {
      const m = await importerMonde(base, brut, remplacer);
      ouvrirMonde(m.id);
      setMessage(`Carnet « ${m.nom} » ouvert depuis le fichier.`);
    } catch (e) {
      if (e instanceof MondeDejaPresent) {
        setMessage("");
        setAConfirmer({ brut, present: e.present });
      } else setMessage(`Fichier refusé, rien n'a changé. ${e instanceof Error ? e.message : String(e)}`);
    }
  };
  const lireFichier = async (f: File) => {
    let brut: unknown;
    try {
      brut = JSON.parse(await f.text());
    } catch {
      setAConfirmer(undefined);
      setMessage("Fichier refusé, rien n'a changé. Ce n'est pas un fichier JSON complet.");
      return;
    }
    await importer(brut);
  };
  return (
    <div className="sauvegarde">
      <button type="button" className="trait" onClick={exporter}>
        Sauvegarder le carnet
      </button>
      <button type="button" className="trait" onClick={() => fichier.current?.click()}>
        Ouvrir une sauvegarde
      </button>
      <input
        ref={fichier}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void lireFichier(f);
          e.target.value = "";
        }}
      />
      <span className="message" role="status">
        {message}
        {aConfirmer &&
          `Le carnet « ${aConfirmer.present.nom} » (séance ${aConfirmer.present.seanceEnCours}) existe déjà. Le remplacer par le fichier ?`}
      </span>
      {aConfirmer && (
        <>
          <button type="button" className="trait" onClick={() => void importer(aConfirmer.brut, true)}>
            Remplacer
          </button>
          <button type="button" className="trait" onClick={() => setAConfirmer(undefined)}>
            Annuler
          </button>
        </>
      )}
    </div>
  );
}
