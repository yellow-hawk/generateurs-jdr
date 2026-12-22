import { useState, type FormEvent } from "react";
import { useCarnet } from "../contexte";

/**
 * Une phrase, résultat immédiat. Lot D1 : seulement la place et les touches.
 * L'analyse et le rangement au bon endroit arrivent au lot D4 (voir onEnvoi).
 */
export function BarrePhrase({ onEnvoi }: { onEnvoi: (phrase: string) => void }) {
  const { monde, entites, vue, basculerVue } = useCarnet();
  const [texte, setTexte] = useState("");
  const lieu = monde.lieuDuGroupe ? entites.get(monde.lieuDuGroupe) : undefined;
  const envoyer = (e: FormEvent) => {
    e.preventDefault();
    const t = texte.trim();
    if (!t) return;
    onEnvoi(t);
    setTexte("");
  };
  return (
    <div className="barre">
      <form className="phrase-barre" autoComplete="off" onSubmit={envoyer}>
        <kbd aria-hidden="true">/</kbd>
        <input
          id="phrase"
          type="text"
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          placeholder="Ce qui se passe à la table, en une phrase"
          aria-label="Phrase (touche /)"
        />
        {lieu && <span className="ctx">rangé depuis : {lieu.nom}</span>}
        <button type="submit">Écrire</button>
      </form>
      <div className="bascule-vue" role="group" aria-label="Qui regarde (touche V)">
        <button type="button" aria-pressed={vue === "joueurs"} onClick={() => vue !== "joueurs" && basculerVue()}>
          Joueurs
        </button>
        <button type="button" className="vmj" aria-pressed={vue === "mj"} onClick={() => vue !== "mj" && basculerVue()}>
          MJ
        </button>
        <kbd aria-hidden="true">V</kbd>
      </div>
    </div>
  );
}

