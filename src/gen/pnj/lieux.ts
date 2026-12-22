// Lecture du carnet : genre d'un lieu, étiquettes (eau, bois, charbon…), lieux voisins, factions, habitants.
// Les pages n'ont pas de champ « genre » : on le déduit du nom puis du résumé, pour marcher aussi sur les pages écrites à la main.
import { PEUPLES, type IdPeuple } from "../../core/pnj";
import type { Entite, Lien } from "../../core/types";
import { texteFragment, versFragments, type ContenuMonde } from "../../core/vue";

export const GENRES_LIEU = [
  "ville", "bourg", "hameau", "auberge", "taverne", "boutique", "temple", "ferme", "moulin", "forge",
  "foret", "lande", "mine", "ruine", "camp", "chateau", "tour",
] as const;
export type GenreLieu = (typeof GENRES_LIEU)[number];

/** Comment on nomme ce genre de lieu dans une explication. */
export const LIBELLE_GENRE: Record<GenreLieu, string> = {
  ville: "une ville", bourg: "un bourg", hameau: "un hameau", auberge: "une auberge", taverne: "une taverne", boutique: "une boutique",
  temple: "un temple", ferme: "une ferme", moulin: "un moulin", forge: "une forge", foret: "une forêt", lande: "une lande", mine: "une mine",
  ruine: "une ruine", camp: "un camp", chateau: "un château", tour: "une tour",
};

/** Lieux où l'on habite. */
export const HABITES: readonly GenreLieu[] = ["ville", "bourg", "hameau"];

const MOTS_GENRE: [GenreLieu, RegExp][] = [
  ["auberge", /\bauberge\b/],
  ["taverne", /\b(taverne|cabaret|estaminet)\b/],
  ["moulin", /\bmoulin\b/],
  ["forge", /\bforge\b/],
  ["boutique", /\b(boutique|echoppe|comptoir|magasin|atelier)\b/],
  ["temple", /\b(temple|chapelle|abbaye|monastere|sanctuaire|prieure)\b/],
  ["ferme", /\b(ferme|metairie|verger)\b/],
  ["mine", /\b(mine|charbonniere|carriere|filon)\b/],
  ["chateau", /\b(chateau|manoir|donjon seigneurial|fort|forteresse|citadelle|caserne)\b/],
  ["tour", /\b(tour|observatoire)\b/],
  ["ruine", /\b(ruines?|crypte|tombeau|grotte|caverne)\b/],
  ["camp", /\b(camp|campement|bivouac)\b/],
  ["ville", /\b(ville|cite|capitale)\b/],
  ["bourg", /\b(bourg|bourgade|village|port)\b/],
  ["hameau", /\b(hameau|lieu-dit)\b/],
  ["foret", /\b(foret|bois|taillis|futaie)\b/],
  ["lande", /\b(lande|marais|plaine|route|col|vallee)\b/],
];

const simple = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").toLowerCase();

/** Tout le texte d'une page, sans les renvois. */
export function texteDe(e: Entite): string {
  const f = [e.donnees.resume ?? [], ...(e.donnees.texte ?? [])].flatMap((t) => versFragments(t).map(texteFragment));
  const faits = (e.donnees.faits ?? []).map((x) => `${x.libelle} ${x.valeur}`);
  return [...f, ...faits].join(" ").replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1");
}

function chercher(texte: string): GenreLieu | undefined {
  const t = simple(texte);
  let mieux: { g: GenreLieu; i: number } | undefined;
  for (const [g, r] of MOTS_GENRE) {
    const i = t.search(r);
    if (i >= 0 && (!mieux || i < mieux.i)) mieux = { g, i };
  }
  return mieux?.g;
}

/** Genre d'un lieu, d'après son nom puis le début de son résumé. undefined si rien ne le dit. */
export function genreLieu(e: Entite): GenreLieu | undefined {
  // « Gué-Sombre » ou « Pont-Brûlé » : un nom propre composé ne dit rien de sûr, le résumé passe avant.
  const resume = e.donnees.resume ? versFragments(e.donnees.resume).map(texteFragment).join("").replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1") : "";
  const g = chercher(e.nom) ?? chercher(resume.split(/(?<=\.)\s/)[0] ?? "");
  return g ?? (e.type === "donjon" ? "ruine" : undefined);
}

const ETIQUETTES: [string, RegExp][] = [
  ["eau", /\b(riviere|fleuve|quai|bac|gue|port|bateliers?|passeurs?|lac|mer|peche|berges?)\b/],
  ["bois", /\b(bois|forets?|bucherons?|coupes?|chenes?|scierie)\b/],
  ["charbon", /\b(charbon|charbonniers?|charbonniere|brulees?|brule)\b/],
  ["cuir", /\b(tanneurs?|tannerie|cuir)\b/],
  ["peage", /\b(peage|octroi|douane)\b/],
  ["lande", /\b(landes?|troupeaux?|moutons?|bergers?|paturages?)\b/],
  ["mine", /\b(mines?|mineurs?|filon|galerie|charbonniere)\b/],
];
const LIEU_SEULEMENT = new Set(["eau", "cuir", "peage"]);

function etiquettesTexte(texte: string): string[] {
  const t = simple(texte);
  return ETIQUETTES.filter(([, r]) => r.test(t)).map(([e]) => e);
}

const comparer = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0);

/** Liens qui disent où quelqu'un vit ou travaille (les autres disent ce qu'il y cherche). */
const HABITER = new Set(["vit-a", "travaille-a", "tient"]);

