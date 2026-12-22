// Lieu : une boutique, une auberge, un temple, un hameau. Court, pour servir en partie : ce qu'on voit, ce qui le distingue, ce qui ne va pas.
import { creerAlea } from "../../core/alea";
import type { ChoixLieu } from "../../core/genere";
import { SOI, type Redaction } from "../../core/monde";
import type { CaseVide, DonneesEntite } from "../../core/types";
import type { ContenuMonde } from "../../core/vue";
import { capitale, cleDe, peser } from "../commun";
import { avec, citer } from "../francais";
import { genererNomLieu, nomsPris } from "../noms/noms";
import { ContrainteImpossible } from "../pnj/erreurs";
import { Carte, HABITES, LIBELLE_GENRE, type GenreLieu } from "../pnj/lieux";
import type { Regle } from "../regles";

export type ContraintesLieu = ChoixLieu["contraintes"];
export const GENRES_CREES = ["auberge", "taverne", "boutique", "temple", "forge", "moulin", "ferme", "hameau", "foret", "lande", "tour"] as const satisfies readonly GenreLieu[];
type Genre = (typeof GENRES_CREES)[number];

interface Fiche {
  /** Dans un bourg, ou à l'écart. */
  dans: boolean;
  resume: string;
  vues: string[];
  details: string[];
  problemes: string[];
  /** Métier de qui le tient, et comment l'annoncer. */
  patron?: [metier: string, libelle: string];
  poids: number;
}
const F: Record<Genre, Fiche> = {
  auberge: {
    dans: true, poids: 3, resume: "Auberge", patron: ["aubergiste", "Qui tient l'auberge"],
    vues: ["Deux étages de bois penchés l'un vers l'autre, une lampe toujours allumée. Ça sent la soupe et le linge humide.", "Une cour pavée, une pompe, six chambres sous le toit. L'escalier annonce chaque pas.", "Une salle basse, des tables cirées, un chat sur chaque banc. On y parle plus bas qu'ailleurs."],
    details: ["Une chambre reste fermée, payée d'avance jusqu'au printemps", "Le menu est gravé au mur depuis trente ans, et n'a pas changé", "On y paie avec des histoires, le soir du marché", "Le livre des voyageurs remonte à quatre générations"],
    problemes: ["Des clients disparaissent avant de payer, toujours de la même chambre", "Quelqu'un ouvre les sacs la nuit, et ne prend rien", "La cave communique avec celle du voisin, qui n'en sait rien"],
  },
  taverne: {
    dans: true, poids: 2.5, resume: "Taverne", patron: ["tavernier", "Qui tient la taverne"],
    vues: ["Trois marches à descendre, un plafond noir de fumée, des tonneaux en guise de tables.", "Une salle longue et étroite : pour sortir, il faut déranger tout le monde.", "Un comptoir fait d'une coque de barque retournée, des chaises qui ne vont pas ensemble."],
    details: ["On y joue aux osselets, et le perdant chante", "Une ardoise compte les dettes de tout le quartier, à la vue de tous", "La bière est mauvaise et le ragoût excellent", "Un vieux tient les paris sur tout, même sur la pluie"],
    problemes: ["Le vin est coupé avec autre chose que de l'eau", "Un homme paie à boire à tout le monde depuis trois jours, et pose des questions", "Les perdants d'une table ne rentrent pas toujours chez eux"],
  },
  boutique: {
    dans: true, poids: 3, resume: "Boutique", patron: ["epicier", "Qui tient la boutique"],
    vues: ["Des bocaux jusqu'au plafond, une échelle sur rail, une clochette fêlée.", "Une vitrine poussiéreuse, et derrière, tout est rangé au doigt près.", "Des cordes, des clous, du fromage et des chapeaux, sur les mêmes étagères."],
    details: ["Les prix montent quand on a l'air pressé", "On y rachète tout, sans demander d'où ça vient", "Un tiroir porte l'étiquette « ne pas vendre »", "Les commandes de la ville arrivent le mardi, sauf quand la route est coupée"],
    problemes: ["Une livraison sur deux n'arrive plus", "Un objet rapporté hier appartient à quelqu'un qu'on a enterré", "La balance est fausse, et le voisin l'a remarqué"],
  },
  temple: {
    dans: true, poids: 1.5, resume: "Temple", patron: ["pretre", "Qui dit l'office"],
    vues: ["Une seule salle, blanchie à la chaux, une lampe qui ne s'éteint pas.", "Des ex-voto couvrent les murs : bateaux, mains, clés de maisons brûlées.", "Un toit de lauzes, trois bancs, une cloche fêlée qu'on n'ose pas refondre."],
    details: ["La cloche sonne seule les jours de grand vent", "On y laisse ses armes dans un tonneau de sable", "La porte reste ouverte la nuit, c'est la règle", "Un registre garde le nom de tous les morts, y compris ceux sans corps"],
    problemes: ["Le tronc se vide sans être forcé", "Un inconnu dort sous l'autel depuis une semaine", "La relique n'est pas la bonne, et un pèlerin va s'en rendre compte"],
  },
  forge: {
    dans: true, poids: 1.2, resume: "Forge", patron: ["forgeron", "Qui tient la forge"],
    vues: ["Un auvent noir, une enclume usée en creux, des étincelles jusque dans la rue.", "On l'entend avant de la voir : trois coups, une pause, trois coups."],
    details: ["Le feu n'a pas été éteint depuis onze ans", "Les fers sont marqués d'une petite étoile, partout dans la région", "On y répare les armes sans poser de question, mais on les note"],
    problemes: ["Quelqu'un a commandé trente fers de lance, et paie comptant", "Le bon fer ne vient plus, et les derniers outils cassent"],
  },
  moulin: {
    dans: false, poids: 1, resume: "Moulin", patron: ["meunier", "Qui tient le moulin"],
    vues: ["Une roue moussue, un bief trop plein, de la farine jusque sur les orties.", "Un moulin de pierre, plus grand que toutes les maisons du bourg."],
    details: ["La meule vient d'un ancien autel, on voit encore les lettres", "On y attend son tour des heures, c'est là que se font les mariages", "L'eau est basse depuis un mois, et personne n'a construit de barrage"],
    problemes: ["La farine rend les gens rêveurs, puis malades", "La roue s'arrête chaque nuit à la même heure"],
  },
  ferme: {
    dans: false, poids: 1, resume: "Ferme", patron: ["fermier", "Qui tient la ferme"],
    vues: ["Trois bâtiments autour d'une mare, un chien qui n'aboie pas.", "Des murs épais, des volets renforcés : la ferme a déjà servi de refuge."],
    details: ["On y vend du fromage, au même prix pour tout le monde", "Le grenier garde des drapeaux de la dernière guerre", "Une borne plantée dans la cour porte une date effacée"],
    problemes: ["Des bêtes meurent sans blessure, une par nuit", "Le fils est rentré changé, et ne dort plus"],
  },
  hameau: {
    dans: false, poids: 1.5, resume: "Hameau", patron: ["guide", "Qui connaît tous les chemins"],
    vues: ["Huit maisons, un puits, un four commun. Tout le monde sort pour voir passer un inconnu.", "Une rue, des potagers, et une maison brûlée que personne n'a relevée."],
    details: ["Les habitants portent tous l'un des trois mêmes noms", "On y élève une race de chèvres qu'on ne trouve nulle part ailleurs", "Le premier jour du mois, personne ne travaille, et personne ne dit pourquoi"],
    problemes: ["Les enfants parlent d'un ami que les adultes n'ont jamais vu", "Le puits a changé de goût depuis qu'on a creusé plus haut"],
  },
  foret: {
    dans: false, poids: 1, resume: "Forêt",
    vues: ["Des hêtres très hauts, peu de broussailles : on voit loin, et on est vu.", "Un taillis serré, des sentiers de bêtes, une odeur de terre et de champignon."],
    details: ["Des bornes gravées marquent une frontière que les cartes ne montrent pas", "Un arbre creux sert de boîte aux lettres, et il y a du courrier", "Le vent n'y fait presque pas de bruit"],
    problemes: ["Les bûcherons refusent d'aller plus loin que le ruisseau", "Des arbres sont coupés la nuit, sans une trace de charrette"],
  },
  lande: {
    dans: false, poids: 0.8, resume: "Lande",
    vues: ["De la bruyère à perte de vue, trois pierres debout, le vent.", "Un plateau nu, coupé de tourbières qui brillent comme des vitres."],
    details: ["Les bergers y comptent leurs bêtes deux fois, et disent le second nombre", "Une ancienne route pavée affleure par endroits, et ne va nulle part", "On y trouve des pointes de flèches après chaque orage"],
    problemes: ["Des feux s'allument au loin, toujours à la même distance", "La brume tombe à heure fixe depuis l'équinoxe"],
  },
  tour: {
    dans: false, poids: 0.8, resume: "Tour", patron: ["mage", "Qui habite en haut"],
    vues: ["Une tour ronde, une seule porte, à trois mètres du sol.", "Quatre étages de pierre grise, une lumière au dernier, même en plein jour."],
    details: ["L'ombre de la tour ne tourne pas tout à fait comme les autres", "Un corbeau apprivoisé porte les messages, et en lit certains", "Les marches sont numérotées, il en manque une"],
    problemes: ["Le locataire ne répond plus, mais les vivres disparaissent", "Le dernier étage est plus grand que la tour"],
  },
};

