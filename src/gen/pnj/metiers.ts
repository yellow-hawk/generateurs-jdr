// Métiers : où ils existent, qui peut les faire, ce qu'ils portent, à qui ils relient.
import type { Rang } from "../../core/pnj";
import type { Attente } from "./attentes";
import type { GenreLieu } from "./lieux";

export interface CaseMetier extends Attente {
  role: string;
  libelle: string;
  raison: string;
  /** Case réservée au MJ : elle parle d'une affaire discrète. */
  mj?: boolean;
}

export interface Metier {
  id: string;
  m: string;
  f: string;
  /** Métiers proches : ils servent d'alternatives. */
  famille: string;
  genres: GenreLieu[];
  /** Le lieu doit porter une de ces étiquettes. */
  exige?: string[];
  /** Un seul par lieu (le patron, le prévôt). « tient » : il tient le lieu. */
  unique?: boolean;
  tient?: boolean;
  rangs: Rang[];
  /** Âge humain : apprentissage fini, corps encore capable. */
  age: [number, number];
  /** Profil du SRD. */
  profil: string;
  /** Passés qui mènent à une charge ou à un long apprentissage. Absent : tous. */
  passes?: string[];
  saufPasses?: string[];
  poids: number;
  /** Outil porté sur soi, et sa raison. */
  objet: [string, string];
  arme?: string;
  /** Compétence du trait Formation, quand il a le profil de roturier. */
  formation: string;
  tenue: [string, string];
  /** Carrures que le métier donne ou demande. */
  carrures?: string[];
  /** Domaines d'une faction qui l'emploierait, et ce qu'il fait pour elle. */
  faction?: { domaines: string[]; libelle: string };
  /** Lien avec un autre lieu du bourg (et son patron). */
  local?: { genres: GenreLieu[]; libelle: string; inverse: string };
  cases?: CaseMetier[];
}

const HAB: GenreLieu[] = ["ville", "bourg", "hameau"];
const GROS: GenreLieu[] = ["ville", "bourg"];
const TABLE: GenreLieu[] = ["auberge", "taverne"];
const apprenti: CaseMetier = { role: "apprenti", libelle: "Qui apprend chez {lui|elle}", raison: "un artisan installé forme un apprenti" };
const fournisseur = (libelle: string, raison: string, metiers: string[]): CaseMetier => ({ role: "fournisseur", libelle, raison, metiers });
const chef = (metiers: string[]): CaseMetier => ({ role: "chef", libelle: "Qui {le|la} paie à la semaine", raison: "quelqu'un tient sa paie", metiers });
/** Qui prend ce qu'il produit : chaque métier a sa raison. */
const preneur = (raison: string, metiers: string[]): CaseMetier => ({ role: "client", libelle: "Qui lui achète presque tout", raison, metiers });
const client = (metiers: string[]): CaseMetier => ({ role: "client", metiers, libelle: "Son meilleur client", raison: "un atelier ou une boutique vit d'une ou deux grosses commandes" });