/** Vue du carnet utile aux générateurs, calculée une fois par génération. */
export class Carte {
  readonly pages: Map<string, Entite>;
  readonly contenu: ContenuMonde;
  readonly lieux: Entite[];
  readonly factions: Entite[];
  readonly pnjs: Entite[];
  private readonly liensDe = new Map<string, Lien[]>();

  constructor(lu: ContenuMonde) {
    // La base rend les pages triées par identifiant, qui est tiré au hasard : on reprend l'ordre du carnet.
    const entites = [...lu.entites].sort((x, y) => x.folio - y.folio || comparer(x.graine, y.graine));
    const rang = new Map(entites.map((e, i) => [e.id, i]));
    const cle = (l: Lien) => `${l.nature}|${l.libelle}|${l.source ?? ""}|${l.detail ?? ""}`;
    const liens = [...lu.liens].sort((x, y) => (rang.get(x.de) ?? -1) - (rang.get(y.de) ?? -1) || (rang.get(x.vers) ?? -1) - (rang.get(y.vers) ?? -1) || comparer(cle(x), cle(y)));
    const contenu = { ...lu, entites, liens };
    this.contenu = contenu;
    this.pages = new Map(contenu.entites.map((e) => [e.id, e]));
    this.lieux = contenu.entites.filter((e) => e.type === "lieu" || e.type === "donjon");
    this.factions = contenu.entites.filter((e) => e.type === "faction");
    this.pnjs = contenu.entites.filter((e) => e.type === "pnj" && !e.donnees.vide);
    for (const l of contenu.liens)
      for (const id of [l.de, l.vers]) {
        const s = this.liensDe.get(id);
        if (s) s.push(l);
        else this.liensDe.set(id, [l]);
      }
  }

  liens(id: string): Lien[] {
    return this.liensDe.get(id) ?? [];
  }

  /** Lieux rangés dans celui-ci (« l'Auberge du Bac, au bout du quai »). */
  sousLieux(id: string): Entite[] {
    return this.liens(id)
      .filter((l) => l.nature === "se-trouve-a" && l.vers === id)
      .map((l) => this.pages.get(l.de))
      .filter((e): e is Entite => !!e && e.type === "lieu" && !e.donnees.vide);
  }

  parent(id: string): Entite | undefined {
    const l = this.liens(id).find((x) => x.nature === "se-trouve-a" && x.de === id);
    const p = l && this.pages.get(l.vers);
    return p?.type === "lieu" ? p : undefined;
  }

  genre(e: Entite): GenreLieu {
    const parent = this.parent(e.id);
    // Une page encore vide prend le genre du lieu où elle est rangée.
    return genreLieu(e) ?? (parent && genreLieu(parent)) ?? "bourg";
  }

  etiquettes(e: Entite): Set<string> {
    const parent = this.parent(e.id);
    const locales = etiquettesTexte([e.nom, texteDe(e), parent ? `${parent.nom} ${texteDe(parent)}` : ""].join(" "));
    // La région ne prête que ses paysages : une rivière ou un péage se vérifie sur place.
    const region = etiquettesTexte(this.contenu.monde.description ?? "").filter((x) => !LIEU_SEULEMENT.has(x));
    return new Set([...locales, ...region]);
  }

  /** Habitants d'un lieu et de ses sous-lieux. */
  habitants(id: string): Entite[] {
    const zone = new Set([id, ...this.sousLieux(id).map((e) => e.id)]);
    const parent = this.parent(id);
    if (parent) zone.add(parent.id);
    return this.pnjs.filter((p) => this.liens(p.id).some((l) => HABITER.has(l.nature) && l.de === p.id && zone.has(l.vers)));
  }

  /** Bourg ou lieu d'attache d'un PNJ : là où il vit, sinon là où il travaille. */
  lieuDe(pnj: Entite): Entite | undefined {
    const l = this.liens(pnj.id).filter((x) => x.de === pnj.id && this.pages.get(x.vers)?.type.match(/^(lieu|donjon)$/));
    const choisi = l.find((x) => x.nature === "vit-a") ?? l.find((x) => x.nature === "travaille-a" || x.nature === "tient") ?? l[0];
    return choisi && this.pages.get(choisi.vers);
  }

  /** Le patron d'un lieu, s'il est dans le carnet. */
  patron(lieuId: string): Entite | undefined {
    const l = this.liens(lieuId).find((x) => x.nature === "tient" && x.vers === lieuId);
    return l && this.pages.get(l.de);
  }

  /** Domaines d'une faction (« charbon », « bois », « péage »). */
  domaines(faction: Entite): Set<string> {
    return new Set(etiquettesTexte(`${faction.nom} ${texteDe(faction)}`));
  }

  /** Peuple d'un PNJ, généré ou écrit à la main. */
  peuplePnj(e: Entite): IdPeuple | undefined {
    if (e.donnees.pnj) return e.donnees.pnj.peuple;
    const t = simple(texteDe(e)).slice(0, 60);
    return PEUPLES.find((p) => new RegExp(`\\b${simple(p)}e?\\b`).test(t) || (p === "nain" && /\bnaine\b/.test(t)));
  }

  /** Genre d'un PNJ écrit à la main, d'après le début de son résumé. */
  genrePnj(e: Entite): "f" | "m" {
    if (e.donnees.pnj) return e.donnees.pnj.genre;
    return /^\s*(humaine|naine|halfeline|svirfnebline|elle|une)\b/i.test(texteDe(e)) ? "f" : "m";
  }
}
