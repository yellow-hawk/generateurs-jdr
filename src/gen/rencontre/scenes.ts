// Ce que veulent les créatures, comment elles se comportent, et comment s'en sortir sans se battre.
// Un but, une attitude et une issue vont ensemble : on ne les tire pas séparément. Textes : choix du projet.
import type { Conduite, Terrain } from "./bestiaire";

export interface Scene {
  id: string;
  but: string;
  attitude: string;
  issue: string;
  /** Terrains où la scène a du sens ; absent : partout. */
  ou?: Terrain[];
  /** Il en faut au moins deux, ou une seule. */
  plusieurs?: boolean;
  seule?: boolean;
}
const s = (id: string, but: string, attitude: string, issue: string, plus: Partial<Scene> = {}): Scene => ({ id, but, attitude, issue, ...plus });

/** Rencontre hors d'un donjon. */
export const SCENES: Record<Conduite, Scene[]> = {
  bande: [
    s("peage", "Faire payer le passage : 2 po par tête, ou l'équivalent", "Menaçante mais calme. Ils parlent d'abord, et ne tirent que si on sort une arme", "Payer, ou Charisme (Intimidation) DD 13 : ils n'attaquent pas qui a l'air de coûter plus cher que son or", { ou: ["route", "foret", "montagne"] }),
    s("butin", "Mettre à l'abri un butin trop lourd avant la nuit", "Nerveuse. Ils ne cherchent pas le combat, seulement à ne pas être vus", "Les laisser passer. Leur proposer un coup de main contre une part : Charisme (Persuasion) DD 12"),
    s("poursuite", "Retrouver l'un des leurs, parti avec la caisse", "Méfiante. Ils posent des questions et regardent les sacs", "Montrer ses sacs, ou les envoyer dans la mauvaise direction : Charisme (Tromperie) DD 12"),
    s("blesse", "Sauver un des leurs, qui ne passera pas la nuit", "Hostile par peur. Ils pointent leurs armes, mais une main tient un linge rouge", "Soigner le blessé : Sagesse (Médecine) DD 12, ou un sort. Ils se souviendront du service"),
  ],
  culte: [
    s("offrande", "Trouver un étranger que personne ne cherchera", "Trop aimable. Ils offrent à boire et demandent qui vous attend", "Dire qu'on est attendu ce soir, avec un nom connu : ils renoncent. Sagesse (Perspicacité) DD 13 pour comprendre"),
    s("rite", "Finir un rite avant le lever du jour", "Indifférente tant qu'on ne franchit pas le cercle, féroce ensuite", "Attendre dehors, ou effacer un signe du cercle sans être vu : Dextérité (Discrétion) DD 13. Le rite échoue et ils se dispersent"),
    s("relique", "Rapporter une relique volée à leur maître", "Fiévreuse. Ils voient un signe dans tout ce que vous dites", "Se faire passer pour l'envoyé qu'ils attendent : Intelligence (Religion) DD 13 pour trouver les bons mots"),
  ],
  tribu: [
    s("embuscade", "Prendre vivres et armes sans perdre personne", "Hostile, et prudente : ils visent celui qui marche seul", "Jeter un sac de vivres et reculer. Ils le prennent, et ne suivent pas"),
    s("tribut", "Rapporter de quoi payer leur chef, ce soir au plus tard", "Désespérée. Ils menacent d'une voix qui tremble", "Donner quelque chose qui brille. Parler leur langue donne l'avantage au test de Charisme (Persuasion) DD 11"),
    s("territoire", "Marquer la limite de leur territoire", "Bruyante. Ils frappent leurs boucliers et montrent un tas de pierres peintes", "Reculer derrière les pierres, ou laisser un présent dessus. Ils laissent passer jusqu'au soir"),
    s("fuite", "Fuir quelque chose de plus gros qu'eux", "Paniquée. Ils courent vers vous, et vous êtes sur le chemin", "S'écarter. Un prisonnier ou un traînard dira ce qui les chasse, contre la vie sauve"),
    s("chien", "Retrouver une bête de la meute, partie avec l'amulette du chef", "Curieuse avant d'être hostile", "Rendre la bête, ou dire où on l'a vue : Sagesse (Survie) DD 12 pour relever sa piste"),
  ],
  geant: [
    s("faim", "Manger. Un cheval ferait l'affaire, un homme aussi", "Directe : une grande main se tend vers le plus gros du groupe", "Laisser une bête ou dix jours de rations : le repas passe avant tout le reste"),
    s("jeu", "S'amuser à lancer des pierres sur ce qui bouge", "Joviale et dangereuse. Un tir raté fait autant rire qu'un tir au but", "Entrer dans le jeu : toucher la cible désignée, à 20 m (CA 15), vaut des applaudissements et un passage libre"),
    s("dispute", "Régler une dispute sur le partage d'un mouton", "Occupée. Ça crie, et personne ne regarde derrière soi", "Passer pendant la dispute : Dextérité (Discrétion) DD 11. Ou trancher à leur place : Charisme (Persuasion) DD 14", { plusieurs: true }),
    s("mal", "Faire passer un mal de dents qui dure depuis trois jours", "Furieuse contre le monde entier", "Arracher la dent : Force (Athlétisme) DD 14, contre la promesse d'un passage libre. La promesse est tenue"),
  ],
  "mort-lent": [
    s("ronde", "Refaire la ronde qu'ils faisaient de leur vivant", "Aveugle à tout, sauf à ce qui coupe leur chemin", "Les laisser passer. Ils reviennent au même endroit une heure plus tard, et chaque nuit"),
    s("ordre", "Rapporter un objet à celui qui les a relevés", "Muette. Ils prennent l'objet qui ressemble le plus, sans négocier", "Leur donner ce qu'ils cherchent. Les suivre mène à leur maître"),
    s("tombe", "Retrouver leurs os : la tombe a été labourée", "Lente et têtue. Ils creusent, et frappent qui les arrête", "Rendre les os à la terre avec quelques mots : Intelligence (Religion) DD 12. Ils se couchent"),
  ],
  "mort-malin": [
    s("isoler", "Isoler le plus faible, et l'emmener loin des lumières", "Patiente. Une voix connue appelle, de plus en plus loin du chemin", "Rester groupés autour d'un grand feu jusqu'au jour. Un groupe éveillé n'est pas attaqué"),
    s("pacte", "Obtenir qu'on déplace une pierre que les morts ne peuvent pas toucher", "Polie. Il est question d'une promesse, faite il y a longtemps", "Refuser poliment suffit. Accepter ouvre le passage, et libère autre chose"),
    s("deuil", "Savoir ce qu'est devenu quelqu'un, mort depuis longtemps", "Triste, puis furieuse au premier mensonge", "Dire la vérité, ou promettre de chercher la tombe : Charisme (Persuasion) DD 13"),
  ],
  affame: [
    s("faim", "Manger, et choisir le plus faible", "Patiente. Des yeux brillent à la limite de la lumière, sans avancer", "Laisser une carcasse derrière soi, ou rester serrés autour d'un feu jusqu'au jour"),
    s("cimetiere", "Vider les tombes fraîches avant l'aube", "Occupée. Le bruit des pelles couvre vos pas", "Attendre l'aube à distance, ou reboucher les tombes de sel et de pierres : Intelligence (Religion) DD 12"),
    s("invite", "Se faire inviter quelque part, par n'importe qui", "Aimable. On vous demande l'heure, le chemin, puis une chambre", "Ne jamais dire « entrez ». Le jour les chasse", { ou: ["bourg", "route"] }),
  ],
  predateur: [
    s("chasse", "Manger, en suivant la bête la plus lente du groupe", "Prudente. Ça tourne autour, et ça teste avant de mordre", "Faire du bruit et du feu en restant serrés : Charisme (Intimidation) DD 12. Ou abandonner une bête"),
    s("petits", "Protéger des petits, cachés à trente pas", "Menaçante, sans avancer. Les coups commencent si on approche encore", "Reculer lentement, sans courir. Sagesse (Dressage) DD 12 pour comprendre où ne pas aller"),
    s("blessure", "Se terrer : une pointe cassée est restée dans la plaie", "Folle de douleur, prête à charger ce qui la surprend", "Faire un détour, ou approcher : Sagesse (Dressage) DD 14, puis retirer la pointe", { seule: true }),
    s("proie", "Finir une proie, encore chaude au milieu du passage", "Jalouse. Un grognement, sans lâcher la viande", "Passer au large, sans tourner le dos. Personne ne quitte une proie fraîche"),
  ],
  vermine: [
    s("nid", "Défendre un nid que vous venez de déranger", "Sans pensée : tout ce qui bouge est une menace", "Sortir de leur vue. Elles ne suivent pas au-delà de vingt pas"),
    s("restes", "Atteindre les vivres du groupe", "Attirée par l'odeur, indifférente aux gens", "Jeter de la nourriture loin de soi, ou enfumer le passage"),
    s("lumiere", "Fuir la lumière, ou s'y jeter", "Affolée. Elle passe à travers le groupe", "Éteindre les lampes et rester contre le mur le temps qu'elle passe"),
  ],
  garde: [
    s("consigne", "Empêcher de passer qui n'a pas le mot, comme on le leur a ordonné", "Immobile, jusqu'au premier pas de trop", "Trouver le mot : il est écrit près d'eux, Intelligence (Investigation) DD 14. Ils ne quittent pas leur poste"),
    s("cherche", "Ramener un objet volé à un maître mort depuis longtemps", "Méthodique. Ils s'arrêtent devant chaque sac", "Leur montrer ses sacs ouverts, ou leur rendre l'objet"),
  ],
  gelee: [
    s("coule", "Aucun : ce qui pourrit ou saigne l'attire", "Sans colère ni peur : ça avance, à la vitesse d'un pas", "S'éloigner : tout est lent chez ces choses. Une carcasse les occupe une heure"),
    s("fuite-eau", "Trouver un endroit humide : le sien a séché", "Lente. Ça suit l'eau, donc les gourdes", "Verser une gourde à l'écart, et passer de l'autre côté"),
  ],
  fielon: [
    s("contrat", "Obtenir une promesse, même petite, même absurde", "Charmante. Vos noms sont connus, et l'un d'eux est écorché exprès", "Dire non trois fois, et rien d'autre. Tout autre mot est un début d'accord"),
    s("lache", "Profiter d'une liberté toute neuve : celui qui tenait la laisse est mort", "Cruelle et distraite", "Proposer pire à faire ailleurs : Charisme (Tromperie) DD 14. Ou prononcer le nom de l'ancien maître, s'il est connu"),
  ],
  dragon: [
    s("tresor", "Agrandir son trésor sans s'éloigner de son repaire", "Vaniteuse : l'admiration d'abord, le paiement ensuite", "Flatter, et offrir un bel objet : Charisme (Persuasion) DD 14. Le passage est libre, les visages sont retenus"),
    s("rival", "Faire savoir à tout le pays que ce territoire a un maître", "Théâtrale : l'arrivée est lente, et le silence dure", "Promettre de répandre son nom, et tenir parole"),
  ],
  embusque: [
    s("affut", "Attendre qu'une proie passe à portée", "Invisible jusqu'à la dernière seconde", "Repérer l'affût, Sagesse (Perception) DD 14, puis passer à distance : la proie doit venir d'elle-même"),
    s("digestion", "Digérer sa dernière proie", "Lente, sans réaction tant qu'on ne touche à rien", "Passer sans rien toucher : Dextérité (Discrétion) DD 11"),
  ],
  guet: [
    s("controle", "Contrôler les gens de passage : un vol a eu lieu ce matin", "Correcte et fatiguée. Le chef répète la même phrase depuis l'aube", "Répondre et ouvrir ses sacs. Un mensonge se paie : Charisme (Tromperie) DD 13"),
    s("arrestation", "Arrêter quelqu'un qui ressemble à l'un de vous", "Ferme. Ils ont un portrait, très mal dessiné", "Prouver qui on est, ou demander à voir le portrait : le nez ne va pas. Charisme (Persuasion) DD 12"),
    s("renfort", "Trouver des bras : ils sont trop peu pour ce qui les attend", "Soulagée de voir des gens armés, et gênée de le demander", "Accepter, ou refuser poliment. Ils n'insistent pas"),
  ],
};

