// Les salles de chaque type de lieu : à quoi elles servaient, où elles se placent, ce qu'on y voit.
// L'axe va de l'entrée au cœur ; les annexes s'y accrochent là où l'usage les veut. Textes : choix du projet.
import type { TypeDonjon } from "../../core/donjon";

export interface Fonction {
  id: string;
  nom: string;
  /** Côtés en cases de 1,50 m : [min, max]. */
  w: [number, number];
  h: [number, number];
  forme?: "ronde" | "creusee";
  decor: string[];
  /** Faits de la salle, pour ne rien lire qui les contredise (voir phrases.ts). */
  est?: string;
  /** Première phrase à lire aux joueurs, au choix. */
  lu: string[];
  /** Pourquoi les bâtisseurs l'ont faite. */
  raison: string;
  eau?: boolean;
  /** On y trouve ou on y garde à manger. */
  vivres?: boolean;
  /** Un coffre, une niche, un placard qui ferme. */
  coffre?: boolean;
  /** Porte plutôt que passage ouvert. */
  porte?: boolean;
  /** Portion de l'axe où l'annexe s'accroche : 0 l'entrée, 1 le cœur. */
  ou?: [number, number];
}

export interface Modele {
  libelle: string;
  /** « Tombeau de », pour le nom. */
  noms: string[];
  /** Roche brute : murs irréguliers. */
  creuse: boolean;
  /** Direction de l'axe : tout droit, ou au gré du terrain. */
  axe: "droit" | "libre";
  entree: Fonction;
  /** Dans l'ordre. Petite taille : les premiers cités « garde » restent toujours. */
  milieu: (Fonction & { garde?: boolean })[];
  coeur: Fonction;
  annexes: Fonction[];
  secrete: Fonction[];
  /** Second accès, quand le type s'y prête. */
  second?: { nom: string; indice: string; secret: boolean };
  /** Une boucle au moins. */
  boucle: boolean;
}

const f = (id: string, nom: string, w: [number, number], h: [number, number], decor: string, lu: string[], raison: string, plus: Partial<Fonction> = {}): Fonction => ({ id, nom, w, h, decor: decor.split(" ").filter(Boolean), lu, raison, ...plus });

