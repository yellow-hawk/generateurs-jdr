import { useMemo, useState } from "react";
import { creerAlea } from "../../core/alea";
import { ATTITUDES, PEUPLES } from "../../core/pnj";
import type { Entite, TypeEntite } from "../../core/types";
import { a } from "../../gen/francais";
import { genererNomLieu, nomsPris } from "../../gen/noms/noms";
import type { OptionsPnj } from "../../gen/pnj/actions";
import type { Alternative, Contraintes } from "../../gen/pnj/erreurs";
import { LIBELLE_ATTITUDE } from "../../gen/pnj/manieres";
import { TOUS_METIERS } from "../../gen/pnj/metiers";
import { PEUPLES_5E } from "../../gen/pnj/peuples";
import { useAtelier, type Apercu } from "../atelier";
import { Carnet, Fil } from "../composants/Carnet";
import { LienCarnet, TexteRiche } from "../composants/Liens";
import { CaseVide } from "../composants/Renvoi";
import { useCarnet } from "../contexte";
import { Vignette } from "../portraits/Vignette";

const TYPES: [TypeEntite, string][] = [
  ["pnj", "PNJ"],
  ["lieu", "Lieu"],
  ["donjon", "Donjon"],
  ["faction", "Faction"],
  ["objet", "Trésor"],
  ["rencontre", "Rencontre"],
];
const METIERS_TRIES = [...TOUS_METIERS].sort((x, y) => x.m.localeCompare(y.m, "fr"));
const majuscule = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/**
 * Nouvelle page. Un PNJ se règle à gauche et se lit tout de suite à droite : ce qui est affiché est
 * exactement ce qui sera écrit. Les autres types restent des pages vides (lot D3).
 */