const ENSEIGNES = [["Cerf", "Pichet", "Lièvre", "Chaudron", "Bateau", "Clou", "Héron", "Tambour", "Panier", "Sonneur"], ["Louve", "Lanterne", "Ancre", "Carpe", "Cloche", "Hache", "Grive", "Botte", "Marmite", "Clé"]] as const;
const QUALITES = [["boiteux", "d'argent", "sans fond", "du matin", "bavard", "gris", "endormi", "de cuivre"], ["boiteuse", "d'argent", "sans fond", "du matin", "bavarde", "grise", "endormie", "de cuivre"]] as const;
const PATRONS = ["des Trois Sœurs", "de la Main ouverte", "du Bon Retour", "de l'Eau vive", "des Marcheurs", "de la Moisson", "du Seuil", "de la Dernière Lampe"];

export interface DemandeLieu {
  contenu: ContenuMonde;
  graine: string;
  page?: string;
  cas?: CaseVide;
  contraintes?: ContraintesLieu;
  avant?: ChoixLieu;
  tirages?: Record<string, number>;
}
export interface LieuEcrit extends Redaction {
  choix: ChoixLieu;
  regles: Regle[];
}

export function ecrireLieu(d: DemandeLieu): LieuEcrit {
  const carte = new Carte(d.contenu);
  const { monde } = d.contenu;
  const c: ContraintesLieu = d.avant?.contraintes ?? d.contraintes ?? {};
  const tirages = d.tirages ?? d.avant?.tirages ?? {};
  const pour = (nom: string) => creerAlea(d.graine).derive(`${nom}#${tirages[nom] ?? 0}`);
  const idPage = d.avant ? d.avant.parent : (d.cas?.surEntite ?? d.page);
  const page = idPage ? carte.pages.get(idPage) : undefined;
  let parent = page?.type === "lieu" ? page : page ? carte.lieuDe(page) : undefined;
  if (parent && !HABITES.includes(carte.genre(parent))) parent = carte.parent(parent.id) ?? parent;
  const habite = !!parent && parent.type === "lieu" && HABITES.includes(carte.genre(parent));

  // Le genre dit par la case (« Une boutique, une auberge, un temple »), sinon ce qui manque ici.
  const dits = d.cas ? GENRES_CREES.filter((g) => new RegExp(LIBELLE_GENRE[g].split(" ")[1]!, "i").test(d.cas!.libelle)) : [];
  const deja = new Map<string, number>();
  if (parent) for (const e of carte.sousLieux(parent.id)) if (e.id !== d.avant?.nom) deja.set(carte.genre(e), (deja.get(carte.genre(e)) ?? 0) + 1);
  if (c.genre !== undefined && !GENRES_CREES.includes(c.genre as Genre))
    throw new ContrainteImpossible<ContraintesLieu>("genre-impossible-ici", "genre", `« ${c.genre} » n'est pas dans les tables.`, GENRES_CREES.slice(0, 3).map((g) => ({ libelle: LIBELLE_GENRE[g], contraintes: { genre: g } })));
  if (c.genre && F[c.genre as Genre].dans && parent && !habite)
    throw new ContrainteImpossible<ContraintesLieu>("genre-impossible-ici", "genre", `${capitale(LIBELLE_GENRE[c.genre as Genre])} a besoin de voisins, et ${parent.nom} est ${LIBELLE_GENRE[carte.genre(parent)]}.`, (["ferme", "hameau", "tour"] as const).map((g) => ({ libelle: LIBELLE_GENRE[g], contraintes: { genre: g } })));
  const genre = (c.genre ?? d.avant?.genre ?? peser(pour("genre"), GENRES_CREES, (g) => (dits.length && !dits.includes(g) ? 0 : 1) * (parent && !habite && F[g].dans ? 0 : 1) * F[g].poids * (F[g].dans ? 1 : habite ? 0.35 : 1) * 0.3 ** (deja.get(g) ?? 0))) as Genre;
  const f = F[genre];

  const pris = new Set(d.contenu.entites.map((e) => e.nom));
  const noms = pour("nom");
  let nom = d.avant && tirages.nom === d.avant.tirages.nom ? d.avant.nom : "";
  for (let k = 0; k < 40 && (!nom || (!d.avant && pris.has(nom))); k++) {
    if (genre === "auberge" || genre === "taverne" || genre === "boutique") {
      const g = noms.entier(0, 1);
      const mot = noms.choisir(ENSEIGNES[g]!);
      nom = `${{ auberge: "Auberge", taverne: "Taverne", boutique: "Boutique" }[genre]} ${avec("de", { texte: `${mot} ${noms.choisir(QUALITES[g]!)}`, article: g ? "la" : "le" })}`;
    } else if (genre === "temple") nom = `Temple ${noms.choisir(PATRONS)}`;
    else {
      const propre = genererNomLieu(monde.graine, "marche", noms, nomsPris(d.contenu.entites));
      nom = genre === "hameau" ? propre : `${{ forge: "Forge", moulin: "Moulin", ferme: "Ferme", foret: "Bois", lande: "Lande", tour: "Tour" }[genre]} ${avec("de", { texte: propre })}`;
    }
  }
  // Un détail déjà lu ailleurs dans le carnet ne revient pas.
  const lus = new Set(d.contenu.entites.flatMap((e) => (e.donnees.lieu && e.donnees.lieu !== d.avant ? [e.donnees.lieu.vue, e.donnees.lieu.detail, e.donnees.lieu.probleme] : [])));
  const neuf = (cle: string, l: string[]) => {
    const r = l.filter((x) => !lus.has(x));
    return pour(cle).choisir(r.length ? r : l);
  };
  const choix: ChoixLieu = { version: 1, genre, nom, vue: neuf("vue", f.vues), detail: neuf("detail", f.details), probleme: neuf("probleme", f.problemes), ...(parent ? { parent: parent.id } : {}), contraintes: c, tirages };

  const ici = parent ? `${f.dans ? "" : "près "}${avec(f.dans ? "à" : "de", citer(parent), (n) => `[[${parent!.id}|${n}]]`)}` : "";
  const donnees: DonneesEntite = {
    resume: `${f.resume}${ici ? `, ${ici}` : ""}.`,
    texte: [choix.vue],
    faits: [{ libelle: "Ce qui le distingue", valeur: `${choix.detail}.` }, { libelle: "Ce qui ne va pas", valeur: `${choix.probleme}.`, mjSeul: true }],
    lieu: choix,
  };
  const cle = (sorte: "c" | "l", r: string) => cleDe(monde.id, d.graine, sorte, r);
  const liens: Redaction["liens"] = parent
    ? [{ id: cle("l", "lieu"), de: SOI, vers: parent.id, nature: f.dans ? "se-trouve-a" : "voisin", libelle: f.dans ? "s'y trouve" : "à quelque distance", libelleInverse: f.dans ? `${f.resume.toLowerCase()} sur place` : `${f.resume.toLowerCase()} à quelque distance`, source: "lieu" }]
    : [];
  const cases: Redaction["cases"] = [];
  if (f.patron) cases.push({ id: cle("c", "patron"), surEntite: SOI, type: "pnj", libelle: f.patron[1], raison: "un lieu a quelqu'un qui y passe ses journées", natureLien: "tient", role: `metier:${f.patron[0]}`, source: "genre" });
  if (!f.dans) cases.push({ id: cle("c", "rencontre"), surEntite: SOI, type: "rencontre", libelle: genre === "foret" ? "Ce qui rôde dans ce bois" : genre === "lande" ? "Ce qui rôde sur cette lande" : "Ce qui rôde autour, la nuit", raison: "un lieu à l'écart attire autre chose que des voyageurs", natureLien: "autour-de", source: "genre", mjSeul: true });
  const regles: Regle[] = [
    { titre: "Genre", texte: `${capitale(LIBELLE_GENRE[genre])}${dits.length ? ", comme la case l'annonce" : parent ? `, ${habite ? "ce qui manque le plus ici" : "à l'écart du bourg"}` : ""}.` },
    { titre: "Vu", texte: choix.vue }, { titre: "Détail", texte: `${choix.detail}.` }, { titre: "Problème", texte: `${choix.probleme}.`, mjSeul: true },
  ];
  return { nom, donnees, liens, cases, choix, regles };
}
