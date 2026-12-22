import { useLiveQuery } from "dexie-react-hooks";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { chargerExempleSiVide } from "../core/exemple";
import { annulerDernier, creerPageVide, ouvrirPage } from "../core/monde";
import { base } from "../core/stockage";
import type { CaseVide, Entite, TypeEntite } from "../core/types";
import { filtrerPourVue, type ContenuMonde, type Vue } from "../core/vue";
import { autre, creerPage, equiper, explorer, remplir, trouver, visiter, type Demande, type TypeGenere } from "../gen/actions";
import { creerPnj, regenererElement, type OptionsPnj } from "../gen/pnj/actions";
import { ContrainteImpossible } from "../gen/pnj/erreurs";
import { AtelierContexte, metiersPossibles, preparerApercu, preparerPage, type Atelier } from "./atelier";
import { Garde } from "./composants/Garde";
import { BarrePhrase } from "./composants/BarrePhrase";
import { MarquePages } from "./composants/MarquePages";
import { PleinEcran } from "./composants/PleinEcran";
import { CarnetContexte, donneesPourVue, hashVersRoute, repereDe, routeVersHash, type EtatCarnet, type Route } from "./contexte";
import { PageAmeliorations } from "./pages/PageAmeliorations";
import { PageCartes } from "./pages/PageCartes";
import { PageEntite } from "./pages/PageEntite";
import { PageNouvelle } from "./pages/PageNouvelle";
import { PageSommaire } from "./pages/PageSommaire";
import { DefsPortraits } from "./portraits/Portrait";
import { Filtres } from "./svg/Filtres";

const CLE_VUE = "generateurs-jdr/vue";
const CLE_MONDE = "generateurs-jdr/monde";
/** Temps mort après une création : la seconde frappe d'un double P ne crée pas une autre page. */
const REPOS_MS = 600;
/** Pages où P, L et R créent quelque chose même sans case vide. */
const ACCUEILLE: Partial<Record<TypeEntite, readonly TypeEntite[]>> = { pnj: ["lieu", "donjon", "faction"], lieu: ["lieu", "donjon"], rencontre: ["lieu", "donjon", "faction"] };
/** Touches qui remplissent la première case vide du type sur la page affichée. */
const TOUCHES_CASE: Record<string, TypeEntite> = { p: "pnj", l: "lieu", r: "rencontre" };