export function PageNouvelle() {
  const { monde, entites, cases, vue } = useCarnet();
  const atelier = useAtelier();
  const [type, setType] = useState<TypeEntite>("pnj");
  const [nom, setNom] = useState("");
  const [contraintes, setContraintes] = useState<Contraintes>({});
  const [depuis, setDepuis] = useState<string | undefined>(monde.pageOuverte ?? monde.lieuDuGroupe);
  const [lieu, setLieu] = useState<string>();
  const [variante, setVariante] = useState(0);
  const [volet, setVolet] = useState<"apercu" | "cases">("apercu");

  // Pages d'où créer : la page ouverte, puis le lieu du groupe.
  const departs = [...new Set([monde.pageOuverte, monde.lieuDuGroupe])].map((id) => (id ? entites.get(id) : undefined)).filter((e): e is Entite => !!e);
  const depart = departs.find((e) => e.id === depuis);
  const options: OptionsPnj = useMemo(() => ({ page: depart?.id, lieu, contraintes, variante }), [depart?.id, lieu, contraintes, variante]);
  const apercu = useMemo(() => (type === "pnj" ? atelier?.apercu(options) : undefined), [atelier, options, type]);
  const possibles = useMemo(() => atelier?.metiersPossibles({ page: depart?.id, lieu }), [atelier, depart?.id, lieu]);

  const regler = (c: Partial<Contraintes>) => setContraintes((x) => ({ ...x, ...c }));
  const corriger = (alt: Alternative) => {
    setContraintes(alt.contraintes);
    if (alt.lieu) setLieu(alt.lieu);
  };
  const ecrirePage = () => {
    const nomChoisi =
      nom.trim() ||
      (type === "lieu"
        ? genererNomLieu(monde.graine, "marche", creerAlea(`${monde.graine}/nom-lieu/${monde.prochainFolio}`), nomsPris(entites.values()))
        : `Nouvelle page (${TYPES.find(([t]) => t === type)?.[1]})`);
    atelier?.creerPage(type, nomChoisi, depart);
  };

  const groupe = (libelle: string, id: string, contenu: React.ReactNode, large = true) => (
    <div className={`champ${large ? " plein-l" : ""}`}>
      <span className="etiq" id={id}>
        {libelle}
      </span>
      <div className="choix" role="group" aria-labelledby={id}>
        {contenu}
      </div>
    </div>
  );
  const bouton = (cle: string, libelle: string, actif: boolean, clic: () => void) => (
    <button key={cle} type="button" aria-pressed={actif} onClick={clic}>
      {libelle}
    </button>
  );

  const lieuImpose = lieu ? entites.get(lieu) : undefined;
  const gauche = (
    <>
      <Fil>
        <a href="#/sommaire">Sommaire</a>
        <span className="sep">/</span>
        <span>Nouvelle page</span>
      </Fil>
      <h1 className="lave objet">Nouvelle page</h1>
      <div className="regles">
        {groupe("Type", "etiq-type", TYPES.map(([t, l]) => bouton(t, l, t === type, () => setType(t))))}
        {departs.length > 0 &&
          groupe(
            type === "pnj" ? "Créé depuis" : "Attachée à",
            "etiq-depuis",
            <>
              {departs.map((e) => bouton(e.id, e.nom, !lieu && e.id === depart?.id, () => (setDepuis(e.id), setLieu(undefined))))}
              {lieuImpose && bouton("lieu", majuscule(a(lieuImpose)), true, () => setLieu(undefined))}
              {type !== "pnj" && bouton("aucune", "Aucune page", !depart, () => setDepuis(undefined))}
            </>,
          )}
        {type === "pnj" ? (
          <>
            <div className="champ">
              <label htmlFor="metier" className="etiq">
                Métier
              </label>
              <select id="metier" className="saisie" value={contraintes.metier ?? ""} onChange={(e) => regler({ metier: e.target.value || undefined })}>
                <option value="">Peu importe</option>
                {vue === "mj" ? (
                  <>
                    <optgroup label="Possibles ici">{METIERS_TRIES.filter((m) => possibles?.has(m.id)).map((m) => <option key={m.id} value={m.id}>{majuscule(m.m)}</option>)}</optgroup>
                    <optgroup label="Impossibles ici">{METIERS_TRIES.filter((m) => !possibles?.has(m.id)).map((m) => <option key={m.id} value={m.id}>{majuscule(m.m)}</option>)}</optgroup>
                  </>
                ) : (
                  METIERS_TRIES.map((m) => <option key={m.id} value={m.id}>{majuscule(m.m)}</option>)
                )}
              </select>
            </div>
            <div className="champ">
              <label htmlFor="age" className="etiq">
                Âge
              </label>
              <input
                id="age"
                className="saisie"
                type="number"
                min={1}
                value={contraintes.age ?? ""}
                onChange={(e) => regler({ age: e.target.value ? Math.trunc(Number(e.target.value)) : undefined })}
                placeholder="Selon le peuple et le métier"
              />
            </div>
            {groupe("Peuple", "etiq-peuple", [
              bouton("tous", "Peu importe", !contraintes.peuple, () => regler({ peuple: undefined })),
              ...PEUPLES.map((p) => bouton(p, majuscule(PEUPLES_5E[p].m), contraintes.peuple === p, () => regler({ peuple: p }))),
            ])}
            {groupe("Attitude envers le groupe", "etiq-attitude", [
              bouton("toutes", "Selon son passé", !contraintes.attitude, () => regler({ attitude: undefined })),
              ...ATTITUDES.map((x) => bouton(x, LIBELLE_ATTITUDE[x], contraintes.attitude === x, () => regler({ attitude: x }))),
            ])}
            {groupe("Genre", "etiq-genre", [
              bouton("deux", "Peu importe", !contraintes.genre, () => regler({ genre: undefined })),
              bouton("f", "Femme", contraintes.genre === "f", () => regler({ genre: "f" })),
              bouton("m", "Homme", contraintes.genre === "m", () => regler({ genre: "m" })),
            ])}
          </>
        ) : (
          <>
            <div className="champ plein-l">
              <label htmlFor="nom-page" className="etiq">
                Nom
              </label>
              <input
                id="nom-page"
                className="saisie"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
                placeholder={type === "lieu" ? "Laisser vide : le carnet en trouve un" : "Nom de la page"}
              />
            </div>
            <p className="discret plein-l">Ce type est encore écrit vide : son générateur arrive au lot D3.</p>
          </>
        )}
      </div>
      <div className="actions-gen">
        <button type="button" className="btn-gen" disabled={type === "pnj" && !apercu?.entite} onClick={() => (type === "pnj" ? atelier?.creerPnj(options) : ecrirePage())}>
          {type === "pnj" ? "Écrire cette page" : "Écrire la page vide"}
        </button>
        {type === "pnj" && (
          <button type="button" className="trait" onClick={() => setVariante((v) => v + 1)}>
            Nouvelle graine
          </button>
        )}
      </div>
    </>
  );

  const surCases = type !== "pnj" || volet === "cases" || !apercu;
  const droite = (
    <>
      <div className="volets">
        {type === "pnj" && apercu ? (
          <div className="choix" role="group" aria-label="Page de droite">
            {bouton("apercu", "Aperçu", volet === "apercu", () => setVolet("apercu"))}
            {bouton("cases", `Cases vides du carnet (${cases.length})`, volet === "cases", () => setVolet("cases"))}
          </div>
        ) : (
          <Fil>Cases vides du carnet</Fil>
        )}
      </div>
      {surCases ? (
        <>
          <p className="discret">Ce que les règles attendent déjà. « Créer ici » range la page au bon endroit.</p>
          <div className="renvois">
            {cases.map((c) => {
              const sur = entites.get(c.surEntite);
              return <CaseVide key={c.id} c={c} contexte={sur ? `${sur.nom} : ${c.raison}` : c.raison} />;
            })}
          </div>
        </>
      ) : (
        <VueApercu apercu={apercu} corriger={corriger} />
      )}
    </>
  );

  return <Carnet gauche={gauche} droite={droite} folios={[monde.prochainFolio, monde.prochainFolio + 1]} titres={["Nouvelle page", surCases ? "Cases vides" : "Aperçu"]} />;
}