export const MODELES: Record<TypeDonjon, Modele> = {
  tombeau: {
    libelle: "Tombeau", noms: ["Tombeau de", "Tertre de", "Caveau de"], creuse: false, axe: "droit", boucle: false,
    entree: f("vestibule", "Vestibule", [5, 6], [4, 5], "marches colonnes", ["Des marches usées descendent vers une salle nue, où l'air est plus froid que dehors.", "[>humide] La porte de pierre est entrouverte sur une petite salle, et une rigole y court le long des murs."], "On y déposait les torches et les armes avant d'aller plus loin"),
    milieu: [
      { ...f("offrandes", "Couloir des offrandes", [4, 5], [6, 8], "niches", ["Des niches creusent les deux murs, chacune garde un bol vide.", "Un long passage est bordé de coupes de terre, presque toutes brisées."], "Chaque famille y laissait un bol le jour des morts", { coffre: false, est: "etroit" }), garde: true },
      f("portraits", "Galerie des ancêtres", [4, 5], [5, 7], "statues", ["Des visages de pierre regardent le passage, leurs noms grattés un par un.", "Six statues assises tiennent chacune une clé de pierre, sauf la dernière."], "On y présentait le mort à ceux d'avant lui"),
      { ...f("gardes", "Salle des gardiens", [6, 7], [5, 6], "armes colonnes", ["Quatre piliers carrés portent la voûte, avec un râtelier contre chacun.", "La salle est large, et le sol y est usé en cercle."], "Les gardes du mort y étaient enterrés debout, avec leurs armes", { porte: true }), garde: true },
      f("proces", "Salle de la pesée", [5, 6], [5, 6], "autel", ["Une balance de pierre plus haute qu'un homme occupe le centre, un plateau au sol.", "Un socle porte deux plateaux de bronze, figés de travers."], "On y pesait les présents, pour dire si le mort était honoré"),
      { ...f("antichambre", "Antichambre", [5, 6], [4, 5], "fresque", ["Une fresque fait le tour de la pièce : un cortège, puis une porte, puis plus rien.", "Le plafond est peint d'étoiles, et la peinture s'écaille en silence."], "La famille s'arrêtait ici, seuls les prêtres passaient la porte suivante", { porte: true }), garde: true },
      f("scelles", "Couloir des scellés", [4, 5], [4, 6], "niches", ["Des bandes de plomb barrent encore la moitié du passage.", "Des sceaux de cire noire pendent le long des murs, cassés net."], "Le dernier sceau posé fermait le tombeau pour toujours", { est: "etroit" }),
    ],
    coeur: f("crypte", "Crypte", [7, 8], [6, 7], "sarcophage colonnes", ["Un sarcophage de pierre noire occupe le centre, plus grand qu'il ne faut pour un homme.", "[>bas >humide] Sous une voûte basse, un tombeau sculpté est entouré d'eau noire, large d'un pas."], "Tout le tombeau a été construit autour de cette salle, creusée la première", { coffre: true, porte: true }),
    annexes: [
      f("embaumement", "Salle d'embaumement", [4, 5], [4, 5], "table bassin", ["Une table de pierre creusée de rigoles touche un bassin encore plein.", "L'odeur de résine n'est jamais partie de cette pièce au bassin carré."], "Les corps y étaient lavés, une source captée remplit encore le bassin", { eau: true, ou: [0.2, 0.7] }),
      f("reserve", "Réserve d'offrandes", [4, 4], [4, 5], "jarres etageres", ["Des jarres montent jusqu'au plafond, la plupart fendues.", "[>jonche] Des étagères de pierre portent des sacs de grain tombés en poussière."], "On y gardait ce que le mort devait manger", { vivres: true, coffre: true, ou: [0.2, 0.7] }),
      f("serviteurs", "Fosse des serviteurs", [4, 5], [4, 4], "ossements", ["Des squelettes sont couchés en rang, les mains croisées de la même façon.", "Une fosse peu profonde aligne douze corps, avec chacun son outil."], "Les serviteurs ont suivi leur maître, de gré ou de force", { ou: [0.4, 1], est: "tombes" }),
      f("epouse", "Chambre de l'épouse", [4, 5], [4, 5], "sarcophage", ["Un sarcophage plus petit porte une couronne de fleurs en fer.", "La chambre est peinte en bleu, et le couvercle du tombeau est resté ouvert."], "Elle devait y être enterrée, et ne l'a jamais été", { coffre: true, porte: true, ou: [0.4, 1] }),
      f("atelier", "Loge des tailleurs", [4, 5], [4, 4], "table eboulis", ["Des maillets et des coins rouillés sont restés sur un bloc à moitié taillé.", "[>jonche >statues] Des éclats de pierre couvrent le sol, et une statue n'a pas encore de visage."], "Les tailleurs de pierre y ont vécu trois ans, puis on a muré la porte", { ou: [0.1, 0.5] }),
      f("veille", "Chambre de veille", [4, 4], [4, 4], "lits", ["Deux bancs de pierre se font face sous une lampe sans huile.", "Une petite pièce garde deux couchettes, et un trou d'aération gros comme le poing."], "Deux prêtres veillaient ici, la première année", { ou: [0.2, 0.8] }),
    ],
    secrete: [
      f("caveau", "Caveau scellé", [4, 4], [4, 4], "coffre", ["[>poussiere] La pièce n'a jamais été ouverte : la poussière n'a pas une trace.", "Une niche étroite garde un coffret posé sur un linge intact."], "Le vrai trésor est ici ; la crypte n'est là que pour les voleurs", { coffre: true }),
    ],
    second: { nom: "Tunnel de pilleurs", indice: "de la terre fraîche au pied du mur, dans la fosse voisine", secret: true },
  },
  grotte: {
    libelle: "Grotte", noms: ["Grotte de", "Gouffre de", "Caverne de"], creuse: true, axe: "libre", boucle: true,
    entree: f("porche", "Porche", [6, 8], [5, 6], "eboulis foyer", ["Le jour entre à moitié sous un porche de roche, puis le sol descend.", "De vieux foyers noircissent la roche à l'entrée, à l'abri de la pluie."], "Bergers et voyageurs s'y abritent depuis toujours, sans aller plus loin", { est: "jour" }),
    milieu: [
      { ...f("piliers", "Salle des piliers", [7, 9], [6, 8], "stalagmites", ["Des piliers de calcaire montent du sol au plafond, serrés comme des arbres.", "La lumière se perd entre des colonnes blanches et mouillées."], "L'eau a mis des milliers d'années à la remplir de colonnes", { est: "calcaire" }), garde: true },
      f("boyau", "Boyau noir", [4, 5], [6, 8], "eboulis", ["Le plafond s'abaisse, il faut avancer courbé.", "Le passage se resserre entre deux parois lisses comme du verre."], "Un ancien lit de rivière, poli par le courant", { est: "etroit bas" }),
      { ...f("gour", "Chambre des bassins", [6, 8], [6, 7], "eau stalagmites", ["Des bassins en escalier débordent l'un dans l'autre, sans bruit.", "L'eau est si claire que le premier bassin paraît vide."], "Toute l'eau de la colline passe par ici", { eau: true, est: "calcaire" }), garde: true },
      f("cheminee", "Salle de la cheminée", [6, 7], [6, 7], "eboulis", ["Un trou dans le plafond laisse tomber un rayon de jour, très haut.", "Des branches et des feuilles mortes s'entassent sous une ouverture du plafond."], "Le plafond a cédé, un hiver ; l'air circule par là", { est: "ciel haut" }),
      { ...f("grande", "Grande salle", [8, 10], [7, 9], "stalagmites eboulis", ["Le bruit de vos pas revient de très loin.", "La lampe n'éclaire plus ni le plafond ni le mur d'en face."], "La plus grande salle, celle où tout le monde finit par passer", { est: "echo haut" }), garde: true },
      f("vires", "Corniche", [5, 6], [6, 8], "gouffre", ["Le chemin longe un vide où l'on entend couler de l'eau.", "Une corniche large de deux pas borde un trou noir."], "Le sol d'origine s'est effondré, il n'en reste que le bord"),
    ],
    coeur: f("fond", "Fond de la grotte", [8, 10], [7, 9], "ossements stalagmites", ["La grotte s'arrête ici, dans une salle ronde où l'air ne bouge plus.", "Le sol descend vers un creux sombre, tapissé d'os et de feuilles."], "Une seule entrée, pas de courant d'air, une chaleur égale : la meilleure place", { coffre: true, est: "airmort" }),
    annexes: [
      f("lac", "Lac souterrain", [7, 8], [5, 6], "eau", ["Une eau noire occupe presque toute la salle, sans une ride.", "Une plage de galets descend vers un lac dont on ne voit pas l'autre bord."], "Le lac se vide par le fond ; des poissons blancs y vivent", { eau: true, vivres: true, ou: [0.2, 0.8] }),
      f("ossements", "Niche aux ossements", [4, 5], [4, 5], "ossements", ["Des os de toutes tailles sont tassés dans un renfoncement.", "Un tas d'os blanchis monte jusqu'au genou."], "Chaque bête qui a vécu ici y a poussé ses restes", { ou: [0.4, 1] }),
      f("champignons", "Salle des champignons", [5, 6], [5, 6], "champignons", ["Des champignons pâles couvrent le sol, certains hauts comme un enfant.", "Une lueur verte, très faible, monte de la mousse."], "Le guano des chauves-souris nourrit tout ce qui pousse ici", { vivres: true, ou: [0.2, 0.9], est: "jonche" }),
      f("peintures", "Chambre peinte", [5, 6], [4, 5], "fresque", ["Des mains rouges sont peintes sur la paroi, toutes plus petites que les vôtres.", "Des cerfs et des chasseurs courent sur la roche, au charbon et à l'ocre."], "Un peuple oublié y venait une fois par an ; il a peint ce qu'il craignait au fond", { ou: [0.1, 0.6] }),
      f("diaclase", "Faille", [4, 4], [6, 7], "gouffre", ["Une fente coupe la salle en deux, et souffle un air froid.", "Des planches moisies franchissent une crevasse."], "La faille descend plus bas que la grotte, personne ne sait jusqu'où", { ou: [0.4, 1], est: "airfroid" }),
      f("abri", "Alcôve sèche", [4, 5], [4, 4], "lits", ["Une alcôve surélevée est restée parfaitement sèche.", "Une couche de fougères tassées garde la forme d'un corps."], "Le seul endroit sec de la grotte : on y dort depuis toujours", { ou: [0.2, 0.7], est: "sec" }),
    ],
    secrete: [f("cristaux", "Chambre aux cristaux", [4, 5], [4, 5], "cristaux", ["Les murs renvoient la lumière en mille éclats violets.", "Des aiguilles de cristal sortent des parois, longues comme le bras."], "Personne n'y est entré depuis que la coulée de calcaire en a caché l'accès", { coffre: true, est: "calcaire" })],
    second: { nom: "Cheminée étroite", indice: "un courant d'air chaud, qui sent l'herbe", secret: true },
  },
  mine: {
    libelle: "Mine", noms: ["Mine de", "Mine du"], creuse: true, axe: "droit", boucle: true,
    entree: f("carreau", "Carreau", [5, 7], [4, 5], "rails etais", ["Des rails rouillés sortent de la colline et s'arrêtent dans les ronces.", "Une charpente noire encadre l'entrée, une chaîne coupée pend à son crochet."], "On y pesait le minerai et on y comptait les hommes, matin et soir", { est: "ciel" }),
    milieu: [
      { ...f("lampisterie", "Lampisterie", [4, 6], [4, 5], "etageres table", ["[>lampe] Des dizaines de crochets numérotés couvrent le mur, trois lampes y pendent encore.", "Un comptoir coupe la pièce, avec un registre gonflé d'humidité."], "Chaque mineur y prenait sa lampe, et une lampe qui manquait le soir était un mort"), garde: true },
      { ...f("wagonnets", "Galerie des wagonnets", [4, 5], [7, 9], "rails etais", ["Un wagonnet couché barre la moitié de la galerie.", "Les rails filent tout droit entre deux rangées d'étais."], "La galerie principale suit la première veine, vidée en dix ans", { est: "etroit" }), garde: true },
      f("etais", "Salle des étais", [6, 7], [5, 6], "etais eboulis", ["Une forêt de poutres retient un plafond qui a bougé.", "Des étais de fortune sont plantés entre les anciens, sans ordre."], "On y a trop creusé : le plafond ne tient que par le bois"),
      { ...f("carrefour", "Carrefour des veines", [6, 8], [6, 7], "rails etais", ["Quatre galeries se croisent autour d'une plaque tournante.", "Des chiffres peints en blanc marquent chaque départ de galerie."], "Les veines se croisent ici ; le contremaître y donnait les ordres"), garde: true },
      f("taille", "Grande taille", [7, 8], [5, 7], "eboulis etais", ["Des gradins montent le long d'une paroi striée de coups de pic.", "Des paniers à moitié pleins attendent au pied de la paroi."], "La plus riche des tailles, abandonnée un jour, sans ranger les outils"),
      f("plan", "Plan incliné", [4, 5], [7, 8], "rails", ["La galerie descend raide, une corde épaisse court entre les rails.", "Un treuil bloqué retient un câble tendu vers le bas."], "On descendait par là, au treuil, trois hommes à la fois", { est: "etroit" }),
    ],
    coeur: f("puits", "Puits du fond", [7, 9], [6, 8], "gouffre eboulis", ["La galerie débouche sur un grand puits, dont un côté s'est effondré.", "Un échafaudage descend dans un trou large comme une maison."], "Les derniers mineurs ont creusé trop bas, et ont trouvé autre chose que du minerai", { coffre: true, est: "haut" }),
    annexes: [
      f("puisard", "Puisard", [4, 5], [4, 5], "bassin", ["L'eau de toute la mine s'amasse dans une fosse carrée.", "Une pompe à bras est plantée dans une mare, son levier cassé."], "Sans la pompe, le bas de la mine se noie en un mois", { eau: true, ou: [0.2, 0.8] }),
      f("ecurie", "Écurie des poneys", [5, 6], [4, 5], "paille", ["Des mangeoires basses et des anneaux courent le long du mur.", "Une odeur de cheval tient encore dans la paille noire."], "Les poneys y vivaient sans jamais remonter", { vivres: true, ou: [0.2, 0.7] }),
      f("refectoire", "Réfectoire des mineurs", [5, 6], [4, 5], "table foyer", ["De longues tables sont gravées de noms et de dates.", "Des écuelles sont restées sur la table, une cuillère dans chacune."], "On y mangeait pour ne pas perdre une heure à remonter", { vivres: true, ou: [0.2, 0.7] }),
      f("forge", "Forge d'entretien", [4, 5], [4, 5], "foyer enclume", ["Une enclume est scellée devant un foyer éteint.", "Des pics tordus attendent en tas d'être redressés."], "On y réparait les pics, vingt par jour", { coffre: true, ou: [0.2, 0.7] }),
      f("veine", "Veine épuisée", [4, 4], [5, 7], "eboulis etais", ["La galerie s'arrête net sur une paroi nue.", "Le passage rétrécit et finit en cul-de-sac, un pic planté dans la roche."], "La veine s'est arrêtée là, et l'argent aussi", { ou: [0.4, 1], est: "etroit" }),
      f("depot", "Dépôt d'outils", [4, 5], [4, 4], "etageres tonneaux", ["Des caisses de clous et des rouleaux de corde s'empilent jusqu'au plafond.", "Une grille de bois ferme mal un réduit plein d'outils."], "Le contremaître en gardait la clé : les outils se vendaient bien au bourg", { coffre: true, porte: true, ou: [0.1, 0.6] }),
    ],
    secrete: [f("riche", "Veine jamais déclarée", [4, 5], [4, 6], "cristaux etais", ["Un filon brille d'un bout à l'autre du mur, à peine entamé.", "Des sacs pleins de minerai trié sont alignés, prêts à partir."], "Le contremaître volait la mine : il a muré cette veine et n'en a parlé à personne", { coffre: true })],
    second: { nom: "Puits d'aération", indice: "la flamme des lampes penche vers un éboulis", secret: true },
  },
  fort: {
    libelle: "Fort", noms: ["Fort de", "Fort du"], creuse: false, axe: "libre", boucle: true,
    entree: f("chatelet", "Châtelet", [5, 6], [4, 4], "grille", ["La herse est coincée à mi-hauteur, il faut se baisser pour passer.", "Deux tours courtes encadrent une porte dont il ne reste qu'un battant."], "Première ligne : on arrêtait les visiteurs entre les deux portes", { est: "jour" }),
    milieu: [
      { ...f("cour", "Cour", [9, 11], [8, 9], "puits", ["La cour est envahie d'herbes, avec un puits au milieu.", "Des pavés disjoints entourent un puits à la margelle fendue."], "Tout passe par la cour, sous les yeux de qui tient les murs", { eau: true, est: "ciel haut" }), garde: true },
      { ...f("garde", "Corps de garde", [5, 6], [4, 5], "armes table", ["Un râtelier vide fait face à une table couverte de marques de couteau.", "Des meurtrières donnent sur la cour, un tabouret devant chacune."], "Deuxième ligne : dix hommes y tenaient l'escalier", { porte: true }), garde: true },
      f("dortoir", "Dortoir de la garnison", [6, 7], [4, 5], "lits", ["Des cadres de lits s'alignent contre les deux murs.", "Vingt noms sont gravés au-dessus de vingt places, trois sont barrés."], "Quarante hommes s'y relayaient dans vingt lits"),
      { ...f("salle", "Grande salle", [7, 8], [6, 7], "table foyer colonnes", ["Une cheminée où tiendrait un cheval occupe tout un mur.", "Une longue table est restée au centre, noircie à un bout."], "Le seigneur y rendait la justice, et y nourrissait ses hommes"), garde: true },
      f("capitaine", "Logis du capitaine", [5, 6], [4, 5], "table lits", ["Un lit à colonnes sans rideaux fait face à une fenêtre murée.", "Un bureau est poussé contre la porte, comme pour la bloquer."], "Le capitaine gardait un œil sur l'escalier du réduit", { coffre: true, porte: true, est: "clos" }),
      f("poterne", "Passage des archers", [4, 4], [6, 7], "armes", ["Un couloir étroit est percé de meurtrières des deux côtés.", "Des carreaux brisés craquent sous le pied, tout le long du passage."], "Troisième ligne : on tirait de là sur qui avait pris la grande salle", { est: "jour etroit" }),
    ],
    coeur: f("reduit", "Réduit", [6, 8], [6, 7], "colonnes coffre", ["La dernière salle a des murs deux fois plus épais que les autres.", "Une seule porte, pas de fenêtre, et des barils prévus pour un siège, vides."], "Dernière ligne : on s'y enfermait quand le reste était perdu", { coffre: true, porte: true, est: "clos" }),
    annexes: [
      f("citerne", "Citerne", [4, 5], [4, 5], "bassin colonnes", ["[>marches] Un escalier descend dans une eau noire et calme.", "[>bas] Une voûte basse se reflète dans une eau sans fond visible."], "Le siège de trois mois a été tenu grâce à elle", { eau: true, ou: [0.2, 0.8], est: "clos" }),
      f("cuisine", "Cuisine", [5, 6], [4, 5], "foyer table", ["Un four à pain est ouvert, noir comme une bouche.", "Des crochets de boucher pendent au-dessus d'une table usée."], "Placée près de la grande salle pour servir chaud", { vivres: true, ou: [0.3, 0.8] }),
      f("chapelle", "Chapelle", [4, 5], [5, 6], "autel", ["Un autel nu garde deux chandeliers tordus.", "Le vitrail est tombé, ses morceaux colorent le sol."], "Les hommes y juraient fidélité, et y étaient veillés", { ou: [0.2, 0.8], est: "jour" }),
      f("armurerie", "Armurerie", [4, 5], [4, 5], "armes etageres", ["Des râteliers montent jusqu'au plafond, presque vides.", "Des boucliers rouillés sont empilés comme des assiettes."], "Une seule clé, et le capitaine la portait au cou", { coffre: true, porte: true, ou: [0.4, 1] }),
      f("cachots", "Cachots", [5, 6], [4, 4], "cages", ["Quatre cellules se font face, une seule est encore fermée.", "[>jours] Des traits comptent les jours sur un mur, jusqu'à deux cent onze."], "On y gardait les otages, plus rentables que les prisonniers", { porte: true, ou: [0.3, 0.9], est: "clos" }),
      f("ecuries", "Écuries", [6, 7], [4, 5], "paille", ["Des stalles éventrées s'alignent sous un toit à moitié tombé.", "Un vieux foin noirci remplit encore les mangeoires."], "Contre la cour, pour seller en cinq minutes", { vivres: true, ou: [0.1, 0.4], est: "ciel jonche" }),
      f("tour", "Tour d'angle", [5, 5], [5, 5], "marches", ["Un escalier tourne le long du mur et s'arrête dans le vide.", "La tour est ronde, ouverte sur le ciel."], "D'en haut, on voit la route sur une lieue", { forme: "ronde", ou: [0.1, 0.6], est: "ciel haut" }),
    ],
    secrete: [f("tresor", "Chambre du trésor", [4, 4], [4, 4], "coffre", ["Une pièce sans fenêtre sent le papier et la cire.", "Des coffres sont alignés, leurs cadenas intacts."], "Seuls le seigneur et le maçon la connaissaient ; le maçon n'a pas vieilli", { coffre: true })],
    second: { nom: "Poterne", indice: "un sentier de chèvres qui s'arrête au pied du rempart", secret: true },
  },
  temple: {
    libelle: "Temple", noms: ["Temple de", "Sanctuaire de", "Abbaye de"], creuse: false, axe: "droit", boucle: true,
    entree: f("parvis", "Parvis", [7, 8], [4, 5], "marches colonnes", ["Un perron monte vers deux portes de bronze, l'une est tombée.", "Des colonnes sans toit bordent un parvis couvert de feuilles."], "Les fidèles attendaient ici qu'on ouvre, les mendiants aussi", { est: "ciel haut" }),
    milieu: [
      { ...f("narthex", "Narthex", [6, 7], [4, 4], "bassin", ["Une vasque sèche se dresse entre deux bancs de pierre.", "Des patères attendent des manteaux, sur toute la longueur du mur."], "On y laissait ses chaussures et ses querelles"), garde: true },
      { ...f("nef", "Nef", [8, 9], [9, 11], "colonnes bancs", ["Deux rangées de colonnes mènent le regard jusqu'à une estrade vide.", "Les bancs sont renversés, tous vers la porte."], "Trois cents personnes y chantaient, les jours de fête", { est: "haut" }), garde: true },
      f("transept", "Croisée", [8, 9], [5, 6], "colonnes statues", ["Quatre statues tendent la main vers le centre, où la dalle est fendue.", "Une coupole percée laisse tomber un rond de lumière."], "La coupole marquait midi sur la dalle du centre", { est: "ciel haut" }),
      { ...f("choeur", "Chœur", [6, 8], [5, 6], "autel statues", ["L'autel a été retourné, face contre terre.", "Des stalles sculptées entourent un autel taché de cire."], "Seuls les prêtres montaient ces trois marches", { porte: false }), garde: true },
      f("sacristie", "Sacristie", [5, 6], [4, 5], "etageres table", ["Des armoires hautes sont ouvertes, des robes en tombent.", "Des calices noircis sont rangés par taille, il en manque un."], "On y gardait les objets du culte, et les comptes", { coffre: true, porte: true }),
      f("descente", "Escalier des processions", [4, 5], [5, 6], "marches fresque", ["Un escalier large descend entre deux murs peints.", "Chaque marche porte un mot, les derniers sont martelés."], "On y descendait une fois par an, pieds nus", { est: "etroit" }),
    ],
    coeur: f("saint", "Saint des saints", [7, 8], [6, 7], "autel colonnes", ["La lumière n'entre pas ici, sauf la vôtre, et un socle attend au milieu.", "Un voile déchiré pend encore devant une niche haute comme deux hommes."], "Le dieu y était présent, d'après les prêtres ; quelque chose l'est encore", { coffre: true, porte: true, est: "clos noir" }),
    annexes: [
      f("baptistere", "Baptistère", [5, 5], [5, 5], "bassin", ["Une cuve ronde est pleine d'une eau que rien ne trouble.", "[>marches] Des marches descendent dans un bassin, une offrande brille au fond."], "La source était là avant le temple", { eau: true, forme: "ronde", ou: [0.1, 0.6] }),
      f("cellules", "Cellules des prêtres", [6, 7], [4, 4], "lits", ["Six portes basses donnent sur six couchettes de pierre.", "Des cellules étroites se suivent, une seule a une couverture."], "Les prêtres y dormaient seuls, par règle", { ou: [0.3, 0.9], est: "clos" }),
      f("refectoire", "Réfectoire", [5, 6], [4, 6], "table bancs", ["Une chaire de lecture domine deux tables longues.", "Des bols sont encore posés à l'envers, un par place."], "On y mangeait en silence, pendant qu'un prêtre lisait", { vivres: true, ou: [0.2, 0.7] }),
      f("bibliotheque", "Bibliothèque", [5, 6], [5, 5], "etageres table", ["Des rayons montent très haut, l'échelle est cassée.", "Des livres gonflés d'humidité ont fait plier les étagères."], "On y copiait des livres pour tout le pays", { coffre: true, porte: true, ou: [0.3, 0.9], est: "haut" }),
      f("laterale", "Chapelle latérale", [4, 5], [4, 5], "autel", ["Une petite chapelle garde des dizaines de béquilles accrochées au mur.", "Des plaques remercient pour des guérisons, la dernière n'est pas finie."], "Payée par une famille riche, qui voulait son nom au mur", { ou: [0.2, 0.7] }),
      f("ossuaire", "Ossuaire", [4, 5], [5, 6], "ossements niches", ["Des crânes sont rangés par rangées de vingt.", "Des os longs forment un mur, soigneusement croisés."], "Le cimetière était plein : on y rangeait les anciens", { ou: [0.4, 1], est: "clos" }),
    ],
    secrete: [f("tresor", "Trésor du temple", [4, 4], [4, 4], "coffre", ["Un réduit sans air garde des étagères couvertes de drap noir.", "Une grille ouvragée protège trois niches."], "Les prêtres l'ont caché la veille du dernier jour", { coffre: true })],
    second: { nom: "Porte des jardiniers", indice: "une rangée de buis trop droite, qui finit contre un mur", secret: true },
  },
  repaire: {
    libelle: "Repaire", noms: ["Repaire de", "Caves de"], creuse: false, axe: "libre", boucle: true,
    entree: f("facade", "Cave de façade", [5, 6], [4, 5], "tonneaux", ["Une cave ordinaire, des tonneaux vides, une odeur de vinaigre.", "Des caisses sans marque s'empilent sous un escalier de bois."], "Rien à voir ici, et c'est fait exprès : le vrai repaire commence derrière"),
    milieu: [
      { ...f("guet", "Poste de guet", [4, 5], [4, 4], "table", ["Une chaise fait face à une fente dans le mur.", "Un guichet coulisse à hauteur des yeux, graissé de frais."], "On regarde les visiteurs avant qu'ils ne voient quoi que ce soit", { porte: true }), garde: true },
      { ...f("commune", "Salle commune", [7, 8], [6, 7], "table foyer", ["De la sciure couvre le sol, des bancs entourent un foyer.", "Une cible est clouée au mur, un portrait dessus."], "Tout le monde y passe, c'est là que se partagent les parts", { est: "jonche" }), garde: true },
      f("dortoir", "Dortoir", [6, 7], [4, 5], "lits", ["Des paillasses se touchent, des sacs servent d'oreillers.", "Des hamacs pendent sur deux étages."], "On y dort à tour de rôle, jamais tous à la fois"),
      { ...f("entrepot", "Entrepôt", [6, 8], [5, 6], "tonneaux etageres", ["Des marchandises de dix marchands différents remplissent la salle.", "Des ballots sont rangés par mois, avec des étiquettes à la craie."], "La marchandise y attend qu'on ait cessé de la chercher", { coffre: true }), garde: true },
      f("entrainement", "Salle d'entraînement", [5, 6], [5, 6], "armes", ["Un mannequin de paille porte des entailles, toutes à la gorge.", "Des cercles sont tracés au sol, avec des distances."], "Les nouveaux y restent un mois avant de sortir"),
      f("couloir", "Couloir aux trois portes", [4, 5], [5, 7], "grille", ["Trois portes identiques, deux ne donnent sur rien.", "Le couloir tourne deux fois sans raison."], "Fait pour perdre du temps à qui ne connaît pas", { est: "etroit" }),
    ],
    coeur: f("bureau", "Bureau du chef", [6, 7], [5, 6], "table coffre tapis", ["Un tapis épais étouffe les pas, une lampe brûle sur un bureau trop beau pour la pièce.", "Un fauteuil tourne le dos à la porte, face à une carte du pays."], "Loin de l'entrée, près d'une sortie : le chef compte partir le premier", { coffre: true, porte: true, est: "lampe jonche" }),
    annexes: [
      f("puits", "Puits", [4, 4], [4, 4], "puits", ["Un puits étroit est bouché d'une planche.", "Un seau pend au-dessus d'un trou, la corde est neuve."], "Creusé en premier, pour ne jamais aller à la fontaine", { eau: true, ou: [0.2, 0.8] }),
      f("cuisine", "Cuisine", [4, 5], [4, 5], "foyer table", ["Une marmite pend au-dessus de cendres tièdes.", "Des saucissons et des oignons pendent en rang serré."], "La fumée part dans la cheminée de la maison d'à côté", { vivres: true, ou: [0.2, 0.7] }),
      f("cellule", "Cellule", [4, 4], [4, 4], "cages", ["Une grille ferme un réduit, avec une couverture pliée au carré.", "Un anneau est scellé dans le mur, l'usure le fait briller."], "Pour les otages, et pour ceux des leurs qui parlent trop", { porte: true, ou: [0.4, 1] }),
      f("faussaire", "Atelier du faussaire", [4, 5], [4, 5], "table etageres", ["Des sceaux de six villes sont rangés dans un tiroir ouvert.", "Une loupe est restée sur un passeport à moitié écrit."], "Un bon faux vaut dix hommes armés", { coffre: true, ou: [0.3, 0.9] }),
      f("quai", "Quai souterrain", [5, 7], [4, 5], "eau tonneaux", ["Un canal noir longe un quai, une barque y est attachée.", "De l'eau clapote contre des marches couvertes de mousse."], "La marchandise arrive par là, la nuit", { eau: true, ou: [0.3, 0.9], est: "bruit" }),
      f("chien", "Chenil", [4, 5], [4, 4], "cages paille", ["Des niches grillagées sentent le chien et la viande.", "Des écuelles portent des noms : Clou, Belle, Bourreau."], "Les chiens préviennent mieux que les hommes, et boivent moins", { vivres: true, ou: [0.1, 0.5] }),
    ],
    secrete: [f("fuite", "Cache du chef", [4, 4], [4, 4], "coffre lits", ["Un lit de camp, des habits de marchand et un sac prêt à partir.", "Une pièce minuscule garde des vivres pour trois jours."], "Le chef n'a dit à personne qu'elle existait", { coffre: true })],
    second: { nom: "Sortie de secours", indice: "un égout trop propre, à vingt pas de la maison", secret: true },
  },
};
