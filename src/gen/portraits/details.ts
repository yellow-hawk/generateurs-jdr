// Catalogue : chaque marque et chaque objet que les tables peuvent écrire, son dessin et sa note de marge.
// La clé est le texte exact des tables (passes.ts, metiers.ts). Les causes courtes ne sortent d'ici qu'avec un détail
// qui porte sa cause, donc jamais en version joueurs.
import type { Apparence, Detail } from "../../core/pnj";
import { SUR_CORPS, type IdCorps, type SurCorps } from "./corps";
import { CROQUIS, type Dessin, type IdCroquis } from "./croquis";

export interface Fiche {
  id: string;
  /** Note courte, écrite dans la marge. */
  note: string;
  /** Cause courte, quand celle des tables est trop longue pour la marge. */
  cause?: string;
  corps?: SurCorps;
  croquis?: Dessin;
}

const corps = (id: IdCorps, note: string, cause?: string): Fiche => ({ id, note, ...(cause ? { cause } : {}), corps: SUR_CORPS[id] });
const croquis = (id: IdCroquis, note: string, cause?: string): Fiche => ({ id, note, ...(cause ? { cause } : {}), croquis: CROQUIS[id] });

/** Modèles tels qu'ils sont dans les tables, accords {masculin|féminin} compris. */
export const CATALOGUE: Record<string, Fiche> = {
  // ----- marques
  "une vieille brûlure sur l'avant-bras": croquis("brulure", "brûlure à l'avant-bras", "l'incendie de sa maison"),
  "de la boue fraîche aux ourlets, même par temps sec": croquis("boue-ourlets", "boue aux ourlets, même par temps sec", "les passages de nuit"),
  "un sourcil fendu": corps("sourcil-fendu", "sourcil fendu", "une caisse, une nuit de passage"),
  "deux doigts raides à la main gauche": croquis("doigts-raides", "deux doigts raides, main gauche", "un coup de masse"),
  "une longue cicatrice dans la paume": croquis("cicatrice-paume", "la paume entaillée", "l'outil de la dispute"),
  "une tache de naissance en croissant, derrière l'oreille": croquis("tache-croissant", "tache en croissant derrière l'oreille", "celle de sa vraie famille"),
  "des ongles rongés jusqu'au sang": croquis("ongles-ronges", "ongles rongés", "la honte de cette nuit"),
  "une trace de corde tout autour du poignet": croquis("corde-poignet", "trace de corde", "l'amarre du naufrage"),
  "le regard qui revient toujours à la porte": croquis("porte", "le regard revient toujours à la porte", "le noyé peut entrer"),
  "des points bleus de charbon sous la peau des mains": croquis("points-charbon", "charbon sous la peau", "les années de fond"),
  "un sursaut au moindre coup sourd": corps("sursaut", "sursaute au moindre coup sourd", "ceux derrière l'éboulis"),
  "une bosse d'écriture au majeur": croquis("bosse-majeur", "bosse au majeur", "six ans de registres"),
  "de l'encre fraîche au bord de la manche": croquis("encre-manche", "encre fraîche au bord de la manche", "le rapport de la semaine"),
  "une encoche à l'oreille droite": corps("encoche-oreille", "oreille entaillée", "la marque des petits voleurs"),
  "le dos toujours au mur": corps("dos-mur", "toujours le dos au mur", "le dernier de la bande"),
  "les yeux secs quand on parle des morts": croquis("yeux-secs", "les yeux secs quand on parle des morts", "la tombe est vide"),
  "une épaule plus basse que l'autre": corps("epaule-basse", "une épaule basse", "le poids du ballot"),
  "un temps d'arrêt quand on l'appelle par son nom": croquis("nom-hesite", "un temps d'arrêt quand on l'appelle", "ce n'est pas le sien"),
  "des joues marquées de petites cicatrices rondes": corps("joues-grelees", "les joues grêlées", "la fièvre"),
  "des mains lavées si souvent qu'elles sont à vif": croquis("mains-vif", "mains à vif, trop souvent lavées", "la peur de recommencer"),
  "la peau lisse et pâle autour des chevilles": croquis("chevilles", "peau lisse et pâle aux chevilles", "les fers"),
  "un numéro à demi effacé sur l'épaule": croquis("matricule", "un numéro à demi effacé, à l'épaule", "son matricule de forçat"),
  "un tatouage de lignes et de points sur le mollet": croquis("tatouage-mollet", "tatouage au mollet", "le plan du butin"),
  "les lèvres qui répètent en silence ce qu'on dit": croquis("levres", "répète en silence ce qu'on dit", "retenir, pour le vendre"),
  "trois lignes pâles sur le cou": corps("griffes-cou", "trois lignes au cou", "une bête, l'hiver"),
  "l'index droit qui tremble": croquis("index-tremble", "l'index droit tremble", "la flèche de trop"),
  "des doigts tachés d'une encre brune qui ne part pas": croquis("doigts-encre", "encre brune qui ne part pas", "l'encre de l'érudit"),
  "des cernes de quelqu'un qui lit la nuit": corps("cernes", "les cernes de qui lit la nuit", "le livre, chaque nuit"),
  "un geste de la main quand {il|elle} signe, comme pour effacer": croquis("signature", "signe, puis semble vouloir effacer", "la fausse signature"),
  "un œil qui compte les fenêtres en entrant quelque part": croquis("facade", "compte les fenêtres en entrant", "repérer les maisons"),
  "la main au col, sans y penser": croquis("main-col", "la main au col, sans y penser", "le souvenir de la corde"),
  "des cheveux teints, plus clairs à la racine": corps("cheveux-racines", "cheveux teints, clairs à la racine", "pour qu'on l'oublie"),
  "une mèche coupée ras sur la tempe": corps("tempe-rase", "la tempe rase", "la marque des bannis"),
  "une défense limée au ras de la lèvre": corps("defense-limee", "défense limée au ras de la lèvre", "passer inaperçu"),
  "des poings toujours fermés dans les poches": croquis("poings-poches", "poings toujours fermés, en poche", "la peur de sa force"),
  "un petit doigt mal remis": croquis("auriculaire", "petit doigt mal remis", "la dernière partie"),
  "l'oreille tendue vers la table d'à côté": corps("oreille-tendue", "l'oreille tendue vers la table d'à côté", "sa dette, en ragots"),
  "un bleu récent à la pommette": corps("bleu-pommette", "un bleu récent", "le premier avertissement"),
  "une feuille tatouée à l'intérieur du poignet": croquis("feuille-poignet", "feuille tatouée", "deux ans dans les bois"),
  "de la sève sèche sous les ongles": croquis("seve-ongles", "sève sous les ongles", "le dernier sabotage"),
  "une cicatrice d'écorce, dure et brune, sur l'épaule": croquis("ecorce-epaule", "une plaque d'écorce", "malédiction des siens"),
  // ----- objets du passé et du secret
  "un briquet d'amadou cousu dans une poche": croquis("briquet", "briquet cousu", "celui de cette nuit-là"),
  "des bottes trop neuves pour ses habits": croquis("bottes-neuves", "bottes trop neuves pour ses habits", "l'argent du silence"),
  "deux gobelets d'étain à la ceinture": croquis("gobelets", "deux gobelets", "un par survivant"),
  "un couteau dans la botte": croquis("couteau-botte", "couteau dans la botte", "si l'associé revient"),
  "une petite clé de cadenas au cou": corps("cle-cou", "petite clé de cadenas au cou", "le cadenas de la caisse"),
  "un insigne de régiment, caché dans la doublure": croquis("insigne", "insigne caché", "sa désertion"),
  "une bourse de cuir qui n'est pas à ses initiales": croquis("bourse-initiales", "bourse aux initiales d'un autre", "la bourse du sergent"),
  "un jouet de bois noirci, au fond de sa poche": croquis("jouet", "jouet noirci", "le village brûlé"),
  "un parchemin de maîtrise un peu trop bien encadré": croquis("diplome", "maîtrise un peu trop bien encadrée", "un faux"),
  "une lettre jamais envoyée, pliée en huit": croquis("lettre-pliee", "lettre pliée en huit, jamais envoyée", "ses aveux"),
  "un vieux carnet à la couverture arrachée": croquis("carnet-arrache", "carnet sans couverture", "celui du maître"),
  "un cordon de prière aux grains usés": croquis("priere", "cordon de prière", "son enfance au temple"),
  "un livre enveloppé dans un linge, jamais ouvert devant témoin": croquis("livre-linge", "livre dans un linge, jamais ouvert", "le registre volé"),
  "un anneau de vœux porté au mauvais doigt": croquis("anneau-voeux", "anneau de vœux au mauvais doigt", "les vœux rompus"),
  "une bague au chaton vide": croquis("bague-vide", "bague sans pierre", "la pierre a payé les dettes"),
  "un mouchoir brodé de deux lettres décousues": croquis("mouchoir-brode", "mouchoir, deux lettres décousues", "ses vraies initiales"),
  "une liasse de vieux contrats, ficelée serré": croquis("contrats", "liasse de contrats", "la preuve"),
  "une gourde qui ne contient que de l'eau": croquis("gourde", "gourde où il n'y a que de l'eau", "plus une goutte d'alcool"),
  "une vieille tarière qu'{il|elle} ne prête jamais": croquis("tariere", "vieille tarière, jamais prêtée", "elle a percé la coque"),
  "un caillou brillant percé, en pendentif": corps("pendentif-caillou", "caillou brillant", "un morceau du filon"),
  "une scie courte, rouillée, rangée à part": croquis("scie-courte", "scie rouillée, rangée à part", "la scie de l'étai"),
  "un manteau à la doublure raide": corps("doublure-raide", "doublure raide", "les comptes, cousus dedans"),
  "un sac de voyage toujours prêt, près de la porte": croquis("sac-voyage", "sac toujours prêt, près de la porte", "partir dans l'heure"),
  "une pièce coupée en deux, en médaille": corps("piece-coupee", "pièce coupée en deux, en médaille", "le signe de la bande"),
  "des épingles à cheveux en acier": corps("epingles", "épingles d'acier", "de quoi forcer une serrure"),
  "deux alliances au même doigt": croquis("alliances-deux", "deux alliances, un seul doigt", "un deuil de quatre ans"),
  "une fiole vide, enveloppée dans un gant": croquis("fiole-gant", "fiole dans un gant", "le reste du poison"),
  "un dessin d'enfant plié dans son étui": croquis("dessin-enfant", "dessin d'enfant plié dans un étui", "l'autre famille"),
  "un flacon étiqueté de sa main, jamais débouché": croquis("flacon", "flacon jamais ouvert", "le faux remède"),
  "un cachet de cire recollé, gardé dans une boîte": croquis("cachet", "cachet de cire recollé, en boîte", "la lettre ouverte"),
  "un petit carnet couvert de croix": croquis("carnet-croix", "carnet de croix", "la liste des morts"),
  "un panier toujours garni pour deux": croquis("panier", "panier toujours garni pour deux", "les repas du malade"),
  "cinq cailloux identiques dans une bourse": croquis("cailloux", "cinq cailloux identiques", "un par an de bagne"),
  "des gants blancs, reprisés aux doigts": croquis("gants-blancs", "gants reprisés", "la table du seigneur"),
  "un bâton de cire rouge entamé": croquis("cire-rouge", "bâton de cire rouge entamé", "le faux testament"),
  "une timbale d'argent gravée d'un blason limé": croquis("timbale", "timbale au blason limé", "cadeau de naissance"),
  "une chaîne lourde, pour une porte sans animal derrière": croquis("chaine", "lourde chaîne, mais pas d'animal", "les nuits de pleine lune"),
  "un morceau de viande séchée, trop dur pour un homme": croquis("viande", "viande trop dure pour un homme", "la part de la bête"),
  "des lunettes trop fortes pour ses yeux": croquis("lunettes", "lunettes trop fortes pour ses yeux", "celles de l'érudit"),
  "un calque de carte, où un chemin est barré": croquis("calque-carte", "calque, chemin barré", "la vraie carte"),
  "un quignon de pain toujours en poche": croquis("quignon", "quignon de pain toujours en poche", "l'année de la famine"),
  "un sachet de grains cousu à l'ourlet": croquis("sachet-grains", "grains dans l'ourlet", "les semences volées"),
  "un sabot d'enfant pendu à une ficelle": croquis("sabot-enfant", "sabot d'enfant", "le sabot de son frère"),
  "une balle de jonglage en cuir, polie par l'usage": croquis("balle", "balle de jonglage", "les années de foire"),
  "un coffret à grelots, dont on a bourré les grelots de laine": croquis("coffret-grelots", "coffret aux grelots bourrés de laine", "la caisse de la troupe"),
  "un jeu de cartes auquel il en manque une": croquis("cartes", "jeu où il manque une carte", "ce que la carte montrait"),
  "un vieux sifflet de guet, sans sa bille": croquis("sifflet-guet", "sifflet sans bille", "ses années au guet"),
  "une bourse plus lourde que son métier": croquis("bourse-lourde", "bourse trop lourde pour son métier", "les pots-de-vin"),
  "une clé plus grosse que sa porte": croquis("cle-cellule", "clé plus grosse que sa porte", "la clé des cellules"),
  "un ruban blanc noué à son sac": croquis("ruban-sac", "ruban blanc noué au sac", "la noce manquée"),
  "une ceinture à boucle d'argent": croquis("boucle-argent", "ceinture à boucle d'argent", "le reste de la dot"),
  "trois amulettes de dieux différents": corps("amulettes", "trois amulettes, trois dieux", "ce qu'a montré la cave"),
  "une fibule de clan, portée à l'envers": corps("fibule-envers", "fibule à l'envers", "la querelle du clan"),
  "un calepin plein de dates et d'heures": croquis("calepin", "calepin de dates et d'heures", "ses observations"),
  "un tube de cuivre scellé aux deux bouts": croquis("tube-cuivre", "tube de cuivre scellé aux deux bouts", "le traité"),
  "un miroir de poche piqué de rouille": croquis("miroir", "miroir piqué", "les signaux de la colline"),
  "un peigne de corne gravé en deux langues": croquis("peigne", "peigne en deux langues", "laissé par sa mère"),
  "une paire de dés d'os, polis par la main": croquis("des", "dés d'os polis par la main", "ils sont pipés"),
  "un acte de propriété corné, toujours sur {lui|elle}": croquis("acte", "acte corné", "la maison gagnée aux dés"),
  "un outil gravé de trois séries d'initiales": croquis("outil-initiales", "outil gravé de trois initiales", "trois générations"),
  "un médaillon au portrait d'inconnus": corps("medaillon", "médaillon, portraits d'inconnus", "trouvé avec les papiers"),
  "une truelle propre, rangée avec soin": croquis("truelle", "truelle propre, rangée avec soin", "le mur d'une nuit"),
  "une cosse noire de la taille d'un poing": croquis("cosse", "cosse noire, grosse comme un poing", "ce qui a été planté"),
  // ----- outils du métier
  "un trousseau de clés à la ceinture": croquis("trousseau", "trousseau de clés", "les chambres"),
  "un torchon jeté sur l'épaule": corps("torchon", "un torchon"),
  "un tire-bouchon pendu à un cordon": corps("tire-bouchon", "tire-bouchon"),
  "une louche passée dans la ceinture": croquis("louche", "une louche"),
  "une étrille dans la poche": croquis("etrille", "une étrille", "les chevaux"),
  "une vielle dans un sac de toile": croquis("vielle", "une vielle"),
  "un bâton marqué d'une encoche par histoire": croquis("baton-encoches", "une encoche par histoire"),
  "un boulier de poche": croquis("boulier", "un boulier"),
  "une balance pliante": croquis("balance", "une balance"),
  "une loupe rayée": croquis("loupe", "loupe rayée", "ce qu'on lui apporte"),
  "un ballot à tiroirs sur le dos": corps("ballot", "ballot à tiroirs", "tout est à vendre"),
  "des pinces noircies à la ceinture": croquis("pinces", "pinces noircies"),
  "un cordeau enroulé au poignet": croquis("cordeau-poignet", "un cordeau"),
  "un compas de bois usé": croquis("compas", "compas usé"),
  "un racloir dans un étui gras": croquis("racloir", "un racloir"),
  "une navette de buis dans la manche": croquis("navette", "navette de buis"),
  "un fil à couper la terre, noué au doigt": croquis("fil-doigt", "un fil au doigt"),
  "une alène piquée dans un bouchon": croquis("alene", "une alène"),
  "une lame à grigner derrière l'oreille": corps("lame-oreille", "lame à grigner"),
  "une pierre à affûter dans un étui de corne": croquis("pierre-affuter", "pierre à affûter"),
  "une lime plate dans la poche": croquis("lime", "une lime"),
  "un crible à charbon dans le dos": corps("crible", "crible à charbon"),
  "un marteau à marquer les troncs": croquis("marteau", "marteau à marquer"),
  "une corne pour appeler l'autre rive": croquis("corne", "corne d'appel"),
  "un couteau à corde au cou": corps("couteau-corde", "couteau à corde"),
  "des hameçons piqués au chapeau": corps("hamecons", "des hameçons"),
  "un crochet de portefaix": croquis("crochet", "crochet de portefaix"),
  "une serpette au manche refait": croquis("serpette", "serpette", "les haies, les vignes"),
  "un sifflet d'os": croquis("sifflet-os", "sifflet d'os"),
  "un maillet à repiquer la meule": croquis("maillet", "un maillet"),
  "un enfumoir cabossé": croquis("enfumoir", "un enfumoir"),
  "un couteau à lame de cuivre": croquis("couteau-cuivre", "lame de cuivre"),
  "une lampe à graisse accrochée au col": corps("lampe-col", "lampe à graisse"),
  "un carnet de présence au crayon": croquis("carnet-presence", "carnet de présence"),
  "un sifflet de fer": croquis("sifflet-fer", "sifflet de fer"),
  "une sacoche à deux serrures": croquis("sacoche", "deux serrures", "la recette du péage"),
  "une lanterne sourde": croquis("lanterne", "lanterne sourde"),
  "un contrat plié dans la manche": croquis("contrat-manche", "contrat dans la manche"),
  "un sceau de bronze dans une bourse": croquis("sceau-bourse", "sceau de bronze"),
  "un symbole sacré poli par les doigts": croquis("symbole-sacre", "symbole sacré"),
  "une burette d'huile bouchée de cire": croquis("burette", "burette d'huile", "les lampes"),
  "une cordelette à nœuds pour mesurer": croquis("cordelette-noeuds", "corde à nœuds"),
  "des attelles liées en fagot": croquis("attelles", "des attelles"),
  "une écritoire pendue au cou": corps("ecritoire", "une écritoire", "les lettres des autres"),
  "un étui à parchemins cadenassé": croquis("etui-cadenas", "étui cadenassé"),
  "un étui de cuir scellé": croquis("etui-scelle", "étui scellé"),
  "une carte refaite à la main": croquis("carte-refaite", "carte refaite", "les chemins changent"),
  "un collier de graines séchées": corps("collier-graines", "collier de graines", "une par lune passée ici"),
  "un registre relié, fermé d'un ruban": croquis("registre", "registre fermé", "les comptes"),
  "une chevalière armoriée": croquis("chevaliere", "une chevalière"),
  "un grimoire tenu par une sangle": croquis("grimoire", "un grimoire"),
  // ----- monde d'exemple
  "une cicatrice au sourcil": corps("sourcil-fendu", "une cicatrice", "éclat de bois, du temps des radeaux"),
  "une grosse clé de fer, à part des autres": croquis("cle-cellule", "la grosse clé", "la cave"),
  "de la suie au col": corps("suie-col", "suie au col", "la galerie"),
  "un nez cassé": corps("nez-casse", "nez cassé", "deux fois"),
  "un torchon sur l'épaule": corps("torchon", "un torchon"),
  "un cure-dent qui ne bouge jamais": corps("cure-dent", "un cure-dent"),
  "un chapeau de paille": corps("chapeau-paille", "chapeau de paille"),
};

