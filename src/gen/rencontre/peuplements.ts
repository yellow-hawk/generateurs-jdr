// Qui vit avec qui, où, et de quoi. Un peuplement sert aux donjons (occupants) et aux rencontres (groupe cohérent).
// Textes et associations : choix du projet. Les créatures viennent du bestiaire (SRD 5.2.1).
import type { TypeDonjon } from "../../core/donjon";
import { CREATURE, type Conduite, type Terrain } from "./bestiaire";
import { budget, meilleur, type Composition } from "./budget";

export interface Peuplement {
  id: string;
  /** « des kobolds ». */
  nom: string;
  /** « les kobolds », en tête de phrase ou après un verbe. */
  les: string;
  /** Genre des membres : « ils » ou « elles ». */
  genre: "f" | "m";
  /** Nom court pour les étiquettes et les réglages (« kobolds »). */
  court: string;
  membres: string[];
  /** Terrains, s'ils ne sont pas ceux de sa première créature. */
  terrains?: Terrain[];
  chefs: string[];
  conduite: Conduite;
  /** Types de donjon où ils s'installent, avec la raison. */
  lieux: Partial<Record<TypeDonjon, string>>;
  /** Ce qu'on voit, entend ou sent dans les salles qu'ils tiennent. Une phrase chacune, lisible aux joueurs. */
  signes: string[];
  /** Signe avant-coureur, dehors : une piste, un bruit, une chose laissée. */
  piste: string[];
  /** Comment ils boivent, mangent et dorment. Absent pour qui n'en a pas besoin. */
  boire?: string;
  manger?: string;
  dormir?: string;
  /** Pas de besoins : ce qui les tient là. */
  tient?: string;
  /** Peut servir de voisin discret, à côté d'un occupant principal. */
  voisin?: boolean;
  /** Installé par les bâtisseurs : jamais occupant de passage. */
  gardien?: boolean;
  /** Une faction du carnet peut les employer. */
  faction?: boolean;
  /** Seulement pour les rencontres, pas dans un donjon. */
  dehors?: boolean;
  niveaux?: [number, number];
}

