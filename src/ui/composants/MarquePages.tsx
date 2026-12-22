import { useCarnet, type Route } from "../contexte";

interface Onglet {
  touche: string;
  libelle: string;
  classe: string;
  route: Route;
  actif: boolean;
  compteur?: number;
}

/** Bandes d'essai de couleur déchirées sur la tranche droite (touches 1 à 5). */
export function MarquePages() {
  const { monde, entites, vue, route, aller } = useCarnet();
  const ouverte = monde.pageOuverte ? entites.get(monde.pageOuverte) : undefined;
  const aTraiter = [...entites.values()].filter(
    (e) => e.type === "amelioration" && e.donnees.statut !== "fait",
  ).length;
  const onglets: Onglet[] = [
    { touche: "1", libelle: "Sommaire", classe: "lieu", route: { ecran: "sommaire" }, actif: route.ecran === "sommaire" },
    { touche: "2", libelle: "Cartes", classe: "donjon", route: { ecran: "cartes" }, actif: route.ecran === "cartes" },
    {
      touche: "3",
      libelle: ouverte?.nom ?? "Page ouverte",
      classe: ouverte?.type ?? "pnj",
      route: ouverte ? { ecran: "page", id: ouverte.id } : { ecran: "sommaire" },
      actif: route.ecran === "page",
    },
    { touche: "4", libelle: "Nouvelle page", classe: "objet", route: { ecran: "nouvelle" }, actif: route.ecran === "nouvelle" },
  ];
  // Notes de séance du MJ : pas de marque-page en version joueurs.
  if (vue === "mj")
    onglets.push({
      touche: "5",
      libelle: "Améliorations",
      classe: "amelioration",
      route: { ecran: "ameliorations" },
      actif: route.ecran === "ameliorations",
      compteur: aTraiter,
    });
  return (
    <nav className="onglets" aria-label="Marque-pages">
      {onglets.map((o) => (
        <button
          key={o.touche}
          type="button"
          className={`onglet ${o.classe}`}
          aria-current={o.actif ? "page" : undefined}
          onClick={() => aller(o.route)}
          title={`Touche ${o.touche}`}
        >
          {o.compteur ? (
            <span className="pastille" aria-label={`${o.compteur} à traiter`}>
              {o.compteur}
            </span>
          ) : null}
          <span className="lib">{o.libelle}</span>
          <kbd>{o.touche}</kbd>
        </button>
      ))}
    </nav>
  );
}
