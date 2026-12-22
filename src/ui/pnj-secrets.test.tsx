// Version joueurs : 50 PNJ générés, toutes les pages rendues, aucun secret dans le HTML.
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { construireExemple } from "../core/exemple";
import { SOI } from "../core/monde";
import { fragmentReserve, texteFragment, versFragments, type ContenuMonde, type Vue } from "../core/vue";
import { genererPnj } from "../gen/pnj/rediger";
import { AtelierContexte, metiersPossibles, preparerApercu } from "./atelier";
import { MarquePages } from "./composants/MarquePages";
import { CarnetContexte, donneesPourVue, type Route } from "./contexte";
import { PageEntite } from "./pages/PageEntite";
import { PageNouvelle } from "./pages/PageNouvelle";
import { PageSommaire } from "./pages/PageSommaire";

const brut = (t: string) => t.replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1");
const PAGES = ["gue-sombre", "charbonniere-combe", "compagnie-charbon", "odile-varenne", "les-ecorces", "bois-vieille-coupe", "la-gaffe"];

/** 50 PNJ rangés dans l'exemple, et la liste de tout ce qui est réservé au MJ chez eux. */
function carnet(): { contenu: ContenuMonde; secrets: string[]; reserves: string[]; remplies: Set<string> } {
  const contenu: ContenuMonde = construireExemple();
  const mondeId = contenu.monde.id;
  const secrets: string[] = [];
  const reserves: string[] = [];
  const remplies = new Set<string>();
  for (let i = 0; i < 50; i++) {
    const cas = i % 4 === 3 ? contenu.cases.find((c) => c.type === "pnj" && c.mjSeul && c.source === "secret") : undefined;
    const graine = `joueurs/${i}`;
    const p = genererPnj({ contenu, graine, cas, page: cas ? undefined : PAGES[i % PAGES.length] });
    const id = `gen-${i}`;
    if (cas) {
      contenu.cases.splice(contenu.cases.indexOf(cas), 1);
      reserves.push(p.nom);
      remplies.add(cas.libelle).add(cas.raison);
    }
    const soi = (x: string) => (x === SOI ? id : x);
    contenu.entites.push({ id, mondeId, type: "pnj", nom: p.nom, donnees: p.donnees, creeSeance: 7, graine, folio: 100 + 2 * i, ...(cas ? { mjSeul: true } : {}) });
    contenu.liens.push(...p.liens.map((l) => ({ ...l, mondeId, de: soi(l.de), vers: soi(l.vers) })));
    contenu.cases.push(...p.cases.map((c) => ({ ...c, mondeId, surEntite: id })));
    contenu.monde.recents = [id, ...contenu.monde.recents].slice(0, 6);
    contenu.monde.pageOuverte = id;
    const d = p.donnees;
    for (const t of [d.resume!, ...d.texte!]) for (const f of versFragments(t)) if (fragmentReserve(f)) secrets.push(brut(texteFragment(f)));
    secrets.push(...d.faits!.filter((f) => f.mjSeul).map((f) => brut(f.valeur)));
    secrets.push(...[...d.apparence!.marques, ...d.apparence!.objets].flatMap((x) => (x.visible === "mj" ? [x.texte] : [`(${x.cause})`])));
    // Les liens de métier et de voisinage ne sont réservés que par la page qu'ils visent (« son voisin » n'est pas un secret).
    secrets.push(...p.liens.filter((l) => l.mjSeul && ["secret", "motivation", "role"].includes(l.source!)).flatMap((l) => [l.libelle, l.libelleInverse!]), ...p.cases.filter((c) => c.mjSeul).flatMap((c) => [c.libelle, c.raison]));
    secrets.push(d.stats!.nature, ...d.stats!.actions.map((a) => a.texte));
  }
  return { contenu, secrets: [...new Set(secrets.map((s) => s.trim()))].filter((s) => s.length > 4), reserves, remplies };
}

function rendre(contenu: ContenuMonde, vue: Vue): string[] {
  const d = donneesPourVue(contenu, vue);
  const rien = () => {};
  const atelier = { apercu: (o: object) => preparerApercu(contenu, vue, o), metiersPossibles: (o: object) => metiersPossibles(contenu, o), creerPnj: rien, creerPage: rien, regenerer: rien };
  const page = (route: Route, el: React.ReactNode) =>
    renderToStaticMarkup(
      <CarnetContexte.Provider value={{ ...d, route, aller: rien, basculerVue: rien, creerIci: rien, ouvrirMonde: rien }}>
        <AtelierContexte.Provider value={atelier}>
          <MarquePages />
          {el}
        </AtelierContexte.Provider>
      </CarnetContexte.Provider>,
    ).replaceAll("&#x27;", "'");
  return [
    page({ ecran: "sommaire" }, <PageSommaire />),
    page({ ecran: "nouvelle" }, <PageNouvelle />),
    ...[...d.entites.values()].map((e) => page({ ecran: "page", id: e.id }, <PageEntite entite={e} />)),
  ];
}

describe("50 PNJ générés, version joueurs", () => {
  const { contenu, secrets, reserves, remplies } = carnet();
  const joueurs = rendre(contenu, "joueurs").join("\n");
  const mj = rendre(contenu, "mj").join("\n").replace(/<[^>]+>/g, "");

  it("aucun secret dans le HTML, attributs compris", () => {
    expect(secrets.length).toBeGreaterThan(400);
    expect(reserves.length).toBeGreaterThan(5);
    expect([...secrets, ...reserves].filter((s) => joueurs.includes(s))).toEqual([]);
    expect(joueurs).not.toMatch(/Perspicacité|class="stats"|Ce qu'(il|elle) (cache|veut)|Son passé|PX\)/);
  });
  it("contrôle : tout cela est bien rendu en version MJ, et les PNJ publics existent pour les joueurs", () => {
    // Une case remplie a disparu du carnet : son libellé n'est plus nulle part.
    expect([...secrets, ...reserves].filter((s) => !mj.includes(s) && !remplies.has(s))).toEqual([]);
    const publics = contenu.entites.filter((e) => e.donnees.pnj && !e.mjSeul);
    expect(publics.length).toBeGreaterThan(30);
    expect(publics.filter((e) => !joueurs.includes(e.nom))).toEqual([]);
  });
  it("l'aperçu d'une page réservée ne montre rien aux joueurs", () => {
    const a = preparerApercu(contenu, "joueurs", { page: "hache-vieille-coupe" });
    expect(a.entite).toBeUndefined();
    expect(a.renvois).toEqual([]);
    const r = preparerApercu(contenu, "joueurs", { page: "gue-sombre", contraintes: { metier: "aubergiste" } });
    expect(r.refus!.message).not.toContain("Odile");
  });
});