/** Ce qui sera écrit : qui, pourquoi, et où il s'attache. */
function VueApercu({ apercu, corriger }: { apercu: Apercu; corriger: (a: Alternative) => void }) {
  const { vue } = useCarnet();
  const { entite, refus } = apercu;
  if (refus)
    return (
      <div className="alerte" role="alert">
        <p>
          <b>Impossible ici.</b> {refus.message}
        </p>
        {refus.alternatives.length > 0 && (
          <>
            <p className="discret">Au plus proche :</p>
            <div className="choix">
              {refus.alternatives.map((x) => (
                <button key={x.libelle} type="button" onClick={() => corriger(x)}>
                  {majuscule(x.libelle)}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  // La page entière peut être réservée au MJ (créée depuis une page réservée).
  if (!entite) return <p className="discret">Cette page sera réservée au MJ.</p>;
  return (
    <div className="apercu">
      <span className="apercu-tete">
        <Vignette entite={entite} taille={96} />
      </span>
      <h2 className="lave pnj">{entite.nom}</h2>
      <div className="sous">{entite.donnees.resume && <TexteRiche texte={entite.donnees.resume} />}</div>
      <div className="groupe">Règles appliquées</div>
      <ul className="regles-l">
        {apercu.regles.map((r) => (
          <li key={r.titre} className={r.mjSeul ? "reserve" : undefined}>
            <b>{r.titre}</b> <span>{r.texte}</span>
          </li>
        ))}
      </ul>
      <div className="groupe">Où cette page s'attache</div>
      <ul className="attaches">
        {apercu.renvois.map((r) => (
          <li key={r.lien.id} className={`${r.autre.type}${r.lien.mjSeul ? " reserve" : ""}`}>
            <span className="m" aria-hidden="true" />
            <LienCarnet entite={r.autre} />
            <span className="rel">
              {r.lien.mjSeul && "MJ : "}
              {r.relation}
            </span>
          </li>
        ))}
        {apercu.cases.map((c) => (
          <li key={c.id} className={`vide${c.mjSeul ? " reserve" : ""}`}>
            <span className="rond" aria-hidden="true" />
            <span>{c.libelle}</span>
            <span className="rel">{c.mjSeul ? "MJ : case vide" : "case vide"}</span>
          </li>
        ))}
      </ul>
      {vue === "mj" && <p className="origine">Graine {apercu.graine}</p>}
    </div>
  );
}
