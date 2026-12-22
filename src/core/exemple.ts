// Monde d'exemple chargé au premier lancement : la Marche des Brûlis (reprise de la maquette v3).
// Il sert à voir le carnet rempli ; on peut le remplacer en important une sauvegarde.
import { ecrireDonjon } from "../gen/donjon/rediger";
import { construireBloc } from "../gen/stats/bloc";
import { sousGraine } from "./alea";
import type { Apparence, Detail } from "./pnj";
import type { BaseCarnet } from "./stockage";
import type { CaseVide, DonneesEntite, Entite, Fragment, Lien, Monde, SauvegardeMonde, TypeEntite } from "./types";

export const ID_MONDE_EXEMPLE = "marche-des-brulis";
const GRAINE = "BRULIS-0417";

/** Morceau de texte réservé au MJ. */
const mj = (texte: string): Fragment => ({ texte, mjSeul: true });

/** Détail visible de tous, et détail que le MJ laisse trouver (portraits). */
const vu = (texte: string, cause: string, source: Detail["source"] = "passe"): Detail => ({ texte, cause, source, visible: "joueurs" });
const cache = (texte: string, cause: string): Detail => ({ texte, cause, source: "secret", visible: "mj" });

/** Ce que montrent les portraits des PNJ écrits à la main : la même chose que leur texte. */
const APPARENCES: Record<string, Apparence> = {
  "odile-varenne": {
    peuple: "humain", genre: "f", age: 46, ageHumain: 46, carrure: "robuste", cheveux: { couleur: "grisonnants", coupe: "noués sur la nuque" }, tenue: { texte: "un gilet de laine sur une chemise", pigment: "vessie" }, mine: "fermee",
    marques: [vu("une cicatrice au sourcil", "un éclat de bois, du temps des radeaux"), cache("de la suie au col", "elle revient de la galerie")],
    objets: [vu("un trousseau de clés à la ceinture", "l'auberge, chambre par chambre", "metier")],
  },
  frewin: {
    peuple: "humain", genre: "m", age: 31, ageHumain: 31, carrure: "sec", cheveux: { couleur: "roux", coupe: "en bataille" }, tenue: { texte: "un manteau rapiécé, trempé jusqu'aux genoux", pigment: "indigo" }, mine: "inquiete",
    marques: [], objets: [vu("un chapeau de paille", "le soleil sur la Sève", "metier"), vu("une corne pour appeler l'autre rive", "le bac", "metier")],
  },
  "bastien-lorge": {
    peuple: "humain", genre: "m", age: 52, ageHumain: 52, carrure: "large, mal rasé", cheveux: { couleur: "noirs", coupe: "le crâne rasé" }, tenue: { texte: "un tablier sale sur une chemise", pigment: "sienne" }, mine: "dure",
    marques: [vu("un nez cassé", "deux fois, en séparant des bateliers")], objets: [vu("un torchon sur l'épaule", "le comptoir", "metier"), vu("un cure-dent qui ne bouge jamais", "une vieille habitude")],
  },
  "nissa-galet": {
    peuple: "gnome", genre: "f", age: 95, ageHumain: 25, carrure: "menue, peau grise", cheveux: { couleur: "blancs dès l'enfance", coupe: "tressés" }, tenue: { texte: "une cape de route", pigment: "melange" }, mine: "ouverte",
    marques: [], objets: [vu("un ballot à tiroirs sur le dos", "tout ce qu'elle a à vendre", "metier")],
  },
};