const P: Peuplement[] = [
  {
    id: "kobolds", nom: "des kobolds", les: "les kobolds", genre: "m", court: "kobolds", conduite: "tribu", membres: ["kobold", "mille-pattes", "rat-geant", "scorpion"], chefs: ["dragonnet-noir", "dragonnet-blanc", "dragonnet-rouge", "dragon-blanc", "dragon-noir", "dragon-rouge"],
    lieux: { mine: "les galeries basses sont à leur taille, et le métal plaît à leur maître", grotte: "un dragon a choisi la grotte, ils sont venus le servir", tombeau: "le tombeau est sec, et personne n'y descend", fort: "les murs les protègent du soleil et des voisins" },
    piste: ["des empreintes griffues, pas plus longues qu'une main, croisent le chemin", "un caillou roule du haut du talus, puis un autre, pour vous jauger"],
    signes: ["[!eau !jonche] De petites empreintes griffues se croisent dans la poussière.", "Une odeur de lézard et de fumée froide colle aux murs.", "Des ficelles tendues au ras du sol portent des coquilles d'escargot.", "Des os rongés sont rangés par taille le long du mur."],
    boire: "envoient les plus jeunes à l'eau, deux par deux", manger: "mangent rats, racines et chèvres volées", dormir: "dorment en tas, autour des braises",
  },
  {
    id: "gobelins", nom: "des gobelins", les: "les gobelins", genre: "m", court: "gobelins", conduite: "tribu", membres: ["gobelin-larbin", "gobelin", "worg", "gobelours"], chefs: ["chef-gobelin", "gobelours-rodeur"],
    lieux: { grotte: "la grotte a deux sorties et donne sur un chemin fréquenté", mine: "les mineurs ont laissé des outils et des portes solides", fort: "il reste assez de murs pour jouer au seigneur", repaire: "les anciens occupants ont fui en laissant leurs réserves", temple: "personne du pays n'ose plus entrer dans le temple" },
    piste: ["un épouvantail porte les habits d'un vrai voyageur", "un chien aboie, un rire lui répond"],
    signes: ["Des insultes sont gravées sur le mur, à hauteur de genou.", "Une odeur de chien mouillé et de graisse brûlée flotte dans l'air.", "Des sacs éventrés traînent, marqués de noms de marchands.", "On entend un rire aigu, puis plus rien."],
    boire: "se battent pour passer les premiers à l'eau", manger: "vivent de ce qu'ils volent sur la route", dormir: "dorment dans des nids de chiffons",
  },
  {
    id: "hobgobelins", nom: "une troupe de hobgobelins", les: "les hobgobelins", genre: "m", court: "hobgobelins", conduite: "tribu", membres: ["hobgobelin", "gobelin", "worg", "ogre", "troll"], chefs: ["capitaine-hobgobelin"],
    lieux: { fort: "ils cherchaient une place forte, et ont remis les défenses en état", mine: "ils fondent le métal de la mine pour armer une troupe plus grande" },
    piste: ["des bornes ont été repeintes en rouge, à intervalles réguliers", "un feu de camp éteint est recouvert de terre, les cailloux remis en place"],
    signes: ["[!eau !jonche] Le sol est balayé et les armes rangées contre le mur, pointe en bas.", "Un tour de garde est tracé à la craie, avec six colonnes.", "On entend un ordre bref, puis des pas au même rythme.", "[!mine] Une bannière rouge neuve cache un ancien blason."],
    boire: "font une corvée d'eau matin et soir", manger: "tiennent des réserves pour un mois, comptées chaque soir", dormir: "dorment en rang, bottes au pied du lit",
  },
  {
    id: "gnolls", nom: "une bande de gnolls", les: "les gnolls", genre: "m", court: "gnolls", conduite: "tribu", membres: ["gnoll", "dretch"], chefs: ["vrock"], niveaux: [1, 8],
    lieux: { fort: "ils ont mangé la garnison, puis sont restés", grotte: "la grotte leur sert de garde-manger entre deux chasses" },
    piste: ["des vautours tournent, mais ne se posent pas", "une carcasse de cheval est ouverte au milieu du passage, encore tiède"],
    signes: ["[!bas] Des lambeaux de viande pendent à des crochets, trop haut pour des chiens.", "[!eau !jonche] Le sol colle sous les pieds, et l'air sent le fauve.", "Des os fendus en long couvrent un coin entier."],
    boire: "lapent l'eau sur place, sans rien pour la porter", manger: "chassent la nuit, et rapportent leurs prises vivantes", dormir: "dorment le jour, repus",
  },
  {
    id: "grimlocks", nom: "des grimlocks", les: "les grimlocks", genre: "m", court: "grimlocks", conduite: "tribu", membres: ["grimlock", "sombre-mante"], chefs: ["minotaure", "manteleur"],
    lieux: { grotte: "ils viennent de plus bas, chassés par quelque chose", mine: "les mineurs ont percé leur territoire sans le savoir" },
    piste: ["un clic de langue répond au bruit de vos pas", "les champignons du bord ont été cueillis, au ras du pied"],
    signes: ["[!feu !lampe !jour] Rien n'a brûlé ici depuis longtemps, et pourtant quelqu'un y vit.", "Les parois sont polies à hauteur de main, comme par des doigts.", "Un clic de langue répond au bruit de vos pas."],
    boire: "trouvent l'eau au bruit", manger: "ramassent champignons et poissons aveugles", dormir: "dorment assis, le dos à la roche",
  },
  {
    id: "bandits", nom: "des bandits", les: "les bandits", genre: "m", court: "bandits", conduite: "bande", faction: true, membres: ["bandit", "malfrat", "eclaireur", "berserker", "veteran", "gladiateur"], chefs: ["capitaine", "chef-malfrat", "espion", "gladiateur", "assassin", "capitaine-pirate"],
    lieux: { repaire: "l'endroit est fait pour qu'on n'y vienne pas par hasard", fort: "la route passe sous les murs, et la garnison est partie", mine: "une mine fermée, c'est un toit et des caches sans loyer", grotte: "la grotte tient vingt hommes et se surveille d'un seul rocher", temple: "les gens du pays croient le temple hanté, et eux entretiennent la rumeur" },
    piste: ["un berger fait demi-tour en vous voyant, et presse ses bêtes", "une branche fraîchement coupée barre la moitié du passage"],
    signes: ["[!etroit !eau !table !ciel] Une table porte des cartes, des gobelets et une chandelle encore molle.", "Des ballots de laine s'entassent, leurs plombs de douane arrachés.", "Quelqu'un tousse derrière le mur, puis se tait.", "[!feu] Un mot est écrit au charbon : « pas de feu après la ronde »."],
    boire: "tirent leur eau sur place, pour ne pas se montrer au village", manger: "achètent du pain à quelqu'un du bourg, trop cher", dormir: "dorment à tour de rôle, sur des paillasses",
  },
  {
    id: "deserteurs", nom: "des déserteurs", les: "les déserteurs", genre: "m", court: "déserteurs", conduite: "bande", faction: true, membres: ["fantassin", "veteran", "eclaireur", "gladiateur"], chefs: ["capitaine-garde", "gladiateur", "assassin"],
    lieux: { fort: "ils y ont servi, et connaissent chaque porte", repaire: "ils attendent que l'armée cesse de les chercher", mine: "ils comptent passer l'hiver au sec" },
    piste: ["un bouton d'uniforme brille dans la poussière", "des latrines de campagne ont été creusées, trop près du chemin"],
    signes: ["Des uniformes sèchent sur une corde, leurs insignes décousus.", "Des lances sont rangées en faisceau, comme dans un camp.", "Une lettre commencée dit : « ma chère mère », et rien d'autre."],
    boire: "remplissent les gourdes à l'aube", manger: "ont des rations pour dix jours, et le savent", dormir: "dorment tout habillés",
  },
  {
    id: "culte", nom: "un culte", les: "les cultistes", genre: "m", court: "cultistes", conduite: "culte", faction: true, membres: ["cultiste", "fanatique", "diablotin", "dretch", "magmin", "molosse", "diable-barbu", "diable-barbele"], chefs: ["mage", "fanatique", "diable-barbele", "diable-chaines", "vrock"],
    lieux: { temple: "l'autel sert encore, pour un autre maître", tombeau: "ils veulent réveiller ou voler celui qui dort au fond", repaire: "ils ont besoin d'un lieu où l'on n'entend pas crier", grotte: "la roche porte un signe plus vieux que leur culte" },
    piste: ["un signe à la cendre est tracé sur chaque troisième arbre ou chaque troisième mur", "un chant à voix basse, puis un silence quand vous approchez"],
    signes: ["Des coulures de cire rouge descendent le long du mur.", "[!ciel] L'encens cache mal une odeur de sang.", "Des voix basses répètent la même phrase, sans reprendre haleine.", "[!eau !jonche !etroit] Un cercle est tracé à la cendre, une seule trace de pas le coupe."],
    boire: "bénissent l'eau avant de la boire", manger: "jeûnent le jour, et mangent une bouillie le soir", dormir: "dorment peu, sur la pierre",
  },
  {
    id: "geants", nom: "des ogres et leurs cousins", les: "les ogres", genre: "m", court: "ogres et trolls", conduite: "geant", membres: ["ogre", "troll", "geant-collines", "geant-pierre"], chefs: ["ettin", "troll", "geant-collines", "geant-pierre", "geant-givre", "geant-feu"], niveaux: [2, 10],
    lieux: { grotte: "l'entrée est assez large pour eux, et le troupeau d'en bas tout près", fort: "ils ont défoncé la porte, et s'y trouvent bien" },
    piste: ["une clôture entière a été arrachée, les piquets avec", "une odeur de viande grillée, et une botte vide sur le bas-côté"],
    signes: ["[!jonche] Une empreinte de pied nu, longue comme un bras, marque le sol.", "[!bas] Un tronc d'arbre est posé contre le mur, écorcé par l'usage.", "Une carcasse de bœuf est pliée en deux dans un coin.", "Un ronflement fait trembler l'air."],
    boire: "boivent à même le bassin", manger: "volent du bétail, une bête tous les deux jours", dormir: "dorment n'importe où, longtemps",
  },
  {
    id: "veilleurs", nom: "les morts du lieu", les: "les morts du lieu", genre: "m", court: "squelettes et momies", conduite: "mort-lent", gardien: true, membres: ["squelette", "squelette-minotaure", "mains", "momie", "necrophage"], chefs: ["necrophage", "momie", "ame-en-peine"],
    lieux: { tombeau: "les bâtisseurs les ont liés à la garde du mort", temple: "les derniers prêtres ont juré de veiller, et veillent encore", fort: "la garnison est morte à son poste, et ne l'a pas quitté" },
    piste: ["la poussière est foulée, toujours dans le même sens"],
    signes: ["Des silhouettes sont assises contre le mur, trop droites pour dormir.", "[!eau !jonche !ciel !poussiere] La poussière est épaisse, sauf sur un chemin de ronde bien net.", "[!jour] Un cliquetis sec vient du noir, régulier.", "Des armes anciennes sont graissées de frais."],
    tient: "un serment les tient là ; ils n'ont ni faim ni soif et ne poursuivent personne dehors",
  },
  {
    id: "goules", nom: "des goules", les: "les goules", genre: "f", court: "goules", conduite: "affame", membres: ["goule", "bleme"], chefs: ["bleme", "vampirien"], voisin: true, niveaux: [1, 8],
    lieux: { tombeau: "elles ont creusé depuis le cimetière, d'une tombe à l'autre", temple: "l'ossuaire du temple les a attirées" },
    piste: ["des tombes fraîches sont ouvertes, la terre rejetée de l'intérieur", "les chiens du voisinage se taisent tous ensemble"],
    signes: ["[tombes] Des couvercles de tombes sont poussés de l'intérieur.", "[!eau !jonche] Des dalles sont soulevées, la terre rejetée par en dessous.", "Des os portent des marques de dents, humaines.", "Une odeur douce et lourde prend à la gorge."],
    tient: "la faim des morts les tient près des tombes ; elles ne boivent pas et ne dorment pas",
  },
  {
    id: "ombres", nom: "des ombres et des spectres", les: "les ombres", genre: "f", court: "ombres et spectres", conduite: "mort-malin", membres: ["ombre", "spectre"], chefs: ["ame-en-peine"], voisin: true, niveaux: [1, 10],
    lieux: { tombeau: "ceux qui ont voulu voler le mort sont restés avec lui", temple: "les fidèles sont morts ici le même soir", mine: "les mineurs de l'éboulement n'ont jamais eu de tombe", fort: "le siège s'est fini par un massacre" },
    piste: ["les ombres de vos lampes sont une de trop", "le froid tombe d'un coup, l'haleine se voit"],
    signes: ["Le froid tombe d'un coup, l'haleine se voit.", "[!ciel !airfroid] La flamme des lampes se couche, sans courant d'air.", "Une ombre reste sur le mur, sans personne devant."],
    tient: "une mort sans sépulture les tient là ; elles fuient la lumière du jour",
  },
  {
    id: "releves", nom: "des morts relevés", les: "les morts relevés", genre: "m", court: "zombies", conduite: "mort-lent", membres: ["zombie", "zombie-ogre", "mains"], chefs: ["necrophage", "momie", "golem-chair"],
    lieux: { tombeau: "quelqu'un relève les morts pour vider le tombeau à sa place", mine: "un nécromant a fait reprendre le travail aux mineurs morts", temple: "la crypte a été profanée, et les morts sont montés" },
    piste: ["des traînées de pieds nus vont droit devant, sans éviter les flaques", "une odeur de terre retournée, sans jardin autour"],
    signes: ["[!eau !jonche] Des traînées de pieds nus vont toutes dans le même sens.", "Des pelles usées reposent dans des mains mortes.", "Un choc sourd se répète, comme un corps qui bute contre une porte."],
    tient: "quelqu'un leur a donné un ordre, et ils le suivent sans fin",
  },
  {
    id: "araignees", nom: "des araignées", les: "les araignées", genre: "f", court: "araignées", conduite: "predateur", voisin: true, membres: ["araignee-loup", "araignee", "ettercap", "phase", "drider"], chefs: ["ettercap", "phase", "drider"], niveaux: [1, 10],
    lieux: { grotte: "les chauves-souris y passent chaque soir, il suffit de tendre", mine: "les étais font de bons points d'attache", tombeau: "l'air y est immobile, les toiles tiennent des années", temple: "les hautes voûtes leur vont" },
    piste: ["des oiseaux pendent dans les branches ou sous les voûtes, emballés de soie", "plus un insecte, plus un bruit d'aile"],
    signes: ["Des fils épais comme un doigt barrent le passage à hauteur de visage.", "[!ciel !haut] Des paquets de soie grise pendent du plafond, l'un d'eux a une botte.", "[!echo !eau !jonche] Vos pas ne font plus de bruit : le sol est feutré de toile."],
    boire: "boivent la rosée prise dans leurs toiles, près de l'eau", manger: "prennent rats, chauves-souris et voyageurs", dormir: "se tiennent immobiles au plafond",
  },
  {
    id: "loups", nom: "une meute", les: "les loups", genre: "m", court: "loups", conduite: "predateur", membres: ["loup", "worg", "loup-sanguinaire"], chefs: ["loup-sanguinaire"], niveaux: [1, 4],
    lieux: { grotte: "la grotte est chaude, et les louveteaux ne se voient pas du chemin" },
    piste: ["un hurlement à gauche, un autre à droite, plus près", "des traces de pattes suivent les vôtres depuis ce matin"],
    signes: ["Des touffes de poil gris sont prises dans la roche.", "Une odeur de tanière sort du passage.", "Un grognement bas vient de deux côtés à la fois."],
    boire: "boivent à l'eau de la grotte", manger: "chassent dehors, à la tombée du jour", dormir: "dorment ensemble, les petits au milieu",
  },
  {
    id: "ours", nom: "des ours-hiboux", les: "les ours-hiboux", genre: "m", court: "ours-hiboux", conduite: "predateur", membres: ["hibours", "ours-noir", "ours-brun"], chefs: ["hibours"], niveaux: [1, 6],
    lieux: { grotte: "la femelle y revient chaque année pour nicher" },
    piste: ["un ululement beaucoup trop grave pour un oiseau", "des troncs sont écorcés plus haut qu'un cavalier"],
    signes: ["Des plumes brunes, longues comme la main, jonchent le sol.", "Des griffures montent plus haut qu'un homme.", "[!eau] Des coquilles d'œufs tachetées craquent sous le pied."],
    boire: "boivent au bassin, matin et soir", manger: "chassent dans les bois voisins", dormir: "dorment dans un nid de branches",
  },
  {
    id: "vases", nom: "des vases et des moisissures", les: "les vases", genre: "f", court: "vases", conduite: "gelee", voisin: true, membres: ["vase-grise", "champignon", "gelee-ocre", "cube", "poudding"], chefs: ["gelee-ocre", "cube", "poudding"], niveaux: [1, 6],
    lieux: { mine: "l'eau qui goutte et le bois pourri les nourrissent", grotte: "l'humidité leur suffit", tombeau: "elles suivent les conduits et digèrent ce qui reste", temple: "les égouts du temple montent jusqu'ici" },
    piste: ["le sol brille, propre, sur la largeur d'une charrette", "une armure vide est assise contre un mur, bouclée, sans rien dedans"],
    signes: ["[!eau !jonche] Le sol est propre, sans une poussière, comme lavé.", "Une traînée brillante descend le mur et disparaît dans une fente.", "Des boucles et des clous brillent par terre, sans le cuir ni le bois."],
    boire: "vivent de l'humidité", manger: "digèrent tout ce qui pourrit", dormir: "restent immobiles tant que rien ne bouge",
  },
  {
    id: "fabriques", nom: "des gardiens fabriqués", les: "les gardiens", genre: "m", court: "armures et golems", conduite: "garde", gardien: true, membres: ["epee-volante", "armure", "tapis", "gargouille", "golem-chair", "gardien", "gorgone", "golem-argile"], chefs: ["golem-chair", "gardien", "golem-argile", "golem-pierre", "gargouille"],
    lieux: { temple: "les prêtres les ont faits pour garder le trésor", tombeau: "le mort n'avait pas confiance dans les vivants", fort: "un mage de la garnison les a laissés en faction" },
    piste: ["un bruit de métal, régulier, qui s'arrête avec vous"],
    signes: ["Des armures vides sont alignées, tournées vers vous.", "[!eau !jonche] Des rayures en arc de cercle marquent le sol, devant une statue.", "Un bruit de pierre s'arrête au moment où vous entrez."],
    tient: "ils suivent un ordre écrit par leur créateur ; ils ne mangent pas, ne dorment pas et ne sortent pas",
  },
  {
    id: "vermine", nom: "de la vermine", les: "la vermine", genre: "f", court: "vermine", conduite: "vermine", voisin: true, membres: ["rat-geant", "nuee-rats", "mille-pattes", "nuee-insectes", "strige", "chauve-souris"], chefs: [], niveaux: [1, 4],
    lieux: { tombeau: "les offrandes les ont attirés", grotte: "la grotte leur a toujours servi d'abri", mine: "le foin des poneys pourrit au fond", fort: "les greniers n'ont pas été vidés", temple: "les provisions des prêtres sont restées", repaire: "les occupants jettent tout dans le même trou" },
    piste: ["un grattement continu, de tous les côtés", "un sac de grain est percé de trous ronds"],
    signes: ["[!eau] Des crottes noires roulent sous la semelle.", "Un grattement continu court dans les murs.", "Les bords d'une caisse sont rongés en dentelle."],
    boire: "boivent aux flaques", manger: "vivent des restes", dormir: "nichent dans les murs",
  },
  {
    id: "profondeurs", nom: "des bêtes des profondeurs", les: "les bêtes", genre: "f", court: "bêtes des profondeurs", conduite: "embusque", voisin: true, membres: ["sombre-mante", "chauve-souris", "nuee-chauves", "grick", "rouilleur", "basilic", "scorpion", "xorn", "otyugh"], chefs: ["roper", "otyugh", "mimique", "basilic", "manteleur", "xorn"],
    lieux: { grotte: "elles chassent là où la lumière s'arrête", mine: "les galeries ont ouvert un chemin depuis plus bas" },
    piste: ["une pièce de monnaie brille, seule, au milieu du passage", "vos voix ne reviennent pas : quelque chose mange l'écho"],
    signes: ["[grotte !haut !ciel] Une stalactite n'est pas de la même couleur que les autres.", "[!eau] Des pièces de monnaie brillent, seules, au milieu du passage.", "[!echo] Vos voix ne reviennent pas : quelque chose mange l'écho.", "Des coquilles vides, grosses comme la tête, craquent dans un coin.", "Un fil de bave sèche brille sur la pierre."],
    boire: "lèchent l'eau des parois", manger: "attendent que la proie passe dessous", dormir: "dorment accrochées à la roche",
  },
  {
    id: "marais", nom: "des bêtes des marais", les: "les bêtes", genre: "f", court: "bêtes des marais", conduite: "predateur", dehors: true, terrains: ["marais"], membres: ["crapaud", "crocodile", "crocodile-geant", "strige", "nuee-insectes"], chefs: ["otyugh", "hydre", "guenaude", "crocodile-geant", "dragon-noir"],
    lieux: {}, piste: ["des bulles montent en ligne, vers vous", "les grenouilles se taisent toutes en même temps"],
    signes: ["Des bulles montent en ligne, vers vous.", "Les grenouilles se taisent toutes en même temps."], boire: "vivent dans l'eau", manger: "prennent ce qui vient boire", dormir: "dorment enfouies dans la vase",
  },
  {
    id: "noyes", nom: "des morts des marais", les: "les noyés", genre: "m", court: "morts des marais", conduite: "mort-malin", dehors: true, terrains: ["marais"], membres: ["feu-follet", "zombie", "goule"], chefs: ["guenaude", "zombie-ogre"], niveaux: [2, 7],
    lieux: {}, piste: ["une lueur bleue avance à votre pas, à gauche du chemin", "une main sort de la tourbe, la paume vers le haut"],
    signes: ["Une lueur bleue avance à votre pas, à gauche du chemin.", "Une main sort de la tourbe, la paume vers le haut."], tient: "ils sont morts ici et y restent",
  },
  {
    id: "fouisseurs", nom: "des bêtes fouisseuses", les: "les bêtes", genre: "f", court: "bêtes fouisseuses", conduite: "predateur", dehors: true, membres: ["ankheg", "scorpion", "elementaire-terre"], chefs: ["bulette"], niveaux: [2, 9],
    lieux: {}, piste: ["le chemin s'affaisse en ligne droite, sur vingt pas", "les moutons refusent d'avancer"],
    signes: ["Le chemin s'affaisse en ligne droite, sur vingt pas.", "Les moutons refusent d'avancer."], boire: "boivent peu", manger: "prennent le bétail par en dessous", dormir: "dorment sous terre",
  },
  {
    id: "ailes", nom: "des bêtes ailées", les: "les bêtes ailées", genre: "f", court: "bêtes ailées", conduite: "predateur", membres: ["harpie", "gargouille", "manticore", "vouivre", "chimere"], chefs: ["manticore", "vouivre", "chimere"], niveaux: [2, 10],
    lieux: { fort: "les tours dominent la route, et le vent y porte bien" },
    piste: ["une ombre passe sur le sol, et revient", "un fer de cheval est tombé là, sans cheval"],
    signes: ["Des fientes blanches couvrent les pierres du haut.", "Un fer de cheval est tombé là, sans cheval.", "Un chant sans paroles descend d'en haut."],
    boire: "boivent l'eau de pluie", manger: "enlèvent des bêtes sur la route", dormir: "nichent au sommet",
  },
  {
    id: "colosses", nom: "des bêtes colossales", les: "les bêtes", genre: "f", court: "bêtes colossales", conduite: "predateur", dehors: true, membres: ["grand-singe", "hibours", "ours-brun"], chefs: ["grand-singe"], niveaux: [5, 10],
    lieux: {}, piste: ["un sapin a été cassé à hauteur d'homme, d'un seul coup", "le sol tremble, puis plus rien, puis tremble encore"],
    signes: ["Un sapin a été cassé à hauteur d'homme, d'un seul coup."], boire: "boivent au torrent", manger: "mangent tout ce qui dépasse", dormir: "dorment dans un nid de troncs",
  },
  {
    id: "bois-veille", nom: "des arbres éveillés", les: "les arbres", genre: "m", court: "arbres éveillés", conduite: "veilleur", dehors: true, membres: ["sylvanien"], chefs: ["sylvanien"], niveaux: [9, 10],
    lieux: {}, piste: ["des souches fraîches sont couvertes de feuilles, comme des tombes", "le sentier d'hier passe maintenant trois pas plus à gauche"],
    signes: ["Des souches fraîches sont couvertes de feuilles, comme des tombes."], tient: "ils gardent le bois contre les haches",
  },
  {
    id: "meduses", nom: "une méduse et ses gardes", les: "les méduses", genre: "f", court: "méduses", conduite: "mort-malin", dehors: true, membres: ["meduse", "gorgone", "basilic"], chefs: ["meduse"], niveaux: [6, 10],
    lieux: {}, piste: ["une statue de voyageur lève les bras, le sac encore sur l'épaule", "un miroir est brisé au milieu du passage, face contre terre"],
    signes: ["Une statue de voyageur lève les bras, le sac encore sur l'épaule."], tient: "elle vit loin des regards",
  },
  {
    id: "sangliers", nom: "des sangliers", les: "les sangliers", genre: "m", court: "sangliers", conduite: "predateur", dehors: true, membres: ["sanglier", "sanglier-geant"], chefs: ["sanglier-geant"], niveaux: [1, 4],
    lieux: {}, piste: ["la terre est retournée sur dix pas, et fume encore", "des troncs sont frottés de boue à hauteur de hanche"],
    signes: ["La terre est retournée sur dix pas, et fume encore.", "Des troncs sont frottés de boue à hauteur de hanche."], boire: "boivent aux mares", manger: "retournent les champs", dormir: "dorment dans les ronces",
  },
  {
    id: "guet", nom: "une patrouille", les: "les gardes", genre: "m", court: "gardes", conduite: "guet", faction: true, dehors: true, membres: ["garde", "eclaireur", "veteran"], chefs: ["capitaine-garde", "chevalier"], niveaux: [1, 7],
    lieux: {}, piste: ["une lanterne se lève trois fois, au bout du chemin", "des traces de bottes ferrées, toutes pareilles, précèdent les vôtres"],
    signes: ["Une lanterne se lève trois fois, au bout de la rue.", "Des traces de bottes ferrées, toutes pareilles, précèdent les vôtres."], boire: "ont leurs gourdes", manger: "ont leurs rations", dormir: "dorment au poste",
  },
  {
    id: "buveurs", nom: "des buveurs de sang", les: "les buveurs de sang", genre: "m", court: "vampiriens", conduite: "affame", membres: ["vampirien", "goule", "loup-sanguinaire"], chefs: ["vampirien"], niveaux: [5, 9],
    lieux: { tombeau: "leur maître y a son cercueil de réserve", fort: "le dernier seigneur du fort ne s'est jamais laissé enterrer" },
    piste: ["les maisons d'ici ont toutes de l'ail frais à la porte", "une voiture noire attend, sans cocher, les rideaux cloués"],
    signes: ["Des miroirs ont été retournés contre le mur.", "[!etroit !eau !ciel !table] Une table est mise pour douze, avec des verres propres et des assiettes vides.", "[jour !ciel] Des rideaux de velours sont cloués devant chaque fente de jour."],
    tient: "leur cercueil est ici ; ils sortent la nuit et n'ont besoin que de sang",
  },
];