/** Scènes où ils sont en marche : pas de barrage ni d'embuscade préparée. */
export const EN_MARCHE = new Set(["butin", "poursuite", "blesse", "fuite", "chien", "relique", "deuil", "invite", "renfort"]);

/** Comment ce terrain sert à qui attaque, selon sa façon de faire. */
export const TERRAINS: Record<Terrain, { nom: string; ou: string; ruse: string[]; brute: string[] }> = {
  route: { nom: "Route", ou: "sur la route", ruse: ["Un arbre couché barre la route, le gros de la troupe reste derrière les talus (abri partiel)", "Une charrette sans roue sert d'appât, les autres sont dans le fossé, à 9 m"], brute: ["Le chemin passe entre deux talus : impossible de contourner à cheval", "Le pont ne laisse passer que deux personnes de front, et c'est là qu'ils sont"] },
  foret: { nom: "Forêt", ou: "en forêt", ruse: ["Les fourrés donnent un abri partiel à qui reste au bord, et le sentier est à découvert sur 12 m", "Ils tiennent les branches basses, à 4,50 m du sol, au-dessus du chemin"], brute: ["Les troncs cassent les charges : au-delà de 6 m, personne ne court droit", "Un ruisseau boueux coupe la clairière (terrain difficile), et l'attaque vient de l'autre rive"] },
  lande: { nom: "Lande", ou: "sur la lande", ruse: ["La brume cache tout au-delà de 18 m ; ils se tiennent juste à cette distance", "Des trous de tourbe dessinent un seul passage sûr, qu'ils connaissent"], brute: ["Rien pour se cacher sur 100 m : on les voit venir, et eux aussi", "Un cercle de pierres levées est le seul abri, à une course de 30 m"] },
  montagne: { nom: "Montagne", ou: "dans la montagne", ruse: ["Ils sont 6 m plus haut, avec des pierres prêtes à rouler : Dextérité DD 12, ou 5 (1d10) dégâts contondants", "Le sentier fait un coude : la tête du groupe ne voit plus la queue"], brute: ["Le chemin longe un vide de 9 m : qui est poussé doit réussir Dextérité DD 12 pour se rattraper", "Un éboulis (terrain difficile) sépare les deux groupes"] },
  marais: { nom: "Marais", ou: "dans le marais", ruse: ["L'eau noire monte à la taille hors du chemin ; ils y sont déjà, immobiles", "Le chemin de planches est coupé, et le trou est couvert de roseaux"], brute: ["Hors du chemin, tout est terrain difficile, et on y perd une botte", "Un îlot sec de 6 m de large est le seul endroit où tenir debout"] },
  bourg: { nom: "Bourg", ou: "dans les rues", ruse: ["Deux toits se touchent au-dessus de la ruelle : une partie du groupe adverse est en haut", "Un volet se ferme derrière vous, la ruelle n'a qu'une sortie"], brute: ["Un étal se renverse et coupe la rue (abri partiel, 1 m de haut)", "Des passants sont là : tout sort de zone en touche un"] },
  souterrain: { nom: "Souterrain", ou: "sous terre", ruse: ["Le passage se resserre à une seule personne ; ils attendent dans l'élargissement d'après", "Ils voient dans le noir et visent les lampes d'abord"], brute: ["Le plafond est à 2 m : pas de grande arme sans désavantage, sauf pour qui est petit", "Le bruit porte : au troisième round, quelque chose répond, plus loin"] },
  ruine: { nom: "Ruine", ou: "dans les ruines", ruse: ["Un pan de mur fait un abri important, avec une meurtrière ; ils tirent de là", "Le plancher de l'étage est percé : on entend marcher au-dessus"], brute: ["Un plancher pourri cède sous plus de 100 kg : Dextérité DD 12, ou chute de 3 m, 3 (1d6) dégâts", "Une colonne branlante tombe si on la pousse : Force (Athlétisme) DD 15, ligne de 4,50 m"] },
};