const LISTE: Metier[] = [
  // Auberge et table
  { id: "aubergiste", formation: "Perspicacité", m: "aubergiste", f: "aubergiste", famille: "auberge", genres: ["auberge"], unique: true, tient: true, rangs: ["modeste", "aise"], age: [25, 74], profil: "roturier", poids: 3,
    objet: ["un trousseau de clés à la ceinture", "les chambres de l'auberge"], arme: "Tisonnier", tenue: ["un tablier de lin épais", "sienne"], cases: [fournisseur("Qui livre l'auberge", "une auberge se fait livrer chaque semaine", ["marchand", "fermier", "pecheur", "batelier", "epicier"])] },
  { id: "tavernier", formation: "Intimidation", m: "tavernier", f: "tavernière", famille: "auberge", genres: ["taverne"], unique: true, tient: true, rangs: ["modeste", "aise"], age: [24, 72], profil: "roturier", poids: 3,
    objet: ["un torchon jeté sur l'épaule", "le comptoir"], arme: "Gourdin de comptoir", tenue: ["un gilet taché de vin", "sienne"], cases: [fournisseur("Qui livre les tonneaux", "une taverne se fait livrer chaque semaine", ["tonnelier", "batelier", "marchand", "debardeur"])] },
  { id: "serveur", formation: "Perspicacité", saufPasses: ["renvoi"], m: "serveur", f: "serveuse", famille: "auberge", genres: TABLE, rangs: ["pauvre", "modeste"], age: [16, 60], profil: "roturier", poids: 3,
    objet: ["un tire-bouchon pendu à un cordon", "le service en salle"], tenue: ["un tablier noué deux fois", "sienne"], cases: [{ role: "habitue", ici: true, libelle: "Qui a sa table tous les soirs", raison: "chaque salle a un client fidèle" }] },
  { id: "cuisinier", formation: "Survie", m: "cuisinier", f: "cuisinière", famille: "auberge", genres: ["auberge", "chateau"], unique: true, rangs: ["modeste"], age: [20, 68], profil: "roturier", poids: 2,
    objet: ["une louche passée dans la ceinture", "la cuisine"], arme: "Rouleau à pâte", tenue: ["des manches roulées, un tablier fariné", "ocre"], carrures: ["rond", "large", "robuste"], cases: [fournisseur("Qui fournit la cuisine", "une cuisine a besoin de légumes et de viande", ["fermier", "pecheur", "berger", "epicier"])] },
  { id: "palefrenier", formation: "Dressage", saufPasses: ["renvoi"], m: "palefrenier", f: "palefrenière", famille: "auberge", genres: ["auberge", "chateau"], rangs: ["pauvre", "modeste"], age: [16, 58], profil: "roturier", poids: 2,
    objet: ["une étrille dans la poche", "les chevaux des voyageurs"], arme: "Manche de fourche", tenue: ["une blouse pleine de paille", "ocre"], cases: [chef(["aubergiste", "intendant", "marchand"])] },
  { id: "musicien", formation: "Représentation", m: "musicien", f: "musicienne", famille: "spectacle", genres: [...TABLE, "ville"], rangs: ["pauvre", "modeste"], age: [16, 70], profil: "roturier", poids: 2,
    objet: ["une vielle dans un sac de toile", "son gagne-pain"], tenue: ["une veste rapiécée de couleurs", "garance"], cases: [{ role: "rival", metiers: ["musicien"], libelle: "Qui joue mieux que {lui|elle}", raison: "une salle ne paie qu'un musicien" }] },
  { id: "conteur", formation: "Histoire", m: "conteur", f: "conteuse", famille: "spectacle", genres: [...TABLE, "ville", "bourg"], rangs: ["pauvre", "modeste"], age: [28, 80], profil: "roturier", poids: 1.2,
    objet: ["un bâton marqué d'une encoche par histoire", "les veillées"], arme: "Bâton à encoches", tenue: ["un manteau trop long", "indigo"], cases: [{ role: "habitue", ici: true, libelle: "Qui revient toujours écouter", raison: "un conteur a son public" }] },

  // Commerce
  { id: "marchand", formation: "Persuasion", saufPasses: ["renvoi"], m: "marchand", f: "marchande", famille: "commerce", genres: GROS, rangs: ["aise", "notable"], age: [26, 74], profil: "roturier", poids: 2,
    objet: ["un boulier de poche", "ses comptes"], tenue: ["un manteau de bonne laine", "indigo"], carrures: ["rond", "grand", "large"], cases: [client(["marchand", "notaire", "epicier", "percepteur", "contremaitre", "intendant"]), fournisseur("Qui lui vend en gros", "un marchand a une source", ["marchand", "batelier"])] },
  { id: "epicier", formation: "Persuasion", m: "épicier", f: "épicière", famille: "commerce", genres: [...GROS, "boutique"], unique: true, rangs: ["modeste", "aise"], age: [22, 74], profil: "roturier", poids: 2,
    objet: ["une balance pliante", "la pesée des grains"], tenue: ["un tablier à grandes poches", "ocre"], cases: [fournisseur("Qui remplit ses étagères", "une boutique se fait livrer", ["marchand", "batelier", "colporteur", "fermier"])] },
  { id: "brocanteur", formation: "Investigation", m: "brocanteur", f: "brocanteuse", famille: "commerce", genres: [...GROS, "boutique"], unique: true, rangs: ["pauvre", "modeste"], age: [28, 76], profil: "roturier", poids: 1.5,
    objet: ["une loupe rayée", "les objets qu'on lui apporte"], tenue: ["trois gilets l'un sur l'autre", "sienne"], cases: [{ role: "client", libelle: "Qui cherche un objet précis", raison: "un brocanteur a toujours une commande bizarre" }] },
  { id: "colporteur", formation: "Persuasion", saufPasses: ["lignee", "renvoi"], m: "colporteur", f: "colporteuse", famille: "commerce", genres: [...HAB, "lande", "auberge"], rangs: ["pauvre", "modeste"], age: [18, 64], profil: "roturier", poids: 2,
    objet: ["un ballot à tiroirs sur le dos", "tout ce qu'il y a à vendre"], arme: "Bâton de marche", tenue: ["une cape cirée, des guêtres", "vessie"], carrures: ["sec", "vif", "élancé"], cases: [fournisseur("Qui remplit son ballot", "un colporteur achète avant de vendre", ["marchand", "brocanteur", "epicier", "tisserand", "potier"])] },

  // Artisanat
  { id: "forgeron", formation: "Athlétisme", m: "forgeron", f: "forgeronne", famille: "artisanat", genres: [...HAB, "forge", "chateau"], unique: true, rangs: ["modeste", "aise"], age: [22, 64], profil: "roturier", poids: 2,
    objet: ["des pinces noircies à la ceinture", "la forge"], arme: "Marteau", tenue: ["un tablier de cuir criblé de points de feu", "sienne"], carrures: ["trapu", "large", "robuste", "massif"], cases: [apprenti, client(["charpentier", "fermier", "contremaitre", "marchand", "garde", "batelier", "scieur"])] },
  { id: "charpentier", formation: "Athlétisme", m: "charpentier", f: "charpentière", famille: "artisanat", genres: [...HAB, "chateau"], rangs: ["modeste", "aise"], age: [22, 64], profil: "roturier", poids: 2,
    objet: ["un cordeau enroulé au poignet", "le traçage des poutres"], arme: "Maillet", tenue: ["une veste de toile pleine de sciure", "ocre"], carrures: ["sec", "large", "robuste"], cases: [apprenti, client(["marchand", "contremaitre", "fermier", "meunier", "batelier", "epicier"])] },
  { id: "tonnelier", formation: "Athlétisme", m: "tonnelier", f: "tonnelière", famille: "artisanat", genres: GROS, exige: ["bois"], unique: true, rangs: ["modeste", "aise"], age: [22, 66], profil: "roturier", poids: 1.5,
    objet: ["un compas de bois usé", "la mesure des douelles"], arme: "Maillet", tenue: ["un tablier raide de colle", "ocre"], cases: [apprenti], local: { genres: TABLE, libelle: "cercle ses tonneaux", inverse: "cercle les tonneaux" } },
  { id: "tanneur", formation: "Survie", m: "tanneur", f: "tanneuse", famille: "artisanat", genres: HAB, exige: ["cuir"], rangs: ["pauvre", "modeste"], age: [18, 62], profil: "roturier", poids: 4,
    objet: ["un racloir dans un étui gras", "le grattage des peaux"], arme: "Racloir", tenue: ["un tablier brun, raide de tan", "sienne"], cases: [apprenti, fournisseur("Qui apporte les peaux", "une tannerie vit des peaux qu'on lui livre", ["berger", "fermier", "colporteur", "marchand"])] },
  { id: "tisserand", formation: "Escamotage", m: "tisserand", f: "tisserande", famille: "artisanat", genres: HAB, rangs: ["pauvre", "modeste"], age: [18, 72], profil: "roturier", poids: 1.8,
    objet: ["une navette de buis dans la manche", "son métier à tisser"], tenue: ["un châle de sa propre laine", "indigo"], cases: [apprenti, fournisseur("Qui fournit la laine", "un tisserand achète sa laine", ["berger", "fermier", "marchand"])] },
  { id: "potier", formation: "Escamotage", m: "potier", f: "potière", famille: "artisanat", genres: HAB, unique: true, rangs: ["pauvre", "modeste"], age: [20, 70], profil: "roturier", poids: 1.3,
    objet: ["un fil à couper la terre, noué au doigt", "le tour"], tenue: ["une blouse grise de terre sèche", "ocre"], cases: [apprenti] },
  { id: "cordonnier", formation: "Escamotage", m: "cordonnier", f: "cordonnière", famille: "artisanat", genres: GROS, unique: true, rangs: ["modeste"], age: [20, 72], profil: "roturier", poids: 1.8,
    objet: ["une alène piquée dans un bouchon", "les semelles"], tenue: ["un tablier noir de cire", "sienne"], cases: [apprenti, client(["marchand", "garde", "percepteur", "messager", "notaire", "garde-coupe", "guide"])] },
  { id: "boulanger", formation: "Athlétisme", m: "boulanger", f: "boulangère", famille: "artisanat", genres: GROS, unique: true, rangs: ["modeste", "aise"], age: [20, 68], profil: "roturier", poids: 2,
    objet: ["une lame à grigner derrière l'oreille", "la fournée"], arme: "Pelle à four", tenue: ["des manches blanches de farine", "ocre"], carrures: ["rond", "large", "robuste"], cases: [apprenti], local: { genres: TABLE, libelle: "y livre le pain chaque matin", inverse: "livre le pain chaque matin" } },

  // Bois et charbon
  { id: "bucheron", formation: "Athlétisme", m: "bûcheron", f: "bûcheronne", famille: "bois", genres: [...HAB, "foret", "camp"], exige: ["bois"], rangs: ["pauvre", "modeste"], age: [17, 58], profil: "roturier", poids: 3,
    objet: ["une pierre à affûter dans un étui de corne", "sa cognée"], arme: "Manche de cognée", tenue: ["une chemise de laine, des sabots ferrés", "vessie"], carrures: ["large", "robuste", "massif", "trapu"], faction: { domaines: ["bois", "charbon"], libelle: "abat des arbres pour <lui|elle>" }, cases: [chef(["contremaitre", "marchand"])] },
  { id: "scieur", formation: "Athlétisme", m: "scieur de long", f: "scieuse de long", famille: "bois", genres: [...HAB, "foret", "camp"], exige: ["bois"], rangs: ["pauvre", "modeste"], age: [17, 56], profil: "roturier", poids: 1.8,
    objet: ["une lime plate dans la poche", "les dents de la scie"], tenue: ["un foulard sur les cheveux, plein de sciure", "ocre"], carrures: ["sec", "robuste", "large"], cases: [{ role: "associe", metiers: ["scieur"], lien: ["scie de long avec <lui|elle>", "scie de long avec <lui|elle>"], libelle: "Qui tient l'autre bout de la scie", raison: "on scie de long à deux" }] },
  { id: "charbonnier", formation: "Survie", m: "charbonnier", f: "charbonnière", famille: "bois", genres: ["foret", "camp", "mine", "hameau"], exige: ["charbon"], rangs: ["pauvre", "modeste"], age: [17, 62], profil: "roturier", poids: 3,
    objet: ["un crible à charbon dans le dos", "le tri de la meule"], arme: "Râteau à braises", tenue: ["des habits noirs jusqu'aux coutures", "encre"], carrures: ["sec", "voûté", "robuste"], faction: { domaines: ["charbon"], libelle: "cuit le charbon pour <lui|elle>" }, cases: [{ role: "apprenti", libelle: "Qui veille la meule la nuit", raison: "une meule se surveille jour et nuit" }] },
  { id: "garde-coupe", formation: "Nature", saufPasses: ["bagne", "contrebande"], m: "garde des coupes", f: "garde des coupes", famille: "ordre", genres: ["foret", "bourg", "camp"], exige: ["bois"], rangs: ["modeste"], age: [20, 58], profil: "eclaireur", poids: 1.6,
    objet: ["un marteau à marquer les troncs", "le martelage des coupes"], tenue: ["un manteau vert délavé", "vessie"], faction: { domaines: ["bois", "charbon"], libelle: "surveille ses coupes" }, cases: [{ role: "rival", mj: true, metiers: ["bucheron", "berger", "charbonnier", "colporteur", "fermier"], lien: ["braconne sur ses coupes", "braconne sur ses coupes"], libelle: "Qui braconne sur ses coupes", raison: "un garde a toujours un braconnier en tête" }] },

  // Eau
  { id: "passeur", formation: "Athlétisme", m: "passeur", f: "passeuse", famille: "eau", genres: HAB, exige: ["eau"], unique: true, rangs: ["pauvre", "modeste"], age: [18, 64], profil: "roturier", poids: 2,
    objet: ["une corne pour appeler l'autre rive", "le bac"], arme: "Gaffe", tenue: ["des bottes cirées jusqu'aux cuisses", "indigo"], cases: [{ role: "client", metiers: ["colporteur", "marchand", "messager", "tanneur", "guide", "herboriste"], lien: ["prend son bac toutes les semaines", "prend son bac toutes les semaines"], libelle: "Qui traverse toutes les semaines", raison: "un passeur connaît ses passagers" }] },
  { id: "batelier", formation: "Athlétisme", m: "batelier", f: "batelière", famille: "eau", genres: HAB, exige: ["eau"], rangs: ["pauvre", "modeste"], age: [17, 60], profil: "roturier", poids: 2.5,
    objet: ["un couteau à corde au cou", "les amarres"], arme: "Gaffe", tenue: ["un tricot bleu passé au sel", "indigo"], carrures: ["sec", "large", "robuste"], cases: [{ role: "client", metiers: ["marchand", "contremaitre", "epicier", "intendant"], libelle: "Qui affrète son bateau", raison: "un bateau ne part pas à vide" }], local: { genres: ["taverne"], libelle: "y boit sa paie entre deux voyages", inverse: "y boit sa paie entre deux voyages" } },
  { id: "pecheur", formation: "Survie", m: "pêcheur", f: "pêcheuse", famille: "eau", genres: HAB, exige: ["eau"], rangs: ["pauvre", "modeste"], age: [16, 74], profil: "roturier", poids: 2,
    objet: ["des hameçons piqués au chapeau", "la pêche du jour"], arme: "Rame courte", tenue: ["une vareuse qui sent la vase", "indigo"], cases: [preneur("la pêche ne se garde pas : il faut vendre le jour même", ["aubergiste", "cuisinier", "epicier", "marchand", "colporteur"])], local: { genres: TABLE, libelle: "y vend son poisson", inverse: "vend son poisson à la cuisine" } },
  { id: "debardeur", formation: "Athlétisme", m: "débardeur", f: "débardeuse", famille: "eau", genres: GROS, exige: ["eau"], rangs: ["pauvre"], age: [17, 52], profil: "roturier", poids: 2.5,
    objet: ["un crochet de portefaix", "les ballots du quai"], arme: "Crochet", tenue: ["un gilet sans manches, des bandes aux poignets", "sienne"], carrures: ["large", "massif", "robuste", "trapu"], cases: [chef(["marchand", "contremaitre"])], local: { genres: ["taverne"], libelle: "y dépense sa paie", inverse: "y dépense sa paie" } },

  // Terre
  { id: "fermier", formation: "Nature", m: "fermier", f: "fermière", famille: "terre", genres: ["hameau", "ferme", "bourg"], rangs: ["pauvre", "modeste", "aise"], age: [18, 74], profil: "roturier", poids: 2,
    objet: ["une serpette au manche refait", "les haies et les vignes"], arme: "Manche de bêche", tenue: ["une blouse de toile bise", "ocre"], cases: [preneur("une récolte se vend d'un coup, à qui peut tout prendre", ["marchand", "meunier", "epicier", "aubergiste"])] },
  { id: "berger", formation: "Dressage", m: "berger", f: "bergère", famille: "terre", genres: ["hameau", "lande", "ferme"], exige: ["lande"], rangs: ["pauvre", "modeste"], age: [16, 72], profil: "roturier", poids: 2,
    objet: ["un sifflet d'os", "le chien et le troupeau"], arme: "Houlette", tenue: ["une peau de mouton sur les épaules", "ocre"], carrures: ["sec", "élancé", "vif"], cases: [preneur("la laine se vend une fois l'an, à la tonte", ["tisserand", "marchand", "tanneur"])] },
  { id: "meunier", formation: "Athlétisme", m: "meunier", f: "meunière", famille: "terre", genres: ["moulin", "bourg", "hameau"], exige: ["eau", "lande"], unique: true, rangs: ["modeste", "aise"], age: [24, 70], profil: "roturier", poids: 1.5,
    objet: ["un maillet à repiquer la meule", "les meules"], arme: "Maillet", tenue: ["des habits blancs de farine jusqu'aux sourcils", "ocre"], cases: [preneur("un moulin tourne pour ceux qui cuisent le pain", ["boulanger", "marchand", "epicier"])] },
  { id: "apiculteur", formation: "Nature", m: "apiculteur", f: "apicultrice", famille: "terre", genres: ["hameau", "ferme", "lande", "foret"], rangs: ["pauvre", "modeste"], age: [20, 78], profil: "roturier", poids: 1,
    objet: ["un enfumoir cabossé", "les ruches"], tenue: ["un voile relevé sur un chapeau de paille", "ocre"], cases: [preneur("le miel et la cire partent chez les mêmes acheteurs", ["epicier", "herboriste", "colporteur", "marchand"])] },
  { id: "herboriste", formation: "Nature", m: "herboriste", f: "herboriste", famille: "soin", genres: [...HAB, "foret", "boutique"], unique: true, rangs: ["pauvre", "modeste"], age: [22, 80], profil: "roturier", poids: 1.6,
    objet: ["un couteau à lame de cuivre", "la cueillette"], tenue: ["des poches cousues partout", "vessie"], cases: [{ role: "client", mj: true, libelle: "Qui achète toujours la même plante", raison: "une herboristerie a des clients discrets" }] },

  // Mine
  { id: "mineur", formation: "Athlétisme", m: "mineur", f: "mineuse", famille: "mine", genres: ["mine", "bourg", "hameau"], exige: ["mine"], rangs: ["pauvre", "modeste"], age: [17, 54], profil: "roturier", poids: 1.5,
    faction: { domaines: ["mine", "charbon"], libelle: "descend au fond pour <lui|elle>" }, objet: ["une lampe à graisse accrochée au col", "le fond"], arme: "Manche de pioche", tenue: ["une calotte de cuir bouilli", "encre"], carrures: ["trapu", "robuste", "large"], cases: [chef(["contremaitre", "marchand"])] },
  { id: "contremaitre", formation: "Intimidation", saufPasses: ["lignee"], m: "contremaître", f: "contremaîtresse", famille: "mine", genres: ["mine", "camp", "bourg"], exige: ["mine", "charbon", "bois"], unique: true, rangs: ["modeste", "aise"], age: [30, 66], profil: "malfrat", poids: 1.5,
    objet: ["un carnet de présence au crayon", "la paie des équipes"], tenue: ["un manteau court, des bottes graissées", "indigo"], faction: { domaines: ["charbon", "bois", "mine"], libelle: "dirige une équipe pour <lui|elle>" }, cases: [{ role: "chef", metiers: ["marchand", "intendant", "notaire"], libelle: "À qui {il|elle} rend ses comptes", raison: "un contremaître répond à quelqu'un" }] },

  // Ordre
  { id: "garde", formation: "Perception", saufPasses: ["bagne", "contrebande"], m: "garde", f: "garde", famille: "ordre", genres: [...GROS, "chateau"], rangs: ["modeste"], age: [18, 55], profil: "garde", poids: 2,
    objet: ["un sifflet de fer", "l'alerte"], tenue: ["un tabard délavé sur la maille", "indigo"], carrures: ["grand", "large", "robuste", "massif"], cases: [chef(["prevot", "intendant", "marchand"])] },
  { id: "percepteur", formation: "Perspicacité", saufPasses: ["bagne", "contrebande"], m: "percepteur", f: "perceptrice", famille: "ordre", genres: [...HAB, "chateau"], exige: ["peage"], rangs: ["modeste", "aise"], age: [24, 68], profil: "roturier", poids: 1.8,
    objet: ["une sacoche à deux serrures", "la recette du péage"], tenue: ["un habit sombre, boutonné jusqu'au cou", "indigo"], carrures: ["sec", "rond", "grand"], faction: { domaines: ["peage"], libelle: "perçoit le péage pour <lui|elle>" }, cases: [{ role: "escorte", libelle: "Qui l'accompagne quand on refuse de payer", raison: "on ne réclame pas l'argent sans escorte" }] },
  { id: "veilleur", formation: "Perception", m: "veilleur de nuit", f: "veilleuse de nuit", famille: "ordre", genres: GROS, unique: true, rangs: ["pauvre", "modeste"], age: [22, 72], profil: "roturier", poids: 1.5,
    objet: ["une lanterne sourde", "la ronde"], arme: "Bâton ferré", tenue: ["un manteau de feutre à capuche", "encre"], cases: [{ role: "noctambule", ici: true, metiers: ["tavernier", "boulanger", "garde", "musicien", "fossoyeur", "rebouteux", "pecheur", "serveur", "mercenaire"], libelle: "Qui dort aussi peu que {lui|elle}", raison: "la nuit, on croise toujours la même personne" }] },
  { id: "mercenaire", formation: "Intimidation", saufPasses: ["lignee"], m: "mercenaire", f: "mercenaire", famille: "ordre", genres: [...GROS, ...TABLE, "camp", "chateau"], rangs: ["pauvre", "modeste"], age: [20, 54], profil: "malfrat", poids: 1.2,
    objet: ["un contrat plié dans la manche", "son dernier employeur"], tenue: ["une armure de cuir recousue", "sienne"], carrures: ["large", "sec", "massif", "robuste"], cases: [{ role: "chef", metiers: ["marchand", "contremaitre", "notaire", "percepteur"], libelle: "Qui {l'a engagé|l'a engagée}", raison: "un mercenaire ne reste pas sans solde" }] },
  { id: "prevot", formation: "Persuasion", passes: ["soldat", "guet", "deuil", "comptes", "seigneur", "copiste", "temple", "ruine"], m: "prévôt", f: "prévôte", famille: "autorite", genres: GROS, unique: true, rangs: ["notable"], age: [34, 72], profil: "noble", poids: 0.8,
    objet: ["un sceau de bronze dans une bourse", "les actes du bourg"], tenue: ["une robe sombre à col d'hermine usé", "indigo"], cases: [{ role: "chef", metiers: ["seigneur", "intendant", "marchand"], lien: ["lui a donné sa charge", "lui a donné sa charge"], libelle: "Qui {l'a nommé|l'a nommée}", raison: "une charge se doit à quelqu'un" }] },

  // Temple, soin, écrit
  { id: "pretre", formation: "Religion", passes: ["temple", "deuil", "fievre", "ruine", "fiancailles", "exil", "famine", "incendie", "seigneur"], m: "prêtre", f: "prêtresse", famille: "temple", genres: ["temple"], unique: true, tient: true, rangs: ["modeste", "aise", "notable"], age: [30, 80], profil: "pretre", poids: 3,
    objet: ["un symbole sacré poli par les doigts", "l'office"], tenue: ["une étole rapiécée avec soin", "garance"], cases: [{ role: "servant", ici: true, metiers: ["acolyte"], libelle: "Qui sert l'office", raison: "un temple forme sa relève" }] },
  { id: "acolyte", formation: "Religion", m: "acolyte", f: "acolyte", famille: "temple", genres: ["temple"], rangs: ["pauvre", "modeste"], age: [16, 60], profil: "acolyte", poids: 3,
    objet: ["une burette d'huile bouchée de cire", "les lampes du temple"], tenue: ["une robe de laine brute", "ocre"], cases: [{ role: "maitre", metiers: ["pretre"], libelle: "Qui {l'a formé|l'a formée}", raison: "un acolyte a eu un maître" }] },
  { id: "fossoyeur", formation: "Religion", m: "fossoyeur", f: "fossoyeuse", famille: "temple", genres: [...GROS, "temple"], unique: true, rangs: ["pauvre"], age: [20, 68], profil: "roturier", poids: 1.3,
    objet: ["une cordelette à nœuds pour mesurer", "les fosses"], arme: "Pelle", tenue: ["un manteau noir verdi aux épaules", "encre"], cases: [{ role: "client", mj: true, libelle: "Qui paie pour une tombe sans nom", raison: "un fossoyeur reçoit des demandes discrètes" }] },
  { id: "rebouteux", formation: "Médecine", m: "rebouteux", f: "rebouteuse", famille: "soin", genres: HAB, unique: true, rangs: ["pauvre", "modeste"], age: [26, 80], profil: "acolyte", poids: 1.5,
    objet: ["des attelles liées en fagot", "les os cassés"], tenue: ["une blouse propre, la seule du coin", "vessie"], cases: [{ role: "protege", mj: true, lien: ["se fait soigner en cachette", "se fait soigner en cachette"], libelle: "Quelqu'un {qu'il|qu'elle} soigne sans le dire", raison: "on vient {le|la} voir pour ce qu'on cache" }] },
  { id: "ecrivain", formation: "Histoire", m: "écrivain public", f: "écrivaine publique", famille: "ecrit", genres: GROS, unique: true, rangs: ["modeste"], age: [22, 78], profil: "roturier", poids: 1.4,
    objet: ["une écritoire pendue au cou", "les lettres des autres"], tenue: ["des manchettes de lustrine", "encre"], cases: [{ role: "client", mj: true, libelle: "Qui dicte des lettres sans les signer", raison: "un écrivain public lit tout ce qu'on n'ose pas dire" }] },
  { id: "notaire", formation: "Investigation", passes: ["copiste", "comptes", "temple", "ruine", "deuil", "seigneur", "fiancailles", "incendie"], m: "notaire", f: "notaire", famille: "ecrit", genres: GROS, unique: true, rangs: ["aise", "notable"], age: [32, 78], profil: "roturier", poids: 1,
    objet: ["un étui à parchemins cadenassé", "les actes en cours"], tenue: ["un habit noir, un col blanc", "encre"], cases: [{ role: "apprenti", libelle: "Qui recopie les actes", raison: "une étude a son clerc" }] },

  // Routes, retraite, grandes maisons
  { id: "messager", formation: "Survie", saufPasses: ["lignee"], m: "messager", f: "messagère", famille: "route", genres: [...GROS, "lande", "chateau"], rangs: ["pauvre", "modeste"], age: [16, 46], profil: "eclaireur", poids: 1.3,
    objet: ["un étui de cuir scellé", "le courrier du jour"], tenue: ["une veste courte, crottée", "vessie"], carrures: ["sec", "vif", "élancé", "menu"], cases: [{ role: "client", metiers: ["marchand", "notaire", "percepteur", "contremaitre", "epicier", "ecrivain"], libelle: "Qui lui confie des plis cachetés", raison: "un messager a des clients réguliers" }] },
  { id: "guide", formation: "Survie", saufPasses: ["lignee"], m: "guide", f: "guide", famille: "route", genres: ["hameau", "lande", "foret", "bourg"], exige: ["lande", "bois"], rangs: ["pauvre", "modeste"], age: [20, 62], profil: "eclaireur", poids: 1.3,
    objet: ["une carte refaite à la main", "les chemins qui changent"], tenue: ["des bottes ressemelées trois fois", "vessie"], carrures: ["sec", "élancé", "vif"], cases: [{ role: "client", metiers: ["marchand", "colporteur", "mercenaire", "herboriste", "mage", "ecrivain"], libelle: "Qui veut aller là où personne ne va", raison: "un guide reçoit des demandes imprudentes" }] },
  { id: "ermite", formation: "Nature", m: "ermite", f: "ermite", famille: "soin", genres: ["foret", "lande", "ruine"], rangs: ["pauvre"], age: [40, 80], profil: "druide", poids: 1.5,
    objet: ["un collier de graines séchées", "une graine par lune passée ici"], tenue: ["une robe de feutre vert, cousue de lichen", "vessie"], carrures: ["sec", "voûté", "menu", "élancé"], cases: [{ role: "habitue", metiers: ["colporteur", "berger", "epicier", "marchand", "herboriste", "guide"], libelle: "Qui lui apporte du sel et des nouvelles", raison: "même un ermite a une visite par lune" }] },
  { id: "intendant", formation: "Investigation", passes: ["soldat", "guet", "deuil", "comptes", "seigneur", "copiste", "temple", "ruine"], m: "intendant", f: "intendante", famille: "autorite", genres: ["chateau", "ville"], rangs: ["aise", "notable"], age: [30, 74], profil: "noble", poids: 1.5,
    objet: ["un registre relié, fermé d'un ruban", "les comptes de la maison"], tenue: ["un habit sobre, très bien coupé", "indigo"], cases: [chef(["seigneur", "marchand"])] },
  { id: "seigneur", formation: "Persuasion", passes: ["soldat", "deuil", "temple"], m: "seigneur des lieux", f: "dame des lieux", famille: "autorite", genres: ["chateau"], unique: true, tient: true, rangs: ["notable"], age: [22, 78], profil: "noble", poids: 1.5,
    objet: ["une chevalière armoriée", "sa maison"], tenue: ["du velours retaillé dans un plus vieux", "garance"], cases: [{ role: "rival", metiers: ["seigneur", "intendant", "notaire", "marchand"], lien: ["lui dispute des terres", "lui dispute des terres"], libelle: "Qui conteste ses terres", raison: "un domaine a toujours un voisin" }] },
  { id: "mage", formation: "Arcanes", passes: ["copiste", "temple", "ruine", "exil", "deuil", "seigneur", "fiancailles", "incendie"], m: "mage", f: "mage", famille: "ecrit", genres: ["tour", "ville"], unique: true, rangs: ["aise", "notable"], age: [32, 80], profil: "mage", poids: 0.8,
    objet: ["un grimoire tenu par une sangle", "ses sorts"], tenue: ["une robe brûlée aux manches", "indigo"], carrures: ["sec", "menu", "voûté", "élancé"], cases: [{ role: "fournisseur", metiers: ["herboriste", "colporteur", "guide", "marchand"], libelle: "Qui trouve ses composantes", raison: "un mage ne cueille pas tout lui-même" }] },
];

export const METIERS: Record<string, Metier> = Object.fromEntries(LISTE.map((m) => [m.id, m]));
export const TOUS_METIERS: readonly Metier[] = LISTE;
