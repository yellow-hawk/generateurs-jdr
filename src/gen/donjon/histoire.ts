// Qui a bâti, qui est passé ensuite, et ce que chacun a laissé. Chaque trace se voit dans une salle et s'explique au MJ.
import type { TypeDonjon } from "../../core/donjon";

/** Ce que les joueurs voient, et ce que le MJ en sait. */
export interface Trace {
  lu: string;
  mj: string;
}
export interface Batisseur {
  id: string;
  /** « un clan nain ». */
  qui: string;
  quand: string;
  /** Pourquoi ils l'ont bâti là. */
  but: string;
  /** Comment cela a fini. */
  fin: string;
  traces: Trace[];
}
const b = (id: string, qui: string, quand: string, but: string, fin: string, ...t: [string, string][]): Batisseur => ({ id, qui, quand, but, fin, traces: t.map(([lu, mj]) => ({ lu, mj })) });

export const BATISSEURS: Record<TypeDonjon, Batisseur[]> = {
  tombeau: [
    b("nains", "un clan nain", "il y a six cents ans", "pour un chef mort loin de sa montagne, que le clan ne pouvait pas ramener", "Le clan a muré l'entrée et n'a laissé qu'une carte, perdue depuis",
      ["Les blocs sont si bien joints qu'une lame n'y passe pas.", "Taille naine : aucun mortier, donc aucune pierre qui bouge par hasard"], ["Des runes courent au ras du sol, il faut s'accroupir pour les voir.", "Les runes nomment les tailleurs, pas le mort : le clan en avait honte"]),
    b("roi", "les derniers fidèles d'un roi battu", "il y a trois siècles", "pour cacher le corps du roi à ses vainqueurs", "Les fidèles sont morts un à un sans rien dire",
      ["Un blason est gravé partout, et partout martelé.", "Les fidèles l'ont martelé eux-mêmes, pour qu'on ne sache pas qui dort ici"], ["Les murs sont faits de pierres de récupération, l'une porte un nom de rue.", "Bâti en secret avec les ruines de la capitale"]),
    b("marchands", "une famille de marchands", "il y a deux siècles", "pour montrer qu'elle valait bien les nobles", "La famille s'est ruinée à payer les gardes du tombeau",
      ["Le marbre sonne creux : ce n'est qu'une plaque sur de la brique.", "La famille a payé du marbre, l'architecte a livré de la brique"], ["Des portraits souriants se répètent, toujours le même visage.", "Le fondateur, peint par contrat sur chaque mur"]),
  ],
  grotte: [
    b("eau", "personne : l'eau l'a creusée", "il y a des milliers d'années", "la rivière souterraine a trouvé un chemin dans le calcaire", "La rivière a baissé, et a laissé les salles vides",
      ["Des lignes régulières marquent les parois, à la hauteur du genou.", "D'anciens niveaux d'eau ; en cas de gros orage, l'eau remonte jusque-là en une heure"], ["[!jonche !etroit !eau] Le sol est fait de galets ronds, sans une route pour les avoir apportés.", "L'ancien lit de la rivière"]),
    b("faille", "personne : la colline s'est fendue d'elle-même", "avant que quelqu'un puisse le raconter", "la terre a tremblé, et l'eau a élargi la fente", "La terre tremble encore un peu, une fois par génération",
      ["[!haut] Les deux parois se répondent, un creux en face de chaque bosse.", "Elles se touchaient ; au prochain tremblement, elles bougeront encore d'un doigt"], ["[!airfroid !airmort] Un souffle tiède vient du sol.", "La chaleur vient de très bas ; elle attire ceux qui aiment dormir au chaud"]),
  ],
  mine: [
    b("compagnie", "une compagnie de marchands", "il y a cent vingt ans", "pour l'argent, puis pour le plomb quand l'argent a manqué", "Un éboulement a fait onze morts, et les comptes n'ont plus suivi",
      ["[etais] Des numéros peints sur les étais vont tous dans l'ordre, sauf un.", "Chaque étai se payait à l'unité : le numéro manquant a été facturé, jamais posé"], ["Une affiche promet une prime à qui remonte le plus de paniers.", "La prime n'a jamais été versée ; les mineurs ont fini par le savoir"]),
    b("nains", "des mineurs nains", "il y a quatre cents ans", "parce qu'une veine de fer affleurait sur le versant", "Ils sont partis en une nuit, sans dire ce qu'ils avaient entendu en bas",
      ["[!haut !ciel >bas] Le plafond est bas, et chaque angle est taillé net.", "Ouvrage nain : solide, mais tout grand gabarit s'y cogne"], ["Une ligne de cuivre court le long du mur, à hauteur d'oreille.", "Les nains y écoutaient la roche ; en y collant l'oreille, on entend bouger au fond"]),
    b("bagnards", "des bagnards", "il y a quatre-vingts ans", "parce que la terre ne valait rien et que leur travail ne coûtait rien", "Les bagnards se sont révoltés, et le gouverneur a fait fermer la mine sur eux",
      ["Des anneaux sont scellés dans le mur tous les deux pas.", "La chaîne y passait ; certains anneaux tiennent encore cent kilos"], ["Des noms sont gravés partout, avec des dates qui s'arrêtent la même semaine.", "La semaine où on a muré l'entrée"]),
  ],
  fort: [
    b("frontiere", "un seigneur de la frontière", "il y a deux cents ans", "pour tenir la route et faire payer ceux qui passent", "La frontière a bougé, la solde n'est plus venue",
      ["Des armoiries au loup sont peintes au-dessus de chaque porte.", "Le blason du seigneur ; sa lignée réclame encore le fort devant les juges"], ["Des boulets de pierre sont restés plantés dans le mur.", "Le fort a tenu trois sièges, et perdu le quatrième par trahison"]),
    b("ordre", "un ordre de chevaliers", "il y a trois siècles", "pour protéger les pèlerins, et garder leurs dépôts d'argent", "L'ordre a été dissous en un jour, ses maîtres arrêtés",
      ["Des croix à huit branches sont taillées dans les pierres d'angle.", "La marque de l'ordre ; la croix à sept branches indique une pierre qui bouge"], ["Des listes de sommes sont gravées dans l'enduit.", "Des dépôts de pèlerins, jamais rendus"]),
    b("orcs", "un chef de guerre orc", "il y a cent cinquante ans", "pour prouver aux villes que les siens savaient bâtir aussi", "Son fils a préféré les plaines, et le fort s'est vidé",
      ["Les portes sont hautes et larges, faites pour des carrures peu communes.", "Bâti par des orcs ; les villes n'ont jamais voulu le reconnaître"], ["Des mains rouges sont peintes à l'entrée de chaque salle.", "Une main par clan qui a porté des pierres"]),
  ],
  temple: [
    b("lune", "des prêtres de la lune", "il y a quatre cents ans", "parce que la source y brille les nuits de pleine lune", "Une fièvre a pris les prêtres un par un, la source comprise",
      ["[!eau] Des croissants d'argent sont incrustés dans le sol, presque tous arrachés.", "Les croissants marquaient le chemin sûr ; il en reste assez pour le deviner"], ["[!jour] Un cadran est gravé au mur, sans soleil pour l'éclairer.", "Le cadran se lisait à la lune : il donne l'heure des offices de nuit"]),
    b("moisson", "les paysans de la vallée", "il y a trois siècles", "pour remercier d'une récolte qui les avait sauvés", "Une année de famine, on y a enfermé le prêtre qui cachait du grain",
      ["[!etroit] Des gerbes de pierre remplacent les chapiteaux.", "Chaque village a payé une colonne ; la sienne porte son nom, au dos"], ["Des noms de familles couvrent le mur, avec une mesure de grain à côté.", "Ce que chacun devait au temple"]),
    b("silence", "un ordre qui avait fait vœu de silence", "il y a cinq cents ans", "pour garder quelque chose que personne ne devait nommer", "Le dernier frère a parlé, et l'ordre s'est éteint cette nuit-là",
      ["Des mains sculptées sortent du mur, chacune fait un signe différent.", "L'alphabet des frères : Intelligence (Histoire) DD 13 pour lire « ne descends pas »"], ["Tout est feutré : même les gonds sont garnis de cuir.", "Le bruit réveille ce qu'ils gardaient ; ils ne le disaient qu'aux novices"]),
  ],
  repaire: [
    b("contrebande", "des contrebandiers", "il y a soixante ans", "pour passer le sel sans payer la gabelle", "La taxe a été levée, le métier ne valait plus rien",
      ["Des croûtes blanches montent le long des murs.", "Du sel : le stock d'avant, oublié quand la taxe est tombée"], ["Des flèches à la craie indiquent toutes la mauvaise direction.", "Les contrebandiers les suivaient à l'envers"]),
    b("fidele", "les fidèles d'un culte interdit", "il y a cent ans", "pour prier sans se faire prendre", "On les a dénoncés pour trente pièces, le nom du traître est resté au mur",
      ["Une niche vide est noircie par la fumée des cierges.", "Une chapelle clandestine ; il reste une cache derrière la niche, vide"], ["Un nom est gravé en grand, puis rayé de cent coups de couteau.", "Le nom de celui qui les a vendus ; sa famille vit toujours au pays"]),
    b("riche", "un marchand inquiet", "il y a quarante ans", "pour se cacher avec ses biens si la guerre venait", "La guerre est venue par l'autre côté, il n'a pas eu le temps d'y descendre",
      ["Des étagères vides portent des étiquettes : farine, bougies, vin.", "Le marchand avait prévu deux ans de vivres ; ses héritiers les ont vendus"], ["Une cloison sonne creux, puis plein, puis creux.", "Des caches prévues dans les murs, déjà fouillées trois fois"]),
  ],
};