/** Signe avant-coureur commun à ce genre de créatures, quand le peuplement n'en a pas pour ce terrain. */
export const DISTANCES = ["À une centaine de pas", "Un quart d'heure plus tôt", "Juste avant le prochain tournant", "Au dernier arrêt"];

/** Ce que font les occupants d'une salle, et comment passer sans se battre. Une issue par façon d'agir au moins. */
export const EN_SALLE: Record<Conduite, { guet: string[]; vie: string[]; chef: string[]; issue: string[] }> = {
  bande: {
    guet: ["Deux jouent aux dés, un troisième regarde vraiment la porte", "Celui de garde somnole, sa chaise calée contre la porte"], vie: ["Ils mangent, armes posées contre le mur", "Ils trient un butin et se disputent une paire de bottes"], chef: ["Le chef compte, et déteste être interrompu", "Le chef interroge l'un des siens, soupçonné de vol"],
    issue: ["Donner le mot de passe, entendu plus haut ou acheté 5 po au bourg", "Se dire envoyé par leur acheteur : Charisme (Tromperie) DD 13", "Offrir une part, ou un nom à voler : ils préfèrent l'or au sang"],
  },
  culte: {
    guet: ["Un novice récite ses leçons devant la porte, et se trompe", "Deux fidèles veillent, capuche baissée"], vie: ["Ils copient le même texte, chacun à sa table", "Ils préparent un bain d'eau et de cendre"], chef: ["Le rite a commencé : il s'achève dans dix minutes", "Le maître parle seul, et quelqu'un lui répond"],
    issue: ["Porter une robe prise plus haut, et se taire", "Interrompre le rite en renversant l'eau : sans lui, la moitié s'enfuit", "Prouver au novice que son maître ment : Charisme (Persuasion) DD 14"],
  },
  tribu: {
    guet: ["Le plus petit est de garde, les autres dorment", "Ils ont tendu un fil relié à une casserole"], vie: ["Ils se partagent un repas, et tout le monde crie", "Ils réparent des armes trop grandes pour eux"], chef: ["Le chef siège sur un tas de sacs, et rend la justice", "Le chef dort, et personne n'ose le réveiller"],
    issue: ["Offrir un repas : ils négocient toujours le ventre plein", "Défier le chef selon leur règle, à mains nues : les autres regardent", "Leur promettre d'éliminer ce qui les empêche d'aller plus loin"],
  },
  geant: {
    guet: ["Assis en travers du passage, un os à moitié taillé dans la main", "En grande conversation avec une chèvre attachée"], vie: ["Quelque chose de trop gros rôtit sur un feu trop petit", "Une sieste, et des ronflements qui font tomber le plâtre"], chef: ["Le plus fort s'ennuie, et cherche un prétexte", "Le plus fort recompte ses trophées, et perd le fil à sept"],
    issue: ["Apporter de la viande : le reste est oublié pendant une heure", "Les monter contre leurs voisins : Charisme (Tromperie) DD 12", "Passer pendant la sieste : Dextérité (Discrétion) DD 13"],
  },
  "mort-lent": {
    guet: ["Ils se tiennent de part et d'autre du passage, face au mur", "Ils font la ronde : un passage toutes les dix minutes"], vie: ["Ils attendent, rangés, qu'on les appelle", "Ils refont le même geste, sans outil dans les mains"], chef: ["Le plus ancien se lève quand on franchit le seuil, pas avant", "Une tête se tourne avec les lampes, le reste ne bouge pas"],
    issue: ["Ils n'attaquent que qui porte une arme en main ou touche au mort", "Prononcer le nom du mort, gravé plus haut : ils s'écartent", "Attendre la fin de la ronde, puis passer derrière eux"],
  },
  "mort-malin": {
    guet: ["Quelque chose recule dans le noir à mesure qu'on avance", "Une voix d'enfant demande si c'est l'heure"], vie: ["Des silhouettes sont debout dans le noir, tournées vers vous", "Une scène ancienne se rejoue sans bruit : un repas, puis une fuite"], chef: ["Le plus ancien demande des nouvelles de gens morts depuis cent ans", "Le plus ancien attend ce moment depuis longtemps, et prend son temps"],
    issue: ["Dire comment ils sont morts, ou rendre ce qui leur manque : la colère retombe", "Tenir une lumière vive devant soi : ils gardent leurs distances", "Refaire le geste qu'ils refont, jusqu'au bout"],
  },
  affame: {
    guet: ["Un corps bouge au milieu des autres, et fait semblant du contraire", "Un bruit de mastication s'arrête quand la lampe entre"], vie: ["On se dispute ce qui reste d'un corps", "Des cercueils servent de lits, le couvercle à portée de main"], chef: ["Une table est mise, et une place vous attend", "Le festin est fini, et la faim n'est pas passée"],
    issue: ["Jeter un corps ou de la viande, et refermer la porte", "Tenir la lumière haute et reculer ensemble : c'est l'isolé qui est attaqué", "Accepter l'invitation, manger une bouchée, et demander à partir : la règle les oblige"],
  },
  predateur: {
    guet: ["À l'affût, juste au-dessus du passage", "Retour de chasse : la route est barrée par une proie qu'on traîne"], vie: ["En plein sommeil, mais un œil reste ouvert", "En train de manger, avec un grognement à chaque pas de plus"], chef: ["Les petits sont au fond de la salle, et tout le reste compte moins", "La plus vieille bête ne chasse plus, mais personne ne l'approche", "Un tas d'os et de sacs déchirés, et quelque chose de couché dessus"],
    issue: ["Jeter de la viande vers la sortie, et longer le mur", "Reculer sans courir : la place est défendue, personne ne sera poursuivi", "Sagesse (Dressage) DD 13 pour passer sans provoquer"],
  },
  vermine: {
    guet: ["Ça grouille dans les murs, et ça sort si on frappe", "Le sol bouge quand la lampe approche"], vie: ["Un nid occupe tout un coin", "Les restes d'un repas disparaissent sous le nombre"], chef: ["Le nid est ici, des centaines d'œufs contre le mur", "La plus grosse barre le passage, les autres suivent"],
    issue: ["Une torche agitée les tient à 3 m", "Refermer la porte : ces bêtes ne savent pas l'ouvrir", "Laisser des vivres dans la salle d'avant"],
  },
  garde: {
    guet: ["Rien ne bouge, jusqu'à ce que quelqu'un dépasse la ligne au sol", "Leurs têtes suivent la lumière"], vie: ["Alignés, dos au mur, une place est vide", "Ils portent encore la poussière du premier jour"], chef: ["Debout devant ce qu'il faut garder, sans un pas depuis le premier jour", "Un ordre est gravé sur la poitrine, mot pour mot : « nul ne sort avec »"],
    issue: ["Obéir à la règle gravée au mur : « un seul à la fois »", "Porter l'insigne des bâtisseurs, trouvé plus haut", "Rester derrière la ligne : ils ne la franchissent pas"],
  },
  gelee: {
    guet: ["Le passage est plein, mais si clair qu'on dirait de l'air mouillé", "Ça goutte du plafond, une goutte à la fois"], vie: ["Un mur entier est recouvert, une poutre finit de s'y dissoudre", "Au ras du sol, dans l'eau, rien ne bouge encore"], chef: ["La masse occupe le fond de la salle, avec des objets dedans", "Des années de repas : la masse ne tient plus dans le couloir"],
    issue: ["Faire le tour : ça avance moins vite qu'un homme qui marche", "Jeter du cuir ou de la viande", "Attendre que ça se rétracte, une heure après avoir mangé"],
  },
  fielon: {
    guet: ["On compte les gens qui entrent, et on ricane", "Une statue mal imitée retient son souffle"], vie: ["L'ennui, et un insecte qu'on démonte patte à patte", "Un contrat est lu à voix haute, des mots changés au passage"], chef: ["L'air sent le soufre, et quelqu'un attend qu'on lui demande quelque chose", "Un cercle retient ce qui est au milieu, un trait est effacé"],
    issue: ["Refuser de parler : frapper le premier leur est interdit", "Proposer de rompre le lien qui les retient ici", "Reformer le cercle : Intelligence (Arcanes) DD 14"],
  },
  dragon: {
    guet: ["Un œil fermé, l'autre non, la queue en travers du passage", "Un casque roule d'une patte à l'autre, avec quelqu'un dedans autrefois"], vie: ["Le trésor est compté, pièce par pièce", "Des écailles frottent la roche pour briller"], chef: ["On attend que vous vous incliniez", "Le choix est déjà fait de celui d'entre vous qui restera comme serviteur"],
    issue: ["Flatter : Charisme (Persuasion) DD 14", "Offrir un bel objet, et promettre d'en rapporter un autre", "Dire où dort un rival"],
  },
  embusque: {
    guet: ["Au plafond, juste au-dessus de la pièce qui brille", "La forme et la couleur de la roche, exactement"], vie: ["Dans l'eau, et rien n'en dépasse", "Dans un renfoncement, derrière un tas d'os"], chef: ["Des années au même endroit : chaque bruit est connu", "Plus besoin de chasser, ce qui tombe suffit"],
    issue: ["Repérer l'affût, Sagesse (Perception) DD 14, puis passer de l'autre côté", "Lancer une pierre ou un sac : ce qui touche le sol est pris", "Laisser une proie déjà morte"],
  },
  guet: { guet: ["Deux gardes discutent de leur solde"], vie: ["Ils jouent aux cartes"], chef: ["Le capitaine écrit son rapport"], issue: ["Dire la vérité : ils cherchent un coupable, pas une bataille"] },
};

/** Quand toutes les issues propres à ces créatures ont déjà servi dans le même donjon. */
export const ISSUES_COMMUNES = [
  "Faire du bruit dans la salle d'avant, et passer pendant qu'on va voir",
  "Attendre dans le noir : la salle se vide un quart d'heure, à chaque ronde ou à chaque repas",
  "Bloquer la porte ou le passage derrière soi : Force (Athlétisme) DD 13, et personne ne suit",
];