export const PEUPLEMENTS: readonly Peuplement[] = P;
export const PEUPLEMENT: Record<string, Peuplement> = Object.fromEntries(P.map((p) => [p.id, p]));

export const vivant = (p: Peuplement): boolean => p.boire !== undefined;

/** Terrains où on le croise : ceux de sa première créature, qui lui donne son nom. Des loups seuls ne sont pas des vampiriens. */
export const terrainsDe = (p: Peuplement): Set<Terrain> => new Set(p.terrains ?? CREATURE[p.membres[0]!]!.terrains);

/** Ce peuplement peut-il inquiéter ce groupe ? Faux si même au complet il reste loin du budget élevé. */
export function convient(p: Peuplement, niveau: number, personnages: number, passage = 3, seuil = 0.6): boolean {
  if (p.niveaux && (niveau < p.niveaux[0] || niveau > p.niveaux[1])) return false;
  const cle = `${p.id}|${niveau}|${personnages}|${passage}|${seuil}`;
  let r = MEMO.get(cle);
  if (r === undefined) {
    const c: Composition = { budget: budget(niveau, personnages, "elevee"), niveau, personnages, membres: p.membres, chefs: p.chefs, passage };
    // Le chef au complet approche du budget élevé, et ses troupes seules ne sont pas une promenade.
    r = meilleur(c) >= c.budget * seuil && meilleur({ ...c, budget: budget(niveau, personnages, "moderee"), chefs: [] }) >= budget(niveau, personnages, "moderee") * 0.12;
    MEMO.set(cle, r);
  }
  return r;
}
const MEMO = new Map<string, boolean>();
