// Ce que le PNJ veut. Toujours tourné vers une page du carnet quand il y en a une à viser.
import type { Attitude, Rang } from "../../core/pnj";
import type { Cible } from "./passes";

export interface Motivation {
  id: string;
  /** À l'infinitif, sans point : « Ce qu'elle veut : finir de rembourser la Compagnie ». */
  texte: string;
  cible?: Cible;
  /** Relation lue sur sa page, puis sur la page visée. */
  lien?: [string, string];
  /** Faut-il travailler pour la faction visée ? */
  membre?: boolean;
  age?: [number, number];
  rangs?: Rang[];
  /** Thèmes de passé qui y mènent. */
  themes: string[];
  attitudes?: Attitude[];
  /** Genres de lieu visés. */
  genres?: string[];
  familles?: string[];
  /** Seulement si une case l'impose. */
  imposee?: boolean;
}

export const MOTIVATIONS: readonly Motivation[] = [
  // Faction, vue de dehors
  { id: "f-entrer", cible: "faction", membre: false, age: [16, 45], rangs: ["pauvre", "modeste"], themes: ["seul", "argent"], texte: "obtenir une place dans {X}", lien: ["voudrait en être", "voudrait en être"] },
  { id: "f-dette", cible: "faction", membre: false, rangs: ["pauvre", "modeste"], themes: ["argent", "honte"], texte: "finir de rembourser {X} avant l'hiver", lien: ["lui doit de l'argent", "lui doit de l'argent"] },
  { id: "f-payer", cible: "faction", membre: false, themes: ["perte", "feu"], attitudes: ["mefiante", "hostile"], texte: "faire payer {à X} ce que les siens ont perdu", lien: ["lui en veut à mort", "lui en veut à mort"] },
  { id: "f-protection", cible: "faction", membre: false, themes: ["famille", "fraude"], texte: "obtenir la protection {de X} pour les siens", lien: ["cherche sa protection", "cherche sa protection"] },
  { id: "f-contrat", cible: "faction", membre: false, familles: ["artisanat", "commerce", "eau", "terre", "ordre"], themes: ["metier", "argent"], texte: "décrocher un contrat avec {X}", lien: ["veut travailler avec <lui|elle>", "veut un contrat"] },
  { id: "f-oubli", cible: "faction", membre: false, themes: ["fraude", "faction", "honte"], texte: "se faire oublier {de X}", lien: ["évite ses gens", "évite ses gens"] },
  { id: "f-preuves", cible: "faction", membre: false, themes: ["savoir", "faction", "mine"], texte: "réunir des preuves contre {X} et les donner à quelqu'un d'honnête", lien: ["rassemble des preuves contre <lui|elle>", "rassemble des preuves contre <lui|elle>"] },
  { id: "f-front", cible: "faction", membre: false, familles: ["artisanat", "bois", "eau", "terre", "mine"], themes: ["metier", "guerre"], texte: "réunir les gens de son métier pour tenir tête {à X}", lien: ["monte son métier contre <lui|elle>", "monte son métier contre <lui|elle>"] },
  { id: "f-prix", cible: "faction", membre: false, rangs: ["modeste", "aise", "notable"], themes: ["argent"], texte: "faire baisser ce que {X} prélève ici", lien: ["conteste ses prix", "conteste ses prix"] },
  // Faction, vue de dedans
  { id: "f-monter", cible: "faction", membre: true, age: [18, 55], themes: ["argent", "faction"], texte: "prendre la place de son supérieur, sans quitter {X}", lien: ["vise plus haut", "vise plus haut"] },
  { id: "f-partir", cible: "faction", membre: true, themes: ["fraude", "honte", "guerre"], texte: "quitter {X} sans y laisser la peau", lien: ["veut partir", "veut partir"] },
  { id: "f-loyal", cible: "faction", membre: true, themes: ["guerre", "seul"], texte: "prouver sa loyauté {à X} par un coup d'éclat", lien: ["veut se faire remarquer", "veut se faire remarquer"] },
  { id: "f-reforme", cible: "faction", membre: true, themes: ["foi", "savoir", "perte"], texte: "changer {X} de l'intérieur, un registre à la fois", lien: ["veut changer ses méthodes", "veut changer ses méthodes"] },
  { id: "f-prime", cible: "faction", membre: true, themes: ["argent", "route"], texte: "toucher la prime promise par {X}, puis se mettre à son compte", lien: ["attend une prime", "attend une prime"] },
  // Lieux
  { id: "l-maison", cible: "ici", genres: ["ville", "bourg", "hameau"], rangs: ["pauvre", "modeste"], themes: ["seul", "route", "perte"], texte: "acheter une maison {à X} et ne plus en bouger" , lien: ["veut y acheter une maison", "veut y acheter une maison"] },
  { id: "l-commerce", cible: "lieu", genres: ["auberge", "taverne", "boutique", "moulin", "forge", "ferme"], rangs: ["modeste", "aise"], themes: ["metier", "argent"], texte: "racheter {X}, le jour où l'affaire sera à vendre", lien: ["voudrait racheter l'affaire", "voudrait racheter l'affaire"] },
  { id: "l-partir", cible: "ici", age: [16, 50], themes: ["famille", "honte", "fraude"], texte: "quitter {X} avant la fin de la saison", lien: ["compte en partir", "compte en partir"] },
  { id: "l-terres", cible: "ici", genres: ["ville", "bourg", "hameau", "foret", "lande", "ferme"], themes: ["terre", "nature"], texte: "empêcher qu'on vende les terres autour {de X}", lien: ["s'oppose à la vente des terres", "s'oppose à la vente des terres"] },
  { id: "l-vieux", cible: "lieu", genres: ["bourg", "hameau", "ville", "foret", "temple"], age: [48, 80], themes: ["perte", "seul"], texte: "passer ses vieux jours {à X}", lien: ["veut y finir ses jours", "veut y finir ses jours"] },
  { id: "l-tombe", cible: "lieu", genres: ["bourg", "hameau", "ville", "foret", "lande"], themes: ["perte", "famille"], texte: "retrouver la tombe de sa mère, quelque part près {de X}", lien: ["y cherche une tombe", "y cherche une tombe"] },
  { id: "l-marche", cible: "ici", genres: ["bourg", "hameau"], rangs: ["modeste", "aise", "notable"], familles: ["commerce", "artisanat", "terre", "autorite", "eau", "auberge"], themes: ["argent", "route", "metier"], texte: "ouvrir un marché {à X}, une fois par lune", lien: ["veut y ouvrir un marché", "veut y ouvrir un marché"] },
  { id: "l-charge", cible: "ici", genres: ["ville", "bourg"], rangs: ["aise", "notable"], themes: ["argent", "savoir"], texte: "obtenir une charge officielle {à X}", lien: ["y brigue une charge", "y brigue une charge"] },
  { id: "l-autel", cible: "ici", genres: ["ville", "bourg", "hameau", "mine", "foret", "lande"], themes: ["foi", "perte", "soin"], texte: "faire bâtir un petit autel {à X}, pour ceux qui n'ont pas de tombe", lien: ["veut y bâtir un autel", "veut y bâtir un autel"] },
  { id: "l-nuit", cible: "lieu", themes: ["seul", "nature", "savoir"], texte: "savoir ce qui se passe la nuit {à X}", lien: ["surveille l'endroit la nuit", "surveille l'endroit la nuit"] },
  { id: "l-soin", cible: "ici", familles: ["soin", "temple", "auberge", "ecrit"], themes: ["soin", "foi"], texte: "ouvrir une salle pour les malades {à X}", lien: ["veut y soigner les malades", "veut y soigner les malades"] },
  // Donjons
  { id: "d-butin", cible: "donjon", age: [16, 50], rangs: ["pauvre", "modeste"], themes: ["argent", "fraude", "mine"], texte: "descendre {à X} et en remonter de quoi vivre un an", lien: ["veut y descendre", "veut y descendre"] },
  { id: "d-fermer", cible: "donjon", themes: ["mine", "perte", "nature", "feu"], texte: "faire sceller {X} pour de bon", lien: ["veut faire sceller l'endroit", "veut faire sceller l'endroit"] },
  { id: "d-disparu", cible: "donjon", themes: ["famille", "perte", "guerre"], texte: "retrouver quelqu'un qui est parti {à X} et n'en est pas revenu", lien: ["y cherche un disparu", "y cherche un disparu"] },
  { id: "d-plan", cible: "donjon", themes: ["savoir", "route"], texte: "mettre la main sur un plan {de X}", lien: ["en cherche le plan", "cherche un plan de l'endroit"] },
  // Gens
  { id: "p-du", cible: "pnj", themes: ["argent", "metier"], texte: "récupérer ce que {X} lui doit", lien: ["attend son dû", "attend son dû"] },
  { id: "p-place", cible: "pnj", age: [18, 55], themes: ["argent", "metier"], attitudes: ["mefiante", "hostile", "indifferente"], texte: "prendre la place {de X}, sans en avoir l'air", lien: ["envie sa place", "envie sa place"] },
  { id: "p-pardon", cible: "pnj", themes: ["honte", "guerre", "route"], texte: "obtenir le pardon {de X} pour un vieux tort", lien: ["a un tort à réparer", "a un tort à réparer"] },
  { id: "p-prevenir", cible: "pnj", themes: ["savoir", "faction", "fraude"], texte: "mettre {X} en garde, sans dire comment {il|elle} sait", lien: ["voudrait <le|la> prévenir d'un danger", "voudrait <le|la> prévenir d'un danger"] },
  { id: "p-service", cible: "pnj", themes: ["route", "seul"], texte: "rendre un service {à X}, pour pouvoir en demander un en retour", lien: ["cherche à lui rendre service", "cherche à lui rendre service"] },
  { id: "p-confiance", cible: "pnj", age: [16, 60], themes: ["seul", "famille", "foi"], texte: "gagner la confiance {de X}", lien: ["cherche sa confiance", "cherche sa confiance"] },
  { id: "p-verite", cible: "pnj", themes: ["honte", "perte", "savoir"], attitudes: ["mefiante", "hostile", "indifferente"], texte: "faire avouer {à X} ce qui s'est vraiment passé", lien: ["pense qu'<il|elle> ment", "pense qu'<il|elle> ment"] },
  // Imposées par une case (malade caché, prisonnier…) : jamais tirées autrement
  { id: "c-guerir", imposee: true, themes: [], texte: "guérir, et ne plus se cacher" },
  { id: "c-nom", imposee: true, themes: [], texte: "reparaître un jour sous son vrai nom" },
  { id: "c-partir", imposee: true, themes: [], texte: "s'en aller loin, sans mettre en danger qui {le|la} cache" },
  { id: "c-sortir", imposee: true, themes: [], texte: "sortir vivant{|e}, et faire savoir qui l'a enfermé{|e}" },
  { id: "c-livre", imposee: true, themes: [], texte: "empêcher ses geôliers de comprendre son dernier livre" },
  // Sans page à viser : seulement dans un carnet encore vide
  { id: "n-retraite", age: [35, 80], themes: ["argent"], texte: "mettre assez de côté pour ne plus travailler" },
  { id: "n-lire", age: [20, 80], rangs: ["pauvre", "modeste"], themes: ["seul"], texte: "apprendre à lire avant de mourir" },
  { id: "n-heritier", age: [35, 80], themes: ["metier"], texte: "trouver quelqu'un à qui laisser son savoir" },
  { id: "n-mer", themes: ["route"], texte: "voir la mer, une fois" },
  { id: "n-cheval", rangs: ["pauvre", "modeste"], themes: ["argent"], texte: "posséder un cheval à son nom" },
  { id: "n-trace", themes: ["perte"], texte: "laisser son nom sur quelque chose qui dure" },
  { id: "n-dormir", themes: ["guerre", "honte"], texte: "dormir une nuit entière sans rêver" },
  { id: "n-maison", rangs: ["pauvre", "modeste"], themes: ["seul"], texte: "avoir un toit à soi, avec une porte qui ferme" },
  { id: "n-tort", themes: ["honte", "fraude"], texte: "réparer un tort, sans avoir à l'avouer" },
  { id: "n-reconnu", age: [16, 60], themes: ["metier"], texte: "être reconnu{|e} comme {le meilleur|la meilleure} de son métier" },
  { id: "n-famille", themes: ["famille"], texte: "réunir sa famille autour d'une même table" },
  { id: "n-saison", themes: ["terre", "nature"], texte: "passer une année sans manquer de rien" },
];

export const MOTIVATIONS_PAR_ID: Record<string, Motivation> = Object.fromEntries(MOTIVATIONS.map((m) => [m.id, m]));