const genres = (t: string) => [0, 1].map((i) => t.replace(/\{([^{}|]*)\|([^{}]*)\}/g, (_, m: string, f: string) => (i ? f : m)));
const INDEX = new Map(Object.entries(CATALOGUE).flatMap(([t, f]) => genres(t).map((x) => [x, f] as const)));

/** Textes écrits à la main : le dessin le plus proche par le mot. Le premier qui convient l'emporte. */
const PAR_MOT: [RegExp, string][] = [
  [/trousseau|clés/i, "un trousseau de clés à la ceinture"], [/clé\b/i, "une petite clé de cadenas au cou"], [/nez (cassé|tordu)/i, "un nez cassé"], [/cure-dent/i, "un cure-dent qui ne bouge jamais"],
  [/torchon/i, "un torchon sur l'épaule"], [/chapeau/i, "un chapeau de paille"], [/suie/i, "de la suie au col"], [/sourcil/i, "une cicatrice au sourcil"], [/oreille .*(coupée|entaill|encoche)|encoche/i, "une encoche à l'oreille droite"],
  [/brûlure/i, "une vieille brûlure sur l'avant-bras"], [/épaule/i, "une épaule plus basse que l'autre"], [/cernes/i, "des cernes de quelqu'un qui lit la nuit"], [/anneau|bague|chevalière/i, "une chevalière armoriée"], [/alliance/i, "deux alliances au même doigt"],
  [/médaillon/i, "un médaillon au portrait d'inconnus"], [/amulette/i, "trois amulettes de dieux différents"], [/pendentif/i, "un caillou brillant percé, en pendentif"], [/lunettes|binocle/i, "des lunettes trop fortes pour ses yeux"],
  [/couteau|dague/i, "un couteau à corde au cou"], [/bourse/i, "un sceau de bronze dans une bourse"], [/gourde/i, "une gourde qui ne contient que de l'eau"], [/lanterne/i, "une lanterne sourde"], [/sifflet/i, "un sifflet de fer"], [/registre/i, "un registre relié, fermé d'un ruban"],
  [/livre|grimoire/i, "un grimoire tenu par une sangle"], [/lettre|parchemin|contrat/i, "une lettre jamais envoyée, pliée en huit"], [/\bcarte\b/i, "une carte refaite à la main"], [/\bdés\b/i, "une paire de dés d'os, polis par la main"], [/marteau/i, "un marteau à marquer les troncs"], [/ruban/i, "un ruban blanc noué à son sac"],
];

/** Fiche de dessin d'un détail ; undefined si rien ne le représente (il garde alors sa note, sans dessin). */
export function ficheDe(texte: string): Fiche | undefined {
  const f = INDEX.get(texte);
  if (f) return f;
  const cle = PAR_MOT.find(([r]) => r.test(texte))?.[1];
  // Le dessin est celui d'un objet voisin, mais la note reprend les mots du carnet.
  return cle ? { ...INDEX.get(cle)!, note: raccourcir(texte), cause: undefined } : /cicatrice|balafre/i.test(texte) ? corps("cicatrice-joue", raccourcir(texte)) : undefined;
}

export function raccourcir(texte: string, max = 40): string {
  const t = texte.split(/,| qui | où /)[0]!.replace(/^(?:(?:une|un|des|du|de la) |de l')/i, "").trim();
  return t.length <= max ? t : `${t.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

export interface DetailDessine {
  detail: Detail;
  fiche?: Fiche;
}
export const detailsDe = (a: Pick<Apparence, "marques" | "objets">): DetailDessine[] => [...a.marques, ...a.objets].map((detail) => {
  const fiche = ficheDe(detail.texte);
  return fiche ? { detail, fiche } : { detail };
});
