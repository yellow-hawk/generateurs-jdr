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
  veilleur: [
    s("haches", "Savoir qui a coupé des arbres ici, et avec quelle hache", "Lente et sévère. Chaque question prend une minute, et attend sa réponse", "Montrer ses mains et ses outils, et dire la vérité : Charisme (Persuasion) DD 13"),
    s("feu", "Éteindre tout ce qui brûle, lampes comprises", "Inquiète, puis violente devant une flamme", "Éteindre ses torches et le leur montrer. Ils indiquent alors un chemin, plus long d'une heure et sans danger"),
    s("racine", "Rester là : une bague de fer serre une racine et le tient sur place", "Douloureuse, prête à frapper ce qui approche du pied", "Couper la bague : Force (Athlétisme) DD 15, après avoir prévenu. Il s'en souviendra"),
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

/**
 * Ce que font les occupants d'une salle, et comment passer sans se battre. Les conditions entre crochets sont lues par donjon/phrases.ts :
 * `plusieurs`, `trois`, `chef`, `vivant`, famille (`poil`, `soie`, `ailes`), faits de la salle (`eau`, `haut`, `ciel`…), et faits posés par la scène (`>sieste`).
 * Chaque texte ne sert qu'une fois par donjon.
 */
export const EN_SALLE: Record<Conduite, { guet: string[]; vie: string[]; chef: string[]; issue: string[] }> = {
  bande: {
    guet: ["[trois] Deux jouent aux dés, un troisième regarde vraiment la porte", "[plusieurs] Celui de garde somnole, sa chaise calée contre la porte", "Quelqu'un siffle un air, et s'arrête au mauvais endroit"],
    vie: ["Une paire de bottes neuves fait trois fois le tour de la salle, pour s'habituer", "Un plan est tracé à la craie sur une planche, puis effacé du coude", "[plusieurs] Ils mangent, armes posées contre le mur", "[plusieurs] Ils trient un butin et se disputent une paire de bottes", "[plusieurs] L'un recoud la manche d'un autre, en racontant le dernier coup", "[plusieurs] Un bras de fer est en cours, les paris sont ouverts", "Une lame passe sur la pierre à aiguiser, lentement", "[plusieurs] Une lettre est lue à voix haute, pour ceux qui ne savent pas lire", "Des bottes sèchent, et leur propriétaire est pieds nus"],
    chef: ["[chef] Le chef compte, et déteste être interrompu", "[chef plusieurs] Le chef interroge l'un des siens, soupçonné de vol", "[chef] Le chef essaie un manteau volé, trop grand d'une taille"],
    issue: ["Donner le mot de passe, entendu plus haut ou acheté 5 po au bourg", "Se dire envoyé par leur acheteur : Charisme (Tromperie) DD 13", "Offrir une part, ou un nom à voler : ils préfèrent l'or au sang", "Soigner une dent qui empêche l'un d'eux de dormir : Sagesse (Médecine) DD 12", "Annoncer que le guet arrive : Charisme (Tromperie) DD 14, et ils filent par l'autre côté", "Jouer le passage aux dés : ils tiennent parole, tant que les autres regardent", "Parler d'un coup plus gros, ailleurs, ce soir : Charisme (Persuasion) DD 13"],
  },
  culte: {
    guet: ["[>novice] Un novice récite ses leçons devant la porte, et se trompe", "[plusieurs] Deux fidèles veillent, capuche baissée", "Une clochette est tenue à la main, prête à sonner"],
    vie: ["[plusieurs] Ils copient le même texte, chacun dans son coin", "Un baquet d'eau et de cendre est prêt, personne n'y entre encore", "[plusieurs] Ils jeûnent, assis en rond, et l'un d'eux triche", "[plusieurs] Une confession publique est en cours, la faute est minuscule", "Des masques sont repeints, un par un", "[plusieurs] Ils répètent un salut compliqué, sans y arriver ensemble", "Quelqu'un prie à genoux, un caillou sous chaque rotule"],
    chef: ["[chef >rite] Le rite a commencé : il s'achève dans dix minutes", "[chef] Le maître parle seul, et quelqu'un lui répond", "[chef plusieurs] Le maître demande un volontaire, et personne ne lève la main"],
    issue: ["Porter une robe prise plus haut, et se taire", "[rite] Interrompre le rite en renversant l'eau : sans lui, la moitié s'enfuit", "[novice] Prouver au novice que son maître ment : Charisme (Persuasion) DD 14", "Demander à être initié : ils vous font attendre dans la salle d'avant", "Finir la prière à leur place, sans une faute : Intelligence (Religion) DD 12", "Souffler les cierges : dans le noir, ils se taisent et ne bougent plus", "Dire que leur maître les demande : Charisme (Tromperie) DD 13", "Montrer une marque dessinée à la cendre sur sa paume : Charisme (Tromperie) DD 12"],
  },
  tribu: {
    guet: ["[plusieurs] Le plus petit est de garde, les autres dorment", "Un fil est tendu à hauteur de cheville, relié à une casserole", "Une tête dépasse, se cache, puis dépasse encore"],
    vie: ["[plusieurs] Ils se partagent un repas, et tout le monde crie", "Des armes volées sont réparées avec de la ficelle", "Une marmite trop grande sert de cachette, le couvercle remue", "[plusieurs] Un nouveau apprend les règles, à coups de coude", "[plusieurs] On échange des boutons contre des dents, et le cours monte", "Un butin est rangé par couleur, avec beaucoup de sérieux", "[plusieurs] Ils font la course assis, sur des boucliers", "[plusieurs] Un tatouage est en cours, et celui qui tient l'aiguille rit trop"],
    chef: ["[chef] Le chef siège sur un tas de sacs, et rend la justice", "[chef plusieurs] Le chef dort, et personne n'ose le réveiller", "[chef plusieurs] Le chef se fait raconter sa propre victoire, et corrige les détails"],
    issue: ["Offrir un repas : ils négocient toujours le ventre plein", "[chef] Défier le chef selon leur règle, à mains nues : les autres regardent", "Leur promettre d'éliminer ce qui les empêche d'aller plus loin", "Échanger un objet brillant contre le passage : Charisme (Persuasion) DD 11", "Crier un ordre dans leur langue, avec l'habitude d'être obéi : Charisme (Intimidation) DD 13", "[plusieurs] Rendre à l'un d'eux ce qu'un autre lui a pris : la dispute dure dix minutes", "Lâcher une poule ou un sac de billes : tout le monde court après", "Se présenter comme des marchands d'armes : ils veulent voir, et posent les leurs"],
  },
  geant: {
    guet: ["Assis en travers du passage, un os à moitié taillé dans la main", "En grande conversation avec une chèvre attachée", "Debout, le front contre le mur, à compter jusqu'à cinq"],
    vie: ["Quelque chose de trop gros rôtit sur un feu trop petit", "[>sieste] Une sieste, et des ronflements qui font trembler le sol", "[plusieurs] Un concours est en cours : soulever un rocher d'une seule main", "Une botte est essayée, trois tailles trop petite", "[plusieurs] On cherche qui a mangé la part de l'autre", "Un tonneau sert de gobelet, et il est vide", "Une épine est restée dans un talon, hors de portée des gros doigts"],
    chef: ["Le plus fort s'ennuie, et cherche un prétexte", "Le plus fort recompte ses trophées, et perd le fil à sept", "Le plus fort garde le meilleur coin, et le fait savoir"],
    issue: ["Apporter de la viande : le reste est oublié pendant une heure", "[plusieurs] Les monter l'un contre l'autre : Charisme (Tromperie) DD 12", "[sieste] Passer pendant la sieste : Dextérité (Discrétion) DD 13", "Tomber de façon ridicule : ils rient, et oublient pourquoi ils étaient fâchés", "Perdre de peu un concours de force contre eux : Charisme (Représentation) DD 12", "Indiquer un troupeau, loin d'ici : Charisme (Persuasion) DD 12", "Retirer une épine ou une arête : Sagesse (Médecine) DD 11, et la dette est payée d'un passage", "Poser une devinette : ils ne bougent plus tant qu'ils cherchent"],
  },
  "mort-lent": {
    guet: ["[plusieurs] Ils se tiennent de part et d'autre du passage, face au mur", "[>ronde] Une ronde passe toutes les dix minutes, au même pas", "Une lampe éteinte est tenue à bout de bras, depuis des années"],
    vie: ["[plusieurs] Ils attendent, rangés, qu'on les appelle", "Le même geste revient sans fin, sans outil dans les mains", "[plusieurs] Ils sont serrés face au mur du fond, comme dans une file", "[plusieurs] Ils portent à plusieurs une charge qui n'existe plus", "Une main gratte la pierre, toujours au même endroit", "[plusieurs] L'un est tombé, les autres marchent dessus sans dévier", "Une mâchoire s'ouvre et se ferme, sans un son"],
    chef: ["[chef] Le plus ancien se lève quand on franchit le seuil, pas avant", "Une tête se tourne avec les lampes, le reste ne bouge pas", "[chef plusieurs] Les autres s'écartent quand le plus ancien avance"],
    issue: ["Garder les armes au fourreau, et ne toucher à aucun mort : ils n'attaquent que les autres", "[tombeau] Prononcer le nom du mort, gravé plus haut : ils s'écartent", "[ronde] Attendre la fin de la ronde, puis passer derrière eux", "Marcher à leur pas, sans parler : Dextérité (Discrétion) DD 12, et ils vous comptent parmi les leurs", "Poser une pièce au sol, comme pour le passeur : ils la regardent, et rien d'autre", "Tracer une ligne de sel : ils la longent pendant une minute avant de la franchir", "Couvrir les lampes : sans lumière, aucune tête ne se tourne", "Fermer les yeux du plus proche : Intelligence (Religion) DD 12, les autres s'arrêtent le temps du geste"],
  },
  "mort-malin": {
    guet: ["Quelque chose recule dans le noir à mesure qu'on avance", "Une voix d'enfant demande si c'est l'heure", "On appelle à l'aide, toujours du même endroit"],
    vie: ["[plusieurs] Des silhouettes sont debout, tournées vers vous", "[>geste] Une scène ancienne se rejoue sans bruit : un repas, puis une fuite", "Des murmures donnent les noms de ceux qui entrent", "Un air de danse, très lent, sans musicien", "Un visage apparaît dans tout ce qui brille", "Les ombres du groupe ne bougent pas en même temps que lui"],
    chef: ["Le plus ancien demande des nouvelles de gens morts depuis cent ans", "Le plus ancien attend ce moment depuis longtemps, et prend son temps", "Le plus ancien raconte sa mort, et change la fin à chaque fois"],
    issue: ["Dire comment ils sont morts, ou rendre ce qui leur manque : la colère retombe", "Tenir une lumière vive devant soi : ils gardent leurs distances", "[geste] Refaire le geste qu'ils refont, jusqu'au bout", "Répondre à chaque question par une question : ils se lassent les premiers", "Promettre une tombe, et poser la première pierre : Intelligence (Religion) DD 12", "Baisser les yeux : ils cherchent un regard, et passent au suivant", "Dire son propre nom à l'envers : ils le répètent, et ne savent plus qui appeler"],
  },
  affame: {
    guet: ["Un corps étendu bouge, puis fait semblant du contraire", "Un bruit de mastication s'arrête quand la lampe entre", "Une odeur est reniflée, longuement, derrière l'angle"],
    vie: ["[plusieurs] On se dispute ce qui reste d'un corps", "[tombes] Des cercueils servent de lits, le couvercle à portée de main", "Des os rongés sont remis en ordre, par habitude", "Des habits de fête, et du sang aux manches", "[plusieurs] Une main passe de l'un à l'autre, comme un plat", "Un reste de prière est marmonné, la bouche pleine"],
    chef: ["[>invitation] Une table est mise, et une place vous attend", "Le festin est fini, et la faim n'est pas passée", "[plusieurs] Le plus vieux se sert le premier, les autres attendent en tremblant"],
    issue: ["Jeter un corps ou de la viande, et refermer derrière soi", "Tenir la lumière haute et reculer ensemble : c'est l'isolé qui est attaqué", "[invitation] Accepter l'invitation, manger une bouchée, et demander à partir : la règle les oblige", "Se frotter de terre et de graisse rance : Sagesse (Survie) DD 12, et l'odeur ne les attire plus", "Lire un nom sur une vieille bague, et le dire : l'un d'eux hésite, et retient les autres", "Frapper du métal à coups réguliers : le bruit les tient à distance dix minutes"],
  },
  predateur: {
    guet: ["[soie !haut !ciel] À l'affût, juste au-dessus du passage", "[!soie] À l'affût, couché dans l'ombre du passage", "Une proie est traînée en travers de la salle", "[ailes] Un nid de branches et d'armures occupe un angle"],
    vie: ["[!soie] En plein sommeil, mais un œil reste ouvert", "[!soie] En train de manger, avec un grognement à chaque pas de plus", "[poil] Une patte blessée se lèche, longuement", "[poil plusieurs] Deux se battent pour jouer, et tout tombe autour", "[poil] Un museau suit votre odeur au ras du sol", "[poil] Des griffes s'aiguisent contre la pierre", "[soie] Un fil est retendu, patte après patte", "[soie] Un paquet gigote encore, et rien ne se presse", "[soie] Tout est immobile, sauf un fil qui vibre sous vos pas", "[soie] Une poche d'œufs est déplacée avec soin", "[soie plusieurs] Une file descend le mur, sans un bruit", "[ailes] Des ailes s'étirent, d'un mur à l'autre", "[ailes] Une plume est lissée, puis une autre, sans vous quitter des yeux", "[ailes] Un os est lâché de haut, pour l'ouvrir", "Des restes sont enterrés, puis déterrés, puis enterrés encore"],
    chef: ["Les petits sont au fond de la salle, et tout le reste compte moins", "La plus vieille bête ne chasse plus, mais rien ne l'approche", "Un tas d'os et de sacs déchirés, et quelque chose de couché dessus"],
    issue: ["Jeter de la viande vers la sortie, et longer le mur", "Reculer sans courir : la place est défendue, personne ne sera poursuivi", "[poil] Montrer ses mains vides et attendre : Sagesse (Dressage) DD 13", "Agiter une torche : tout recule à 6 m, tant qu'elle brûle", "[soie] Couper les fils un par un, du haut vers le bas : Dextérité (Discrétion) DD 12", "Passer un par un, sans croiser le regard : Dextérité (Discrétion) DD 13", "Imiter le cri de plus gros que soi : Sagesse (Survie) DD 13", "[ailes] Longer les murs, sous les pierres qui dépassent : rien ne peut plonger"],
  },
  vermine: {
    guet: ["Ça grouille dans les murs, et ça sort si on frappe", "Le sol bouge quand la lampe approche"],
    vie: ["Un nid occupe tout un coin", "Les restes d'un repas disparaissent sous le nombre", "Un sac remue tout seul, au milieu de la salle", "Des centaines d'yeux renvoient la lampe, puis s'éteignent", "Une colonne traverse la salle, chargée de miettes"],
    chef: ["Le nid est ici, des centaines d'œufs contre le mur", "[plusieurs] La plus grosse barre le passage, les autres suivent"],
    issue: ["Agiter une torche : tout reste à 3 m", "Refermer la porte ou boucher le trou : ces bêtes ne savent pas ouvrir", "Laisser des vivres dans la salle d'avant", "Traverser vite, sans s'arrêter : elles ne poursuivent pas au-delà de la salle", "Enfumer la salle dix minutes : elle se vide"],
  },
  garde: {
    guet: ["[>ligne] Rien ne bouge, jusqu'à ce que quelqu'un dépasse la ligne au sol", "Les têtes suivent la lumière", "Un bras se lève, paume ouverte : halte"],
    vie: ["[plusieurs] Alignés, dos au mur, une place est vide", "La poussière du premier jour est encore sur les épaules", "[plusieurs] Un genou à terre, tous tournés vers le fond", "Un bras s'est détaché, et garde sa place par terre", "Une toile d'araignée relie un casque au mur, intacte", "Un grincement, une fois par minute, comme une horloge", "Une inscription est refaite au burin, lettre après lettre, depuis longtemps", "[plusieurs] La relève a lieu sous vos yeux : l'un avance d'un pas, l'autre recule"],
    chef: ["Debout devant ce qu'il faut garder, sans un pas depuis le premier jour", "Un ordre est gravé sur la poitrine, mot pour mot : « nul ne sort avec »", "Une main de pierre est posée à plat sur la porte du fond"],
    issue: ["Obéir à la règle gravée au mur : « un seul à la fois »", "Porter l'insigne des bâtisseurs, trouvé plus haut", "[ligne] Rester derrière la ligne : ils ne la franchissent pas", "Avancer à reculons : l'ordre parle de ceux qui entrent, pas de ceux qui sortent", "Poser ses armes à l'entrée : l'ordre ne vise que les gens armés", "Dire « repos » dans la langue des bâtisseurs : Intelligence (Histoire) DD 14", "Couvrir leurs yeux d'un linge : Dextérité (Discrétion) DD 13, un seul essai", "Effacer un mot de l'ordre gravé : Intelligence (Arcanes) DD 14"],
  },
  gelee: {
    guet: ["Le passage est plein, mais si clair qu'on dirait de l'air mouillé", "[!ciel] Ça goutte de la voûte, une goutte à la fois"],
    vie: ["Un mur entier est recouvert, et la pierre s'y creuse", "[eau] Au ras du sol, dans l'eau, rien ne bouge encore", "Une épée flotte à hauteur d'homme, sans personne pour la tenir", "Une flaque remonte la pente, sans se presser", "Une fente du mur se remplit, puis déborde", "Un squelette avance debout, porté de l'intérieur", "Une botte se dissout, et la boucle tombe la dernière"],
    chef: ["La masse occupe le fond de la salle, avec des objets dedans", "Des années de repas : la masse ne tient plus dans le couloir"],
    issue: ["Faire le tour : ça avance moins vite qu'un homme qui marche", "Jeter du cuir ou de la viande, le plus loin possible", "Attendre que ça se rétracte, une heure après avoir mangé", "Semer du sel ou de la chaux : ça contourne", "Monter sur un meuble ou une pierre : ça cherche d'abord au sol", "Poser une torche au sol : ça hésite une minute", "Lancer un sac de grain contre le mur d'en face : ça suit ce qui tombe"],
  },
  fielon: {
    guet: ["Quelqu'un compte ceux qui entrent, et ricane", "Une statue mal imitée retient son souffle"],
    vie: ["L'ennui, et un insecte qu'on démonte patte à patte", "Un contrat est lu à voix haute, des mots changés au passage", "Une longue liste de noms est recopiée, le vôtre est en bas", "Des chaînes tintent, sans personne au bout", "Une partie d'échecs est en cours, et les pièces saignent"],
    chef: ["L'air sent le soufre, et quelqu'un attend qu'on lui demande quelque chose", "[>cercle] Un cercle retient ce qui est au milieu, un trait est effacé"],
    issue: ["Refuser de parler : frapper le premier leur est interdit", "Proposer de rompre le lien qui les retient ici", "[cercle] Reformer le cercle : Intelligence (Arcanes) DD 14", "Offrir un secret vrai : il vaut plus que de l'or", "Dire la formule de renvoi, même mal : Intelligence (Religion) DD 13, et ils reculent d'une salle", "Demander à lire le contrat en entier : cela prend une heure, et ils y sont tenus"],
  },
  dragon: {
    guet: ["Un œil fermé, l'autre non, la queue en travers du passage", "Un casque roule d'une patte à l'autre, avec quelqu'un dedans autrefois"],
    vie: ["Un trésor est compté, pièce par pièce", "Des écailles frottent la roche pour briller", "Une histoire est racontée à voix haute, et l'orateur en est le héros"],
    chef: ["On attend que vous vous incliniez", "Le choix est déjà fait de celui d'entre vous qui restera comme serviteur", "Une seule pièce manque au trésor, et tout le monde est soupçonné"],
    issue: ["Flatter : Charisme (Persuasion) DD 14", "Offrir un bel objet, et promettre d'en rapporter un autre", "Dire où dort un rival", "Demander à servir une saison : l'offre est acceptée, et le passage avec", "Chanter ses victoires, vraies ou non : Charisme (Représentation) DD 13"],
  },
  embusque: {
    guet: ["[!haut !ciel] À la voûte, juste au-dessus de quelque chose qui brille", "La forme et la couleur de la roche, exactement"],
    vie: ["[eau] Dans l'eau, et rien n'en dépasse", "Dans un renfoncement, derrière un tas d'os", "[!haut !ciel] Collé à la voûte, replié comme un drap", "Un rocher de trop, au milieu de la salle", "Derrière une fissure, deux yeux au ras du sol", "À demi enfoui, seul un bout de carapace dépasse", "Un appât de viande fraîche, posé trop en évidence"],
    chef: ["Des années au même endroit : chaque bruit est connu", "Plus besoin de chasser, ce qui tombe suffit"],
    issue: ["Repérer l'affût, Sagesse (Perception) DD 14, puis passer de l'autre côté", "Lancer une pierre ou un sac : ce qui touche le sol est pris", "Laisser une proie déjà morte", "Passer au ras du mur opposé : Dextérité (Discrétion) DD 12", "Rouler un tonneau ou une pierre devant soi : le premier mouvement est frappé, pas le second", "Enfumer la salle : tout se replie pour une heure", "Attendre que l'affût lâche une autre proie : une heure, sans bruit"],
  },
  veilleur: { guet: ["Deux troncs barrent le passage, ils n'y étaient pas hier"], vie: ["Des feuilles bougent sans vent"], chef: ["Le plus vieux ouvre un œil dans l'écorce"], issue: ["Éteindre ses torches et passer sans rien casser"] },
  guet: { guet: ["Deux gardes discutent de leur solde"], vie: ["Ils jouent aux cartes"], chef: ["Le capitaine écrit son rapport"], issue: ["Dire la vérité : ils cherchent un coupable, pas une bataille"] },
};

/** Quand toutes les issues propres à ces créatures ont déjà servi dans le même donjon. */
export const ISSUES_COMMUNES = [
  "[vivant !gelee] Faire du bruit dans la salle d'avant, et passer pendant qu'on va voir",
  "[vivant !gelee] Attendre dans le noir : la salle se vide un quart d'heure, à chaque repas",
  "[!esprit !gelee] Bloquer la porte ou le passage derrière soi : Force (Athlétisme) DD 13, et personne ne suit",
];

/** Familles de créatures : une araignée ne lèche pas sa patte. */
const FAMILLES: Record<string, string> = {
  loup: "poil", worg: "poil", "loup-sanguinaire": "poil", "ours-noir": "poil", "ours-brun": "poil", hibours: "poil", molosse: "poil",
  "araignee-loup": "soie", araignee: "soie", ettercap: "soie", phase: "soie", drider: "soie", harpie: "ailes", gargouille: "ailes", manticore: "ailes", vouivre: "ailes", chimere: "ailes",
  ombre: "esprit", spectre: "esprit", "ame-en-peine": "esprit", "feu-follet": "esprit",
};
export const familleDe = (id: string): string | undefined => FAMILLES[id];