export function construireExemple(): SauvegardeMonde {
  const M = ID_MONDE_EXEMPLE;
  const entites: Entite[] = [];
  const liens: Lien[] = [];
  const cases: CaseVide[] = [];
  let folio = 10;

  const page = (id: string, type: TypeEntite, nom: string, donnees: DonneesEntite, creeSeance = 1, extra: Partial<Entite> = {}): void => {
    if (APPARENCES[id]) donnees = { ...donnees, apparence: APPARENCES[id] };
    entites.push({ id, mondeId: M, type, nom, donnees, creeSeance, graine: sousGraine(GRAINE, `${type}/${id}`), folio, ...extra });
    folio += 2;
  };
  const lien = (de: string, vers: string, nature: string, libelle: string, libelleInverse?: string, extra: Partial<Lien> = {}): void => {
    liens.push({ id: `l${liens.length + 1}`, mondeId: M, de, vers, nature, libelle, libelleInverse, ...extra });
  };
  const caseVide = (surEntite: string, type: TypeEntite, libelle: string, raison: string, natureLien: string, extra: Partial<CaseVide> = {}): void => {
    cases.push({ id: `c${cases.length + 1}`, mondeId: M, surEntite, type, libelle, raison, natureLien, ...extra });
  };

  // --- Lieux
  page("gue-sombre", "lieu", "Gué-Sombre", {
    resume: "Bourg de passeurs sur la Sève, au pied du [[bois-vieille-coupe|Bois de Vieille-Coupe]].",
    texte: [
      "Trois cents âmes, un bac, deux tavernes et un péage tenu par la [[compagnie-charbon|Compagnie du Charbon]]. Tout le bois des coupes passe par le quai avant de descendre la Sève.",
      ["On y parle bas et on paie comptant. Les bûcherons y dépensent leur paie", mj(" et ce qu'ils ont volé sur les coupes"), "."],
    ],
    faits: [
      { libelle: "Taille", valeur: "bourg, 300 habitants" },
      { libelle: "Autorité", valeur: "le péage de la Compagnie" },
      { libelle: "Ce qui se cache", valeur: "un réseau de recel sous le quai", mjSeul: true },
    ],
  });
  page("auberge-bac", "lieu", "Auberge du Bac", {
    resume: "Auberge au bout du quai, tenue par [[odile-varenne|Odile Varenne]].",
    texte: [["Salle chaude, soupe de poisson, chambres à 5 pa.", mj(" La cave est plus grande que la maison.")]],
  });
  page("la-gaffe", "lieu", "La Gaffe, taverne du quai", {
    resume: "Taverne de bateliers au quai du Bac, à [[gue-sombre|Gué-Sombre]].",
    texte: [
      [
        "Salle basse qui sent la vase, bancs collés aux murs. Les bateliers y jouent aux osselets. Le patron est [[bastien-lorge|Bastien Lorge]].",
        mj(" Il achète tout ce qu'on lui pose sur le comptoir."),
      ],
    ],
  }, 7);
  page("les-ecorces", "lieu", "Les Écorces", {
    resume: "Hameau de tanneurs de l'autre côté de la Sève.",
  });
  page("bois-vieille-coupe", "lieu", "Bois de Vieille-Coupe", {
    resume: "Forêt de chênes que la Compagnie n'a pas encore brûlée.",
  });

  // --- Factions
  page("compagnie-charbon", "faction", "Compagnie du Charbon", {
    resume: "Guilde des charbonniers, maîtresse des coupes et du péage.",
    texte: [
      ["Elle brûle la lande tous les quarante ans pour faire repousser le bois, et vend des cartes de la Marche", mj(" qui mentent là où ça l'arrange"), "."],
    ],
    faits: [
      { libelle: "Ce qu'elle veut", valeur: "rouvrir la Charbonnière de la Combe", mjSeul: true },
      { libelle: "Ce qu'elle cache", valeur: "la Charbonnière n'a jamais été fermée", mjSeul: true },
    ],
  });

  // --- PNJ
  page("odile-varenne", "pnj", "Odile Varenne", {
    resume: ["Humaine, 46 ans.", mj(" Receleuse."), " Tient l'[[auberge-bac|Auberge du Bac]] à [[gue-sombre|Gué-Sombre]]."],
    texte: [
      [
        mj("Ancienne contrebandière de bois, elle rachète ce que les bûcherons volent sur les coupes de la [[compagnie-charbon|Compagnie du Charbon]] et le revend de l'autre côté de la Sève. "),
        "Parle peu, sert à boire sans qu'on demande, ne quitte jamais son trousseau de clés.",
      ],
      mj("Elle cache dans sa cave la [[hache-vieille-coupe|Hache de Vieille-Coupe]], sortie de la [[charbonniere-combe|Charbonnière de la Combe]]."),
    ],
    faits: [
      { libelle: "Ce qu'elle veut", valeur: "partir avant que la Compagnie ne trouve la galerie", mjSeul: true },
    ],
    // Une receleuse : profil d'espionne du SRD 5.2.1.
    stats: construireBloc({ profil: "espion", peuple: "humain", genre: "f", alignement: "neutre" }),
  });
  page("frewin", "pnj", "Fréwin le passeur", {
    resume: "Humain, 31 ans. Passeur du bac de [[gue-sombre|Gué-Sombre]].",
    texte: [["Chapeau de paille, toujours trempé jusqu'aux genoux.", mj(" Doit de l'argent à tout le quai.")]],
  });
  page("bastien-lorge", "pnj", "Bastien Lorge", {
    resume: "Humain, 52 ans. Patron de [[la-gaffe|La Gaffe]].",
    texte: [["Nez cassé, torchon sur l'épaule, un cure-dent qui ne bouge jamais.", mj(" Bandit (FP 1/8).")]],
  }, 7);
  page("nissa-galet", "pnj", "Nissa Galet", {
    resume: ["Svirfnebline, marchande ambulante.", mj(" Alternative de la séance 7.")],
  }, 7);

  // --- Donjon, objets
  page("charbonniere-combe", "donjon", "Charbonnière de la Combe", {
    resume: ["Mine de charbon de bois, ", mj("officiellement "), "fermée."],
    texte: [mj("De l'entrée gardée au puits effondré du fond. Les kobolds y sont depuis l'hiver.")],
  });
  page("hache-vieille-coupe", "objet", "Hache de Vieille-Coupe", {
    resume: "Hache d'armes +1, peu commune.",
  }, 1, { mjSeul: true });
  page("hippogriffe", "objet", "Hippogriffe dressé, aux Écorces", {
    resume: ["Rumeur", mj(" créée par l'alternative de la séance 7"), "."],
  }, 7);

  // --- Cartes : dessinées à partir du carnet ; ici, seulement ce que le MJ y a noté en plus
  page("carte-releve", "carte", "Relevé d'exploration", {
    resume: "Dessiné à la plume dans le carnet, au fil de la marche. Zones jamais vues laissées au crayon.",
    cache: [
      ["Fosse piégée sur le chemin", "Sagesse (Perception) DD 13"],
    ],
  });
  page("carte-compagnie", "carte", "Carte de la Compagnie du Charbon", {
    resume: ["Gravée, coloriée à la main, vendue 5 pa.", mj(" Elle ment là où ça arrange la Compagnie.")],
  });
  page("carte-plan", "carte", "Plan de la Charbonnière", {
    resume: ["Relevé au pas, salle après salle.", mj(" Numérotées de l'entrée vers le fond. Plus de couches de lavis, plus de danger.")],
  });

  // --- Améliorations (ce qui a bloqué en séance)
  const amel = (id: string, phrase: string, d: Record<string, unknown>, seance: number): void =>
    page(id, "amelioration", phrase, { phrase, ...d }, seance, { mjSeul: true });
  amel("amel-montures", "un marchand gnome des profondeurs qui vend des montures volantes",
    { date: "21/12/2026", heure: "21 h 40", bloque: "pas de catalogue de montures volantes", utilise: "rumeur d'un hippogriffe dressé à vendre aux Écorces", statut: "a-traiter" }, 7);
  amel("amel-bateau", "le barde veut louer un bateau pour descendre la Sève",
    { date: "21/12/2026", heure: "20 h 55", bloque: "pas de générateur de navires ni de trajets fluviaux", utilise: "PNJ passeur avec un bac (Fréwin)", statut: "a-traiter" }, 7);
  amel("amel-potion", "une recette de potion de résistance au feu chez l'herboriste",
    { date: "14/12/2026", heure: "22 h 10", bloque: "l'herboriste n'a pas de règles d'artisanat", utilise: "potion de résistance achetée, 300 po", statut: "a-traiter" }, 6);
  amel("amel-carte", "la carte que vend la guilde est fausse",
    { date: "07/12/2026", bloque: "les cartes ne pouvaient pas mentir", ajoute: "erreurs volontaires sur les cartes de faction, visibles en version MJ", statut: "fait" }, 5);

  // --- Le reste de la Marche
  page("brulis-le-haut", "lieu", "Brûlis-le-Haut", {
    resume: "Bourg de charbonniers sur le plateau, siège de la [[compagnie-charbon|Compagnie du Charbon]].",
    texte: ["Des maisons noires, des volets blancs refaits chaque printemps. Le comptoir ouvre à l'aube et ferme quand la cloche le veut bien."],
    faits: [{ libelle: "Autorité", valeur: "le comptoir de la Compagnie" }],
  }, 2);
  page("moulin-perdu", "lieu", "Moulin-Perdu", {
    resume: "Hameau sans moulin, à une demi-journée de [[brulis-le-haut|Brûlis-le-Haut]].",
    texte: ["On y vend du miel de bruyère. Le moulin a brûlé il y a quarante ans, le nom est resté."],
  }, 3);
  page("tumulus-six", "donjon", "Tumulus des Six", {
    resume: "Tertre rond sur la lande, avec six pierres couchées autour.",
    texte: [mj("Six morts y montent la garde. Personne n'y est entré depuis la guerre.")],
  }, 4);
  page("camp-ecorceurs", "lieu", "Camp des Écorceurs", {
    resume: "Camp de bûcherons sans contrat, sous les cendres du dernier brûlis.",
    texte: ["Ils écorcent les chênes la nuit et vendent le tan aux Écorces. La Compagnie paie pour savoir où ils dorment."],
  }, 5, { mjSeul: true });

  // --- Renvois
  lien("odile-varenne", "gue-sombre", "vit-a", "tient l'Auberge du Bac", "tient l'Auberge du Bac");
  lien("odile-varenne", "auberge-bac", "tient", "sa maison et son commerce", "tenue par elle");
  lien("auberge-bac", "gue-sombre", "se-trouve-a", "au bout du quai", "au bout du quai");
  lien("la-gaffe", "gue-sombre", "se-trouve-a", "au quai du Bac", "au quai du Bac (créée à la séance 7)");
  lien("odile-varenne", "compagnie-charbon", "ennemi", "vole ses coupes, la Compagnie la soupçonne", "soupçonne la receleuse de l'auberge", { mjSeul: true });
  lien("frewin", "odile-varenne", "dette", "doit 40 po à Odile", "lui doit 40 po, fait passer la marchandise", { mjSeul: true });
  lien("bastien-lorge", "odile-varenne", "commerce", "revend le bois volé à Odile", "lui revend le bois volé (créé à la séance 7)", { mjSeul: true });
  lien("bastien-lorge", "la-gaffe", "tient", "patron", "le patron");
  lien("bastien-lorge", "compagnie-charbon", "paie", "paie le péage, à contrecœur", "touche son péage", { mjSeul: true });
  lien("frewin", "gue-sombre", "vit-a", "passeur du bac", "passeur du bac");
  lien("odile-varenne", "hache-vieille-coupe", "possede", "cachée dans la cave", "cachée dans la cave d'Odile", { mjSeul: true });
  lien("hache-vieille-coupe", "charbonniere-combe", "vient-de", "sortie de la mine", "d'où sort la hache", { mjSeul: true });
  lien("odile-varenne", "charbonniere-combe", "secret", "Une galerie relie sa cave à la Charbonnière", "Une galerie mène à la cave d'Odile",
    { mjSeul: true, detail: "Perspicacité DD 14 pour voir qu'elle ment" });
  lien("compagnie-charbon", "charbonniere-combe", "controle", "a fermé la mine", "fermée par la Compagnie");
  lien("gue-sombre", "bois-vieille-coupe", "voisin", "au pied du bois", "au-dessus du bourg");
  lien("les-ecorces", "gue-sombre", "voisin", "de l'autre côté de la Sève", "de l'autre côté de la Sève");
  lien("nissa-galet", "gue-sombre", "vit-a", "de passage", "marchande de passage (séance 7)");
  lien("hippogriffe", "les-ecorces", "se-trouve-a", "à vendre, dit-on", "un hippogriffe dressé à vendre, dit-on");
  lien("carte-releve", "gue-sombre", "represente", "couvre le bourg et la route", "relevé d'exploration");
  lien("carte-compagnie", "compagnie-charbon", "vendue-par", "vendue 5 pa", "carte vendue par la guilde");
  lien("carte-plan", "charbonniere-combe", "represente", "plan des salles", "plan des salles");
  lien("amel-montures", "nissa-galet", "alternative", "alternative utilisée à la table", "alternative de la séance 7");
  lien("amel-montures", "hippogriffe", "alternative", "rumeur créée par l'alternative", "créée par une alternative");

  lien("brulis-le-haut", "compagnie-charbon", "siege", "la Compagnie y tient son comptoir", "son siège");
  lien("brulis-le-haut", "gue-sombre", "voisin", "à une journée de marche", "à une journée de marche, sur le plateau");
  lien("moulin-perdu", "brulis-le-haut", "voisin", "à une demi-journée", "à une demi-journée");
  lien("camp-ecorceurs", "compagnie-charbon", "ennemi", "se cachent de ses gardes", "les cherche, et paie pour les trouver", { mjSeul: true });
  lien("charbonniere-combe", "bois-vieille-coupe", "voisin", "à la lisière du bois", "une ancienne mine à la lisière");

  // --- Cases vides (ce que les règles attendent)
  caseVide("gue-sombre", "pnj", "Un habitant croisé dans la rue", "le groupe est à Gué-Sombre", "habite");
  caseVide("gue-sombre", "lieu", "Une boutique, une auberge, un temple", "le groupe est à Gué-Sombre", "se-trouve-a");
  caseVide("gue-sombre", "rencontre", "Rencontre sur la route du Gué", "adaptée au niveau 4, terrain lande", "sur-la-route", { mjSeul: true });
  caseVide("odile-varenne", "pnj", "Son acheteur, aux Écorces", "une receleuse a un acheteur de l'autre côté", "commerce", { mjSeul: true });
  caseVide("odile-varenne", "pnj", "Son homme de main", "sous-fifre pour une scène de combat", "emploie", { mjSeul: true });
  caseVide("bastien-lorge", "pnj", "Le secret de Bastien", "tout patron louche a quelque chose à cacher", "secret", { mjSeul: true });
  caseVide("charbonniere-combe", "rencontre", "Les occupants de la salle 1", "l'entrée d'une mine est gardée", "occupe", { mjSeul: true });

  // --- Où le groupe est déjà passé, dans l'ordre
  const page0 = (id: string) => entites.find((e) => e.id === id)!;
  ["brulis-le-haut", "gue-sombre", "bois-vieille-coupe", "charbonniere-combe"].forEach((id, i) => (page0(id).donnees.visite = i + 1));

  const monde: Monde = {
    id: M,
    nom: "La Marche des Brûlis",
    graine: GRAINE,
    niveauGroupe: 4,
    seanceEnCours: 7,
    lieuDuGroupe: "gue-sombre",
    description:
      "Un plateau de landes et de forêts brûlées tous les quarante ans par la Compagnie du Charbon. Les villes vivent du bois, les factions se disputent les coupes.",
    pageOuverte: "odile-varenne",
    recents: ["odile-varenne", "gue-sombre", "charbonniere-combe", "compagnie-charbon", "hache-vieille-coupe"],
    prochainFolio: folio,
  };
  // --- Le plan de la mine : généré comme les autres, sur la page écrite à la main. Le groupe a vu les deux premières salles.
  const mine = page0("charbonniere-combe");
  const { donnees } = ecrireDonjon({
    contenu: { monde, entites, liens, cases }, graine: mine.graine, page: "gue-sombre", contraintes: { type: "mine", taille: "moyenne", peuplement: "kobolds", personnages: 4 }, avant: { nom: mine.nom, donnees: mine.donnees },
  });
  const donjon = donnees.donjon!;
  donjon.explorees = donjon.salles.filter((s) => s.numero <= 3 && !s.secrete).map((s) => s.id);
  donjon.attaches = { lieu: "gue-sombre" };
  mine.donnees = donnees;
  return { format: "generateurs-jdr/monde", version: 1, exporteLe: "2026-12-22T00:00:00.000Z", monde, entites, liens, cases };
}

/** Charge le monde d'exemple si la base ne contient aucun monde. Renvoie l'id du monde à afficher. */
export async function chargerExempleSiVide(db: BaseCarnet): Promise<string> {
  // Tout dans une transaction : deux appels simultanés ne chargent pas l'exemple deux fois.
  return db.transaction("rw", [db.mondes, db.entites, db.liens, db.cases], async () => {
    const premier = await db.mondes.toCollection().first();
    if (premier) return premier.id;
    const s = construireExemple();
    await db.mondes.put(s.monde);
    await db.entites.bulkPut(s.entites);
    await db.liens.bulkPut(s.liens);
    await db.cases.bulkPut(s.cases);
    return s.monde.id;
  });
}
