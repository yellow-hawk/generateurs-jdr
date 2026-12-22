// Réglages d'un donjon, d'une rencontre, d'un trésor ou d'un lieu, sur la page Nouvelle page.
import type { ReactNode } from "react";
import { DIFFICULTES, TAILLES_DONJON, TYPES_DONJON } from "../../core/donjon";
import type { Reglages, TypeGenere } from "../../gen/actions";
import { capitale } from "../../gen/commun";
import { LIBELLE_TAILLE, LIBELLE_TYPE } from "../../gen/donjon/generer";
import { GENRES_CREES } from "../../gen/lieu/generer";
import { LIBELLE_GENRE } from "../../gen/pnj/lieux";
import { LIBELLE_DIFFICULTE } from "../../gen/rencontre/budget";
import { PEUPLEMENTS } from "../../gen/rencontre/peuplements";
import { TERRAINS } from "../../gen/rencontre/scenes";
import { AMPLEURS, LIBELLE_AMPLEUR } from "../../gen/tresor/generer";
import { LIBELLE_RARETE, RARETES } from "../../gen/tresor/objets";

export const REGLAGES_VIDES: Reglages = { donjon: {}, rencontre: {}, objet: {}, lieu: {} };

interface Props {
  type: TypeGenere;
  reglages: Reglages;
  niveau: number;
  changer: (r: Partial<Reglages>) => void;
}

export function ReglagesPage({ type, reglages, niveau, changer }: Props) {
  const r = reglages[type] as Record<string, unknown>;
  const regler = (cle: string, valeur: unknown) => {
    const suite = { ...r, [cle]: valeur };
    // Un réglage remis à « Peu importe » disparaît : il n'impose plus rien.
    if (valeur === undefined) delete suite[cle];
    changer({ [type]: suite });
  };
  const choix = (cle: string, libelle: string, options: readonly (readonly [string | number, string])[], libre = "Peu importe"): ReactNode => (
    <div className="champ plein-l" key={cle}>
      <span className="etiq" id={`r-${cle}`}>
        {libelle}
      </span>
      <div className="choix" role="group" aria-labelledby={`r-${cle}`}>
        <button type="button" aria-pressed={r[cle] === undefined} onClick={() => regler(cle, undefined)}>
          {libre}
        </button>
        {options.map(([v, l]) => (
          <button key={v} type="button" aria-pressed={r[cle] === v} onClick={() => regler(cle, v)}>
            {capitale(l)}
          </button>
        ))}
      </div>
    </div>
  );
  const liste = (cle: string, libelle: string, options: { id: string; nom: string }[]): ReactNode => (
    <div className="champ" key={cle}>
      <label className="etiq" htmlFor={`r-${cle}`}>
        {libelle}
      </label>
      <select id={`r-${cle}`} className="saisie" value={(r[cle] as string | undefined) ?? ""} onChange={(e) => regler(cle, e.target.value || undefined)}>
        <option value="">Peu importe</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.nom}
          </option>
        ))}
      </select>
    </div>
  );
  const groupe = (
    <>
      <div className="champ">
        <label className="etiq" htmlFor="r-niveau">
          Niveau du groupe (1 à 10)
        </label>
        <input
          id="r-niveau"
          className="saisie"
          type="number"
          min={1}
          max={10}
          placeholder={`${niveau}, celui du carnet`}
          value={(r.niveau as number | undefined) ?? ""}
          onChange={(e) => regler("niveau", e.target.value ? Math.min(10, Math.max(1, Math.trunc(Number(e.target.value)))) : undefined)}
        />
      </div>
      {choix("personnages", "Personnages", [[3, "3"], [5, "5"], [6, "6"]], "4")}
    </>
  );
  const peuplements = (dehors: boolean) =>
    PEUPLEMENTS.filter((p) => (dehors ? !p.gardien : !p.dehors && p.id !== "vermine"))
      .map((p) => ({ id: p.id, nom: capitale(p.court) }))
      .sort((x, y) => x.nom.localeCompare(y.nom, "fr"));

  switch (type) {
    case "donjon":
      return (
        <>
          {choix("type", "Type de lieu", TYPES_DONJON.map((t) => [t, LIBELLE_TYPE[t]] as const))}
          {choix("taille", "Taille", TAILLES_DONJON.map((t) => [t, LIBELLE_TAILLE[t]] as const))}
          {liste("peuplement", "Occupants actuels", peuplements(false))}
          {groupe}
        </>
      );
    case "rencontre":
      return (
        <>
          {choix("difficulte", "Difficulté", DIFFICULTES.map((d) => [d, LIBELLE_DIFFICULTE[d]] as const))}
          {choix("terrain", "Terrain", Object.entries(TERRAINS).map(([id, t]) => [id, t.nom] as const), "Selon le lieu")}
          {liste("peuplement", "Créatures", peuplements(true))}
          {groupe}
        </>
      );
    case "objet":
      return (
        <>
          {choix("ampleur", "Ampleur", AMPLEURS.map((a) => [a, LIBELLE_AMPLEUR[a]] as const))}
          {choix("rarete", "Un objet magique", RARETES.map((x) => [x, LIBELLE_RARETE[x]] as const), "Selon le trésor")}
          {groupe}
        </>
      );
    case "lieu":
      return <>{choix("genre", "Genre de lieu", GENRES_CREES.map((g) => [g, LIBELLE_GENRE[g].replace(/^une? /, "")] as const), "Ce qui manque ici")}</>;
  }
}