export interface Passage {
  id: string;
  qui: string;
  types: TypeDonjon[];
  quand: string;
  fait: string;
  traces: Trace[];
}
const p = (id: string, types: string, quand: string, qui: string, fait: string, ...t: [string, string][]): Passage => ({ id, qui, types: types.split(" ") as TypeDonjon[], quand, fait, traces: t.map(([lu, mj]) => ({ lu, mj })) });

/** Occupants d'entre-deux : partis ou morts avant l'histoire en cours. */
export const PASSAGES: Passage[] = [
  p("pilleurs", "tombeau temple fort", "il y a cinquante ans", "une équipe de pilleurs", "est entrée à cinq et ressortie à deux",
    ["Un pied-de-biche est resté coincé dans une fente du mur.", "Les pilleurs l'ont lâché en courant : ils avaient entendu quelque chose derrière"], ["[!ciel !haut !bas] Une corde pourrie pend du plafond, et ne mène nulle part.", "Le trou des pilleurs, rebouché depuis"], ["[!eau !jonche] Une croix à la craie marque une dalle.", "Les pilleurs marquaient les pièges ; celui-ci a déjà servi"]),
  p("refugies", "grotte mine fort temple tombeau", "il y a trente ans", "des réfugiés de guerre", "s'y sont cachés un hiver, puis sont repartis moins nombreux",
    ["Une poupée de chiffon est posée bien droite sur un rebord.", "La poupée a été laissée exprès, à l'endroit où l'enfant est enterrée"], ["Des suies de petits feux noircissent le mur, tous les trois pas.", "Une vingtaine de familles vivaient ici, serrées pour garder la chaleur"], ["[!jours] Des traits de craie comptent les jours, jusqu'à cent quatre.", "L'hiver des réfugiés. Au bourg, des anciens s'en souviennent"]),
  p("savant", "tombeau temple grotte", "il y a vingt ans", "un érudit et ses deux élèves", "y ont travaillé un été, et l'érudit n'est pas rentré",
    ["[!eau !jonche] De petits drapeaux numérotés sont plantés dans la poussière.", "Les fouilles de l'érudit : les numéros suivent l'ordre de ses découvertes, le dernier est au fond"], ["Des lunettes cassées traînent sous une pierre.", "Les lunettes de l'érudit. Ses élèves disent qu'il les avait en repartant"], ["Un mur a été nettoyé à la brosse, sur un carré parfait.", "L'érudit a tout recopié ; son carnet vaut cher pour qui veut aller au fond"]),
  p("contrebande", "grotte mine temple fort", "il y a quinze ans", "des contrebandiers", "y rangeaient du vin et du tissu, jusqu'à une nuit de brouillard",
    ["[!eau !jonche] Un tonneau éventré a teint le sol en violet.", "Du vin de contrebande ; le tonneau d'à côté est encore bon"], ["[!ciel !haut !bas] Un crochet et une poulie sont fixés au plafond, graissés autrefois.", "Le treuil des contrebandiers ; il porte encore cent kilos"], ["[!eau !jonche] Des plombs de douane couvrent un coin du sol.", "Des plombs arrachés aux ballots ; un douanier saurait en tirer des noms"]),
  p("ermite", "grotte tombeau temple mine", "il y a dix ans", "un ermite", "y a vécu sept ans, et parlait à quelqu'un au fond",
    ["Une écuelle, une cuillère et un tabouret sont rangés contre le mur.", "Les affaires de l'ermite. Il mettait toujours deux écuelles"], ["Des prières sont écrites au charbon, de plus en plus petites.", "La dernière phrase n'est pas une prière : « il a dit oui »"], ["[!eau !jonche !sec] Un jardin de mousse est dessiné au sol, avec des allées.", "L'ermite soignait ses allées ; elles évitent un endroit précis"]),
  p("soldats", "fort temple mine repaire", "il y a vingt-cinq ans", "une compagnie de soldats", "y a attendu des ordres qui ne sont jamais venus",
    ["Des cartes à jouer sont clouées au mur, avec des dettes en dessous.", "Les soldats jouaient leur solde ; le capitaine devait à tout le monde"], ["[!eau] Une barricade de meubles est restée à moitié montée.", "La barricade est tournée vers l'intérieur : ce n'est pas de dehors qu'ils avaient peur"], ["Une ligne de bottes vides est rangée le long du mur.", "Onze paires. Personne ne part pieds nus de son plein gré"]),
  p("brigands", "repaire fort grotte mine", "il y a douze ans", "une bande de brigands", "s'est entretuée pour un partage",
    ["[table] Un couteau est planté dans la table, une main d'os autour.", "Le partage a commencé là, et n'est pas allé loin"], ["[!eau !jonche] Des tas de sable portent chacun un prénom.", "Les parts, comptées au sable avant de l'être en or : l'une est deux fois plus grosse"], ["Une phrase est gravée : « demandez à Rouget ».", "Rouget gardait le magot. C'est lui, le squelette sans tête"]),
  p("alchimiste", "repaire tombeau mine", "il y a trente-cinq ans", "un alchimiste en fuite", "y a mené des essais dont il n'a pas vu la fin",
    ["[!eau !jonche] Des taches de toutes les couleurs ont rongé le sol.", "Acides et teintures ; la tache verte brûle encore un peu la peau"], ["Des fioles vides sont alignées, leurs étiquettes tournées vers le mur.", "L'alchimiste ne voulait plus lire les étiquettes : ce sont des prénoms"], ["Un tuyau de verre sort du mur et y rentre.", "L'alambic passait par trois salles, pour refroidir"]),
];
