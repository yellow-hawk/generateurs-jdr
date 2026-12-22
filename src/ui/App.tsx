import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useMemo, useState } from "react";
import { chargerExempleSiVide } from "../core/exemple";
import { ouvrirPage, remplirCase } from "../core/monde";
import { base } from "../core/stockage";
import type { CaseVide, TypeEntite } from "../core/types";
import { BarrePhrase } from "./composants/BarrePhrase";
import { MarquePages } from "./composants/MarquePages";
import { CarnetContexte, hashVersRoute, routeVersHash, type EtatCarnet, type Route, type Vue } from "./contexte";
import { PageAmeliorations } from "./pages/PageAmeliorations";
import { PageCartes } from "./pages/PageCartes";
import { PageEntite } from "./pages/PageEntite";
import { PageNouvelle } from "./pages/PageNouvelle";
import { PageSommaire } from "./pages/PageSommaire";
import { Filtres } from "./svg/Filtres";

const CLE_VUE = "generateurs-jdr/vue";
/** Touches qui remplissent la première case vide du type sur la page affichée. */
const TOUCHES_CASE: Record<string, TypeEntite> = { p: "pnj", l: "lieu", r: "rencontre" };

export function App() {
  const [mondeId, setMondeId] = useState<string>();
  const [route, setRoute] = useState<Route>(() => hashVersRoute(location.hash));
  const [vue, setVue] = useState<Vue>(() => (localStorage.getItem(CLE_VUE) === "mj" ? "mj" : "joueurs"));
  const [phrase, setPhrase] = useState<string>();

  useEffect(() => {
    void chargerExempleSiVide(base).then(setMondeId);
  }, []);

  // L'adresse (#/page/…) est la source de la route : Précédent et rechargement marchent.
  useEffect(() => {
    const surHash = () => setRoute(hashVersRoute(location.hash));
    window.addEventListener("hashchange", surHash);
    return () => window.removeEventListener("hashchange", surHash);
  }, []);

  const monde = useLiveQuery(() => (mondeId ? base.mondes.get(mondeId) : undefined), [mondeId]);
  const entites = useLiveQuery(() => (mondeId ? base.entites.where("mondeId").equals(mondeId).toArray() : []), [mondeId]);
  const liens = useLiveQuery(() => (mondeId ? base.liens.where("mondeId").equals(mondeId).toArray() : []), [mondeId]);
  const cases = useLiveQuery(() => (mondeId ? base.cases.where("mondeId").equals(mondeId).toArray() : []), [mondeId]);
  const parId = useMemo(() => new Map((entites ?? []).map((e) => [e.id, e])), [entites]);

  // Ouvrir une page d'entité la note comme « page ouverte » (marque-page 3).
  const idOuvert = route.ecran === "page" ? route.id : undefined;
  useEffect(() => {
    if (mondeId && idOuvert && parId.has(idOuvert)) void ouvrirPage(base, mondeId, idOuvert);
  }, [mondeId, idOuvert, parId]);

  const aller = useCallback((r: Route) => {
    setPhrase(undefined);
    const h = routeVersHash(r);
    if (location.hash !== h) location.hash = h;
    else setRoute(r);
  }, []);

  const basculerVue = useCallback(() => {
    setVue((v) => {
      const n = v === "mj" ? "joueurs" : "mj";
      localStorage.setItem(CLE_VUE, n);
      return n;
    });
  }, []);

  const creerIci = useCallback(
    (c: CaseVide) => {
      void remplirCase(base, c).then((e) => aller({ ecran: "page", id: e.id }));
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
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if ((e.target as HTMLElement).closest("input, select, textarea")) return;
      if (e.key === "/") {
        e.preventDefault();
        document.getElementById("phrase")?.focus();
        return;
      }
      if (e.key >= "1" && e.key <= "5") {
        const i = Number(e.key) - 1;
        if (i === 2) {
          const ouverte = monde?.pageOuverte;
          if (ouverte) aller({ ecran: "page", id: ouverte });
        } else aller(ecrans[i]!);
        return;
      }
      const k = e.key.toLowerCase();
      if (k === "v") {
        basculerVue();
        return;
      }
      const type = TOUCHES_CASE[k];
      if (type && monde && cases) {
        const surPage = route.ecran === "page" ? route.id : route.ecran === "sommaire" ? monde.lieuDuGroupe : undefined;
        const c = cases.find((x) => x.surEntite === surPage && x.type === type);
        if (c) creerIci(c);
      }
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [aller, basculerVue, creerIci, monde, cases, route]);

  if (!monde || !entites || !liens || !cases) {
    return <div className="chargement">Ouverture du carnet…</div>;
  }

  const etat: EtatCarnet = { monde, entites: parId, liens, cases, vue, route, aller, basculerVue, creerIci };
  const entite = route.ecran === "page" ? parId.get(route.id) : undefined;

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