export function App() {
  const [mondeId, setMondeId] = useState<string>();
  const [adresse, setRoute] = useState<Route>(() => hashVersRoute(location.hash));
  const [vue, setVue] = useState<Vue>(() => (localStorage.getItem(CLE_VUE) === "mj" ? "mj" : "joueurs"));
  const [phrase, setPhrase] = useState<string>();
  /** Message bref (annulation, tirage refusé). */
  const [avis, setAvis] = useState<string>();
  /** Carte montrée aux joueurs en plein écran. */
  const [montree, setMontree] = useState<string>();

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

  // Une adresse neutre (#/r/…) désigne une page ou une carte que les joueurs ne connaissent pas.
  const route = useMemo((): Route => {
    if (adresse.ecran !== "repere") return adresse;
    if (!contenu) return { ecran: "sommaire" };
    const { graine } = contenu.monde;
    const est = (r: Route) => repereDe(r, graine) === adresse.cle;
    const page = contenu.entites.map((e): Route => ({ ecran: "page", id: e.id })).find(est);
    return page ?? contenu.entites.map((e): Route => ({ ecran: "cartes", id: `plan-${e.id}` })).find(est) ?? contenu.entites.map((e): Route => ({ ecran: "cartes", id: e.id })).find(est) ?? { ecran: "sommaire" };
  }, [adresse, contenu]);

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

  // Ce que les joueurs n'ont pas le droit d'ouvrir : page réservée, plan d'un donjon où personne n'est entré, améliorations.
  const cachee = useMemo(() => {
    if (!contenu) return false;
    if (route.ecran === "ameliorations") return true;
    if (!("id" in route) || !route.id) return false;
    const { id } = route;
    if (route.ecran === "page") return contenu.entites.some((e) => e.id === id) && !filtrerPourVue(contenu, "joueurs").entites.some((e) => e.id === id);
    try {
      return !donneesPourVue(contenu, "joueurs").cartes().some((c) => c.id === id);
    } catch {
      return true;
    }
  }, [contenu, route]);
  const routeInterdite = vue === "joueurs" && cachee;
  useEffect(() => {
    if (routeInterdite) {
      history.replaceState(null, "", "#/sommaire");
      setRoute({ ecran: "sommaire" });
    } else if (cachee && contenu && route.ecran !== "ameliorations") {
      // L'historique du navigateur se lit aussi devant les joueurs : l'adresse d'une page réservée ne dit rien.
      const neutre = routeVersHash({ ecran: "repere", cle: repereDe(route, contenu.monde.graine) });
      if (location.hash !== neutre) history.replaceState(null, "", neutre);
    }
  }, [cachee, contenu, route, routeInterdite]);

  const ouvrirMonde = useCallback((id: string) => {
    localStorage.setItem(CLE_MONDE, id);
    setMondeId(id);
  }, []);

  const basculerVue = useCallback(() => {
    setAvis(undefined);
    setPhrase(undefined); // la phrase du MJ ne reste pas à l'écran devant les joueurs
    setVue((v) => {
      const n = v === "mj" ? "joueurs" : "mj";
      localStorage.setItem(CLE_VUE, n);
      return n;
    });
  }, []);

  const creationEnCours = useRef(false);
  const repose = useRef(false);
  /** Un seul geste d'écriture à la fois. Après une création, un court repos avant la suivante ; les autres gestes n'attendent pas. */
  const ecrire = useCallback((geste: () => Promise<unknown>, repos = REPOS_MS) => {
    if (creationEnCours.current || (repos && repose.current)) return;
    creationEnCours.current = true;
    setAvis(undefined);
    void geste()
      .catch((e: unknown) => {
        if (!(e instanceof ContrainteImpossible)) console.error(e);
        setAvis(e instanceof ContrainteImpossible ? e.message : "Rien n'a été écrit : une erreur est survenue.");
      })
      .finally(() => {
        creationEnCours.current = false;
        if (!repos) return;
        repose.current = true;
        setTimeout(() => (repose.current = false), repos);
      });
  }, []);
  const ouvrir = useCallback((e: Entite | undefined) => e && aller({ ecran: "page", id: e.id }), [aller]);
  const creerIci = useCallback(
    (c: CaseVide) => ecrire(() => remplir(base, c).then(ouvrir)),
    [ecrire, ouvrir],
  );
  const creerPnjLibre = useCallback((o: OptionsPnj) => mondeId && ecrire(() => creerPnj(base, mondeId, o).then(ouvrir)), [ecrire, mondeId, ouvrir]);
  /** Rencontres, trésors et donjons sont réservés au MJ : on ne les crée pas devant les joueurs sans le dire. */
  const creerGenere = useCallback(
    (d: Demande) => {
      if (!mondeId) return;
      if (vue === "joueurs" && d.type !== "lieu") return setAvis("Cette page est réservée au MJ : passer en version MJ (V) pour la créer.");
      ecrire(() => creerPage(base, mondeId, d).then(ouvrir));
    },
    [ecrire, mondeId, ouvrir, vue],
  );
  const annuler = useCallback(() => {
    if (!mondeId) return;
    ecrire(async () => {
      const g = await annulerDernier(base, mondeId);
      // Le message ne nomme pas la page : elle peut être réservée au MJ.
      setAvis(!g ? "Rien à annuler." : g.retirer.entites.length ? "Dernière création annulée." : "Dernier geste annulé.");
      if (route.ecran === "page" && g?.retirer.entites.includes(route.id)) aller(g.retour ? { ecran: "page", id: g.retour } : { ecran: "sommaire" });
    }, 0);
  }, [aller, ecrire, mondeId, route]);
  useEffect(() => {
    if (!avis) return;
    const t = setTimeout(() => setAvis(undefined), 6000);
    return () => clearTimeout(t);
  }, [avis]);

  const atelier = useMemo<Atelier | null>(
    () =>
      contenu
        ? {
            apercu: (o) => preparerApercu(contenu, vue, o),
            metiersPossibles: (o) => metiersPossibles(contenu, o),
            creerPnj: creerPnjLibre,
            creerPage: (type, nom, page) =>
              ecrire(() =>
                creerPageVide(base, contenu.monde.id, type, nom, page && { a: page.id, nature: "attache", libelle: "page ajoutée", libelleInverse: `ajoutée depuis ${page.nom}` }).then(ouvrir),
              ),
            regenerer: (id, element) => ecrire(() => regenererElement(base, id, element), 0),
            generes: {
            apercuPage: (type, d) => preparerPage(contenu, vue, { type, ...d } as Demande),
            creerGenere: (type: TypeGenere, d) => creerGenere({ type, ...d } as Demande),
            autre: (id, element) =>
              ecrire(async () => {
                const vues = contenu.entites.find((e) => e.id === id)?.donnees.donjon?.explorees.length;
                await autre(base, id, element);
                if (element === "plan" && vues) setAvis("Nouveau plan : ce ne sont plus les mêmes salles. Marquer à nouveau celles que le groupe a vues.");
              }, 0),
            equiper: (id) => ecrire(() => equiper(base, id), 0),
            explorer: (id, salle) => ecrire(() => explorer(base, id, salle), 0),
            trouver: (id, passage) => ecrire(() => trouver(base, id, passage), 0),
            visiter: (id) => ecrire(() => visiter(base, id), 0),
            },
          }
        : null,
    [contenu, creerGenere, creerPnjLibre, ecrire, ouvrir, vue],
  );

  // Plein écran : toujours la version joueurs, quelle que soit la vue du MJ.
  const cartesJoueurs = useMemo(() => {
    try {
      return contenu && montree ? donneesPourVue(contenu, "joueurs").cartes() : [];
    } catch {
      return [];
    }
  }, [contenu, montree]);
  const carteMontree = montree ? cartesJoueurs.find((c) => c.id === montree) : undefined;
  const montrer = useCallback(
    (id?: string) => {
      if (!donnees || !contenu) return;
      const cible = id ?? (route.ecran === "page" ? donnees.cartes().find((c) => c.donjon === route.id || c.page === route.id)?.id : route.ecran === "cartes" ? (donnees.cartes().find((c) => c.id === route.id) ?? donnees.cartes()[0])?.id : undefined);
      if (!cible) return;
      let prete = false;
      try {
        prete = !!donneesPourVue(contenu, "joueurs").cartes().find((c) => c.id === cible)?.dessiner;
      } catch {
        return setAvis("Cette carte ne peut pas être montrée pour l'instant.");
      }
      if (prete) setMontree(cible);
      else setAvis("Rien à montrer : marquer d'abord une salle explorée.");
    },
    [contenu, donnees, route],
  );
  const fermerCarte = useCallback(() => setMontree(undefined), []);

  // Raccourcis clavier : 1 à 5, /, V, Échap, et P / L / R pour la première case vide.
  useEffect(() => {
    const ecrans: Route[] = [{ ecran: "sommaire" }, { ecran: "cartes" }, { ecran: "sommaire" }, { ecran: "nouvelle" }, { ecran: "ameliorations" }];
    const surTouche = (e: KeyboardEvent) => {
      if (montree) {
        // Devant les joueurs, seules les deux touches de sortie répondent.
        if (e.key === "Escape" || (e.key.toLowerCase() === "m" && !e.repeat)) fermerCarte();
        return;
      }
      if (e.key === "Escape") {
        setPhrase(undefined);
        (document.activeElement as HTMLElement | null)?.blur();
        return;
      }
      if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "z") {
        // Dans un champ, Ctrl+Z reste celui du texte.
        if ((e.target as HTMLElement).closest("input, textarea")) return;
        e.preventDefault();
        if (!e.repeat) annuler();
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
      if (k === "m") {
        montrer();
        return;
      }
      const type = TOUCHES_CASE[k];
      if (type && donnees) {
        const { monde, cases } = donnees;
        const surPage = route.ecran === "page" ? route.id : route.ecran === "sommaire" ? monde.lieuDuGroupe : undefined;
        const c = cases.find((x) => x.surEntite === surPage && x.type === type);
        if (c) creerIci(c);
        else if (surPage && ACCUEILLE[type]!.includes(donnees.entites.get(surPage)?.type ?? "pnj")) {
          if (type === "pnj") creerPnjLibre({ page: surPage });
          else creerGenere({ type: type as TypeGenere, page: surPage });
        }
      }
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  }, [aller, annuler, basculerVue, creerGenere, creerIci, creerPnjLibre, donnees, fermerCarte, montree, montrer, route, vue]);

  if (!donnees || routeInterdite) {
    return <div className="chargement">Ouverture du carnet…</div>;
  }

  // La carte seule : le carnet du MJ n'est plus dans la page pendant ce temps.
  if (carteMontree?.dessiner)
    return (
      <>
        <Filtres />
        <Garde cle={carteMontree} vue="joueurs" quoi="carte">
          <PleinEcran dessiner={carteMontree.dessiner} titre={carteMontree.titre} fermer={fermerCarte} />
        </Garde>
      </>
    );

  const etat: EtatCarnet = { ...donnees, route, aller, basculerVue, creerIci, ouvrirMonde, montrer };
  const entite = route.ecran === "page" ? donnees.entites.get(route.id) : undefined;

  return (
    <CarnetContexte.Provider value={etat}>
      <AtelierContexte.Provider value={atelier}>
      <Filtres />
      <DefsPortraits />
      <main className={`carnet vue-${vue}`}>
        <MarquePages />
        <div className="ecran" key={routeVersHash(route)}>
          <Garde cle={donnees} vue={vue} quoi="page" sortie={<a href="#/sommaire">Retour au sommaire</a>}>
          {route.ecran === "sommaire" && <PageSommaire />}
          {route.ecran === "cartes" && <PageCartes id={route.id} />}
          {route.ecran === "page" && (entite ? <PageEntite entite={entite} /> : <PageSommaire />)}
          {route.ecran === "nouvelle" && <PageNouvelle />}
          {route.ecran === "ameliorations" && <PageAmeliorations />}
          </Garde>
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
          {phrase ? "Phrase notée : l'analyse arrive au lot D4." : (avis ?? "")}
        </div>
        {avis && (
          <div className="avis" aria-hidden="true">
            {avis}
          </div>
        )}
        <BarrePhrase
          onEnvoi={(t) => {
            setPhrase(t);
            // Emplacement du lot D4 : analyser la phrase, ranger le résultat, noter les blocages.
          }}
        />
      </main>
      </AtelierContexte.Provider>
    </CarnetContexte.Provider>
  );
}
