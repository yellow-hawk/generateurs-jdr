import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chargerExempleSiVide } from "../core/exemple";
import { ouvrirPage, remplirCase } from "../core/monde";
import { base } from "../core/stockage";
import type { CaseVide, TypeEntite } from "../core/types";
import type { ContenuMonde, Vue } from "../core/vue";
import { BarrePhrase } from "./composants/BarrePhrase";
import { MarquePages } from "./composants/MarquePages";
import { CarnetContexte, donneesPourVue, hashVersRoute, routeVersHash, type EtatCarnet, type Route } from "./contexte";
import { PageAmeliorations } from "./pages/PageAmeliorations";
import { PageCartes } from "./pages/PageCartes";
import { PageEntite } from "./pages/PageEntite";
import { PageNouvelle } from "./pages/PageNouvelle";
import { PageSommaire } from "./pages/PageSommaire";
import { Filtres } from "./svg/Filtres";

const CLE_VUE = "generateurs-jdr/vue";
const CLE_MONDE = "generateurs-jdr/monde";
/** Touches qui remplissent la première case vide du type sur la page affichée. */
const TOUCHES_CASE: Record<string, TypeEntite> = { p: "pnj", l: "lieu", r: "rencontre" };

export function App() {
  const [mondeId, setMondeId] = useState<string>();
  const [route, setRoute] = useState<Route>(() => hashVersRoute(location.hash));
  const [vue, setVue] = useState<Vue>(() => (localStorage.getItem(CLE_VUE) === "mj" ? "mj" : "joueurs"));
  const [phrase, setPhrase] = useState<string>();

  useEffect(() => {
    void chargerExempleSiVide(base).then(async (premier) => {
      // Rouvrir le dernier monde affiché, s'il existe toujours.
      const dernier = localStorage.getItem(CLE_MONDE);
      setMondeId(dernier && (await base.mondes.get(dernier)) ? dernier : premier);
    });
  }, []);

  // L'adresse (#/page/…) est la source de la route : Précédent et rechargement marchent.
  useEffect(() => {
    const surHash = () => setRoute(hashVersRoute(location.hash));
    window.addEventListener("hashchange", surHash);
    return () => window.removeEventListener("hashchange", surHash);
  }, []);

  // Une seule lecture : monde, pages, liens et cases viennent toujours du même instant.
  const contenu = useLiveQuery(async (): Promise<ContenuMonde | undefined> => {
    if (!mondeId) return undefined;
    return base.transaction("r", [base.mondes, base.entites, base.liens, base.cases], async () => {
      const m = await base.mondes.get(mondeId);
      if (!m) return undefined;
      const [entites, liens, cases] = await Promise.all([
        base.entites.where("mondeId").equals(mondeId).toArray(),
        base.liens.where("mondeId").equals(mondeId).toArray(),
        base.cases.where("mondeId").equals(mondeId).toArray(),
      ]);
      return { monde: m, entites, liens, cases };
    });
  }, [mondeId]);
  const donnees = useMemo(() => (contenu ? donneesPourVue(contenu, vue) : undefined), [contenu, vue]);

  // Ouvrir une page d'entité la note comme « page ouverte » (marque-page 3).
  const idOuvert = route.ecran === "page" ? route.id : undefined;
  useEffect(() => {
    if (donnees && idOuvert && donnees.entites.has(idOuvert)) void ouvrirPage(base, donnees.monde.id, idOuvert);
  }, [donnees, idOuvert]);

  const aller = useCallback((r: Route) => {
    setPhrase(undefined);
    setRoute(r);
    const h = routeVersHash(r);
    if (location.hash !== h) location.hash = h;
  }, []);

  // En version joueurs, une page réservée au MJ ne s'ouvre pas, même par l'adresse : retour au sommaire.
  const idRoute = "id" in route ? route.id : undefined;
  const routeInterdite =
    vue === "joueurs" &&
    (route.ecran === "ameliorations" ||
      (!!idRoute && !!contenu && !!donnees && !donnees.entites.has(idRoute) && contenu.entites.some((e) => e.id === idRoute)));
  useEffect(() => {
    if (!routeInterdite) return;
    history.replaceState(null, "", "#/sommaire");
    setRoute({ ecran: "sommaire" });
  }, [routeInterdite]);

  const ouvrirMonde = useCallback((id: string) => {
    localStorage.setItem(CLE_MONDE, id);
    setMondeId(id);
  }, []);

  const basculerVue = useCallback(() => {
    setPhrase(undefined); // la phrase du MJ ne reste pas à l'écran devant les joueurs
    setVue((v) => {
      const n = v === "mj" ? "joueurs" : "mj";
      localStorage.setItem(CLE_VUE, n);
      return n;
    });
  }, []);

  const creationEnCours = useRef(false);
  const creerIci = useCallback(
    (c: CaseVide) => {
      if (creationEnCours.current) return;
      creationEnCours.current = true;
      void remplirCase(base, c.id)
        .then((e) => e && aller({ ecran: "page", id: e.id }))
        .finally(() => {
          creationEnCours.current = false;
        });
    },
    [aller],
  );

  // Raccourcis clavier : 1 à 5, /, V, Échap, et P / L / R pour la première case vide.
  useEffect(() => {
    const ecrans: Route[] = [{ ecran: "sommaire" }, { ecran: "cartes" }, { ecran: "sommaire" }, { ecran: "nouvelle" }, { ecran: "ameliorations" }];
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setPhrase(undefined);
        (document.activeElement as HTMLElement | null)?.blur();
        return;
      }
      // e.repeat : une touche maintenue ne compte qu'une fois.
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input, select, textarea")) return;
      if (e.key === "/") {
        e.preventDefault();
        document.getElementById("phrase")?.focus();
        return;
      }
      if (e.key >= "1" && e.key <= "5") {
        const i = Number(e.key) - 1;
        if (i === 2) {
          const ouverte = donnees?.monde.pageOuverte;
          if (ouverte) aller({ ecran: "page", id: ouverte });
        } else if (i !== 4 || vue === "mj") aller(ecrans[i]!);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === "v") {
        basculerVue();
        return;
      }
      const type = TOUCHES_CASE[k];
      if (type && donnees) {
        const { monde, cases } = donnees;
        const surPage = route.ecran === "page" ? route.id : route.ecran === "sommaire" ? monde.lieuDuGroupe : undefined;
        const c = cases.find((x) => x.surEntite === surPage && x.type === type);
        if (c) creerIci(c);
      }
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [aller, basculerVue, creerIci, donnees, route, vue]);

  if (!donnees || routeInterdite) {
    return <div className="chargement">Ouverture du carnet…</div>;
  }

  const etat: EtatCarnet = { ...donnees, route, aller, basculerVue, creerIci, ouvrirMonde };
  const entite = route.ecran === "page" ? donnees.entites.get(route.id) : undefined;

  return (
    <CarnetContexte.Provider value={etat}>
      <Filtres />
      <main className={`carnet vue-${vue}`}>
        <MarquePages />
        <div className="ecran" key={routeVersHash(route)}>
          {route.ecran === "sommaire" && <PageSommaire />}
          {route.ecran === "cartes" && <PageCartes id={route.id} />}
          {route.ecran === "page" && (entite ? <PageEntite entite={entite} /> : <PageSommaire />)}
          {route.ecran === "nouvelle" && <PageNouvelle />}
          {route.ecran === "ameliorations" && <PageAmeliorations />}
        </div>
        {phrase && (
          <div className="feuillet" role="dialog" aria-label="Phrase notée">
            <div className="tape">« {phrase} »</div>
            <h2>Phrase notée</h2>
            <p>L'analyse de la phrase et le rangement au bon endroit arrivent au lot D4. Rien n'a été ajouté au carnet.</p>
            <div className="actions">
              <button type="button" onClick={() => setPhrase(undefined)}>
                Fermer <kbd>Échap</kbd>
              </button>
            </div>
          </div>
        )}
        <div className="annonce" aria-live="polite">
          {phrase ? "Phrase notée : l'analyse arrive au lot D4." : ""}
        </div>
        <BarrePhrase
          onEnvoi={(t) => {
            setPhrase(t);
            // Emplacement du lot D4 : analyser la phrase, ranger le résultat, noter les blocages.
          }}
        />
      </main>
    </CarnetContexte.Provider>
  );
}
