// En version joueurs, aucun secret ne doit être rendu, sur aucune page, attributs compris.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { construireExemple } from "../core/exemple";
import { filtrerPourVue, fragmentReserve, texteFragment, versFragments, type Vue } from "../core/vue";
import { BarrePhrase } from "./composants/BarrePhrase";
import { MarquePages } from "./composants/MarquePages";
import { CarnetContexte, donneesPourVue, hashVersRoute, type EtatCarnet, type Route } from "./contexte";
import { PageAmeliorations } from "./pages/PageAmeliorations";
import { PageCartes } from "./pages/PageCartes";
import { PageEntite } from "./pages/PageEntite";
import { PageNouvelle } from "./pages/PageNouvelle";
import { PageSommaire } from "./pages/PageSommaire";
import { texteBrut } from "./pages/outils";

/** Liste écrite à la main : ce que les joueurs ne doivent jamais lire (relecture D1). */
const INTERDITS = [
  "receleuse", "recel", "contrebandi", "volé", "volent", "vole ses coupes", "cachée dans la cave", "cache dans sa cave", "Hache",
  "galerie", "Perspicacité", "DD 1", "jamais été fermée", "officiellement", "Fosse", "Écorceurs", "kobold", "Elle ment", "mentent",
  "secret", "homme de main", "acheteur", "doit 40 po", "Doit de l'argent", "Bandit", "27 (6d8)", "neutre", "péage, à contrecœur",
  "Améliorations", "bloqué", "alternative", "Alternative", "gnome des profondeurs", "Ce qu'elle veut", "Caché aux joueurs", "couches de lavis",
];

function rendre(vue: Vue, contenu = construireExemple()): Map<string, string> {
  const d = donneesPourVue(contenu, vue);
  const rien = () => {};
  const page = (route: Route, el: React.ReactNode) => {
    const etat: EtatCarnet = { ...d, route, aller: rien, basculerVue: rien, creerIci: rien, ouvrirMonde: rien };
    return renderToStaticMarkup(
      <CarnetContexte.Provider value={etat}>
        <MarquePages />
        {el}
        <BarrePhrase onEnvoi={rien} />
      </CarnetContexte.Provider>,
    ).replaceAll("&#x27;", "'");
  };
  const out = new Map<string, string>();
  out.set("sommaire", page({ ecran: "sommaire" }, <PageSommaire />));
  out.set("nouvelle", page({ ecran: "nouvelle" }, <PageNouvelle />));
  if (vue === "mj") out.set("ameliorations", page({ ecran: "ameliorations" }, <PageAmeliorations />));
  for (const e of d.entites.values()) {
    out.set(e.id, page({ ecran: "page", id: e.id }, <PageEntite entite={e} />));
    if (e.type === "carte") out.set(`cartes/${e.id}`, page({ ecran: "cartes", id: e.id }, <PageCartes id={e.id} />));
  }
  return out;
}

/** Tout ce qui est marqué mjSeul dans les données, relevé automatiquement. */
function marques(): string[] {
  const c = construireExemple();
  const t: string[] = [];
  for (const e of c.entites) {
    if (e.mjSeul) t.push(e.nom);
    for (const p of [e.donnees.resume ?? [], ...(e.donnees.texte ?? [])])
      for (const f of versFragments(p)) if (fragmentReserve(f)) t.push(...texteFragment(f).split(/\[\[[^\]]+\]\]/));
    for (const f of e.donnees.faits ?? []) if (f.mjSeul) t.push(f.valeur);
    for (const paire of (e.donnees.cache as string[][] | undefined) ?? []) t.push(...paire);
  }
  for (const l of c.liens) if (l.mjSeul) t.push(l.libelle, l.libelleInverse ?? "", l.detail ?? "");
  for (const x of c.cases) if (x.mjSeul) t.push(x.libelle, x.raison);
  return t.map((x) => texteBrut(x).trim()).filter((x) => x.length > 4);
}

describe("secrets en version joueurs", () => {
  it("aucune chaîne secrète dans le rendu de toutes les pages", () => {
    const pages = rendre("joueurs");
    expect(pages.size).toBeGreaterThan(15);
    const fuites: string[] = [];
    for (const [nom, html] of pages)
      for (const mot of [...INTERDITS, ...marques()]) if (html.includes(mot)) fuites.push(`${nom} : ${mot}`);
    expect(fuites).toEqual([]);
  });

  it("contrôle : ces chaînes sont bien rendues en version MJ", () => {
    const tout = [...rendre("mj").values()].join("\n");
    // « rencontre » et autres cases comprises : sinon la recherche ci-dessus ne prouverait rien
    expect(INTERDITS.filter((m) => !tout.includes(m))).toEqual([]);
    expect(marques().filter((m) => !tout.includes(m))).toEqual([]);
  });

  it("un champ inconnu ou une page réservée citée ne passe pas", () => {
    const c = construireExemple();
    c.entites[0]!.donnees.butCache = "SECRET-INCONNU";
    c.entites[0]!.donnees.texte = ["avant", "voir la [[hache-vieille-coupe|HACHE-CITEE]]"];
    const json = JSON.stringify(filtrerPourVue(c, "joueurs"));
    expect(json).not.toContain("SECRET-INCONNU");
    expect(json).not.toContain("HACHE-CITEE");
    expect(json).not.toContain("hache-vieille-coupe");
    expect(json).not.toContain("amel-");
  });
});

describe("adresses", () => {
  it("une adresse mal encodée ramène au sommaire", () => {
    expect(hashVersRoute("#/page/%E0")).toEqual({ ecran: "sommaire" });
    expect(hashVersRoute("#/cartes/%E0")).toEqual({ ecran: "cartes", id: undefined });
  });
});
