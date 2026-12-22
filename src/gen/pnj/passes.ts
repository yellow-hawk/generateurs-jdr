// Passés, et les secrets que chacun laisse derrière lui. Un secret n'existe que comme suite d'un passé :
// c'est ce qui rend l'ensemble cohérent. Tout ce fichier est réservé au MJ, sauf le texte des marques
// et des objets visibles, écrits pour ne rien dire à qui ne sait pas.
// Accords : {masculin|féminin} du PNJ ; {X}, {de X}, {à X} : page visée ; <lui|elle> : genre de la page visée.
import type { IdPeuple, Rang } from "../../core/pnj";

/** Page visée : une faction, un lieu voisin, un donjon, une personne, ou le lieu où il vit. */
export type Cible = "faction" | "lieu" | "donjon" | "pnj" | "ici";

export interface Trace {
  sorte: "marque" | "objet";
  texte: string;
  cause: string;
  /** Caché, ou trop parlant : le MJ le garde pour le moment où un joueur regarde de près. */
  cache?: boolean;
}

export interface Secret {
  id: string;
  texte: string;
  cible?: Cible;
  /** Relation lue sur sa page, puis sur la page visée. Obligatoire avec une cible. */
  lien?: [string, string];
  trace: Trace;
  /** Conditions propres à ce secret, en plus de celles du passé. */
  age?: [number, number];
  familles?: string[];
  saufMetiers?: string[];
  /** Impossible si la page visée est aussi son employeur. */
  saufEmployeur?: boolean;
  /** Case vide que ce secret ouvre. Ce qu'elle impose à la page créée : SUITES, dans attentes.ts. */
  attend?: { type: "pnj" | "objet" | "lieu"; role?: string; libelle: string; raison: string };
  /** Double vie : le profil de stats suit, si le métier n'en impose pas un. */
  profil?: string;
}

export interface Passe {
  id: string;
  texte: string;
  cible?: Cible;
  trace: Trace;
  /** Conditions. */
  age?: [number, number];
  exige?: string[];
  rangs?: Rang[];
  peuples?: IdPeuple[];
  familles?: string[];
  saufFamilles?: string[];
  /** Familles de métiers où ce passé est plus fréquent. */
  mene?: string[];
  /** Attitude envers des inconnus : amicale, indifférente, méfiante, hostile. */
  humeur: [number, number, number, number];
  alignements: string[];
  themes: string[];
  poids?: number;
  secrets: [Secret, Secret, Secret, ...Secret[]];
}

export const PASSES: readonly Passe[] = [
  {
    id: "incendie", exige: ["bois", "charbon", "lande"], themes: ["feu", "perte"], humeur: [2, 3, 3, 1], alignements: ["neutre bon", "neutre", "loyal neutre"],
    texte: "A perdu sa maison dans un feu de lande, une nuit où personne n'a sonné la cloche.",
    trace: { sorte: "marque", texte: "une vieille brûlure sur l'avant-bras", cause: "l'incendie qui a pris sa maison" },
    secrets: [
      { id: "incendie-allume", texte: "C'est {lui|elle} qui a allumé le feu, en brûlant des fagots trop près des murs. Il y a eu deux morts.",
        trace: { sorte: "objet", texte: "un briquet d'amadou cousu dans une poche", cause: "celui de cette nuit-là ; il n'a plus jamais servi", cache: true },
        attend: { type: "pnj", role: "victime", libelle: "Qui a perdu les siens dans le feu", raison: "l'incendie a fait deux morts" } },
      { id: "incendie-rente", cible: "faction", texte: "{X} lui verse de l'argent à chaque lune pour se taire : le feu était voulu.", lien: ["touche son argent pour se taire", "paie son silence sur l'incendie"],
        trace: { sorte: "objet", texte: "des bottes trop neuves pour ses habits", cause: "l'argent du silence", cache: true },
        attend: { type: "pnj", role: "temoin", libelle: "Un autre survivant, jamais payé", raison: "le feu a laissé plus d'un témoin" } },
      { id: "incendie-frere", age: [26, 80], texte: "On {le|la} croit seul{|e} survivant{|e}. Son frère s'en est tiré aussi, et {il|elle} cache où il est.",
        trace: { sorte: "objet", texte: "deux gobelets d'étain à la ceinture", cause: "un pour chaque survivant" },
        attend: { type: "pnj", role: "parent", libelle: "Son frère, que tous croient mort", raison: "deux survivants, un seul connu" } },
    ],
  },
  {
    id: "contrebande", age: [27, 80], themes: ["fraude", "argent"], humeur: [1, 3, 4, 1], alignements: ["neutre", "chaotique neutre"], mene: ["eau", "commerce", "auberge", "route"], saufFamilles: ["temple", "autorite"],
    texte: "A fait passer des marchandises sans payer les taxes pendant dix ans, puis a arrêté du jour au lendemain.",
    trace: { sorte: "marque", texte: "un sourcil fendu", cause: "une caisse tombée pendant un passage de nuit" },
    secrets: [
      { id: "contrebande-continue", texte: "{Il|Elle} n'a jamais arrêté. Une nuit par lune, les caisses passent encore.", profil: "espion",
        trace: { sorte: "marque", texte: "de la boue fraîche aux ourlets, même par temps sec", cause: "le sentier des passages de nuit", cache: true },
        attend: { type: "pnj", role: "acheteur", libelle: "Qui rachète les caisses", raison: "une contrebande a un acheteur au bout" } },
      { id: "contrebande-vendus", texte: "{Il|Elle} a arrêté en vendant ses associés au guet. L'un d'eux vient de sortir de prison.",
        trace: { sorte: "objet", texte: "un couteau dans la botte", cause: "l'associé peut venir n'importe quel soir", cache: true },
        attend: { type: "pnj", role: "victime", libelle: "L'associé trahi, sorti de prison", raison: "une trahison a une victime" } },
      { id: "contrebande-caisse", cible: "ici", texte: "Une dernière caisse dort toujours cachée {à X}. Personne n'est venu la chercher, et {il|elle} n'ose pas l'ouvrir.", lien: ["y cache une caisse que personne ne réclame", "une caisse oubliée y est cachée"],
        trace: { sorte: "objet", texte: "une petite clé de cadenas au cou", cause: "le cadenas de la caisse" },
        attend: { type: "objet", libelle: "Ce que contient la caisse", raison: "une caisse oubliée contient quelque chose" } },
    ],
  },
  {
    id: "soldat", age: [26, 80], themes: ["guerre"], humeur: [2, 3, 3, 1], alignements: ["loyal neutre", "neutre", "loyal bon"], mene: ["ordre", "autorite"], saufFamilles: ["temple"],
    texte: "A servi huit ans comme soldat avant de rendre ses armes.",
    trace: { sorte: "marque", texte: "deux doigts raides à la main gauche", cause: "un coup de masse reçu à la guerre" },
    secrets: [
      { id: "soldat-deserteur", texte: "{Il|Elle} n'a rien rendu : {il|elle} a déserté la veille d'une bataille. Son nom est resté sur une liste.",
        trace: { sorte: "objet", texte: "un insigne de régiment, caché dans la doublure", cause: "la preuve de sa désertion", cache: true },
        attend: { type: "pnj", role: "poursuivant", libelle: "Qui tient la liste des déserteurs", raison: "un déserteur est recherché" } },
      { id: "soldat-solde", texte: "{Il|Elle} a laissé mourir son sergent pour garder la solde de la troupe.",
        trace: { sorte: "objet", texte: "une bourse de cuir qui n'est pas à ses initiales", cause: "la bourse du sergent", cache: true },
        attend: { type: "pnj", role: "victime", libelle: "La famille du sergent", raison: "le sergent avait une famille" } },
      { id: "soldat-ordre", age: [31, 80], texte: "{Il|Elle} a obéi à l'ordre de brûler un village. Un enfant a vu son visage.",
        trace: { sorte: "objet", texte: "un jouet de bois noirci, au fond de sa poche", cause: "ramassé dans le village brûlé", cache: true },
        attend: { type: "pnj", role: "temoin", libelle: "L'enfant du village, qui a grandi", raison: "un enfant a tout vu" } },
    ],
  },
  {
    id: "renvoi", age: [23, 70], themes: ["metier", "honte"], humeur: [2, 3, 3, 1], alignements: ["neutre", "chaotique neutre", "chaotique bon"], familles: ["artisanat", "soin", "ecrit", "auberge", "commerce"],
    texte: "A été renvoy{é|ée} par son premier maître, après sept ans à ses côtés.",
    trace: { sorte: "marque", texte: "une longue cicatrice dans la paume", cause: "l'outil lâché le jour de la dispute" },
    secrets: [
      { id: "renvoi-lettres", familles: ["artisanat", "ecrit"], texte: "{Il|Elle} n'a jamais fini son apprentissage. Ses lettres de maîtrise sont fausses.",
        trace: { sorte: "objet", texte: "un parchemin de maîtrise un peu trop bien encadré", cause: "le faux", cache: true },
        attend: { type: "pnj", role: "maitre-chanteur", libelle: "Qui a écrit les fausses lettres", raison: "un faux a un faussaire" } },
      { id: "renvoi-accuse", texte: "{Il|Elle} a blessé le fils du maître, et un autre apprenti a été puni à sa place.",
        trace: { sorte: "objet", texte: "une lettre jamais envoyée, pliée en huit", cause: "des aveux qu'{il|elle} n'ose pas poster", cache: true },
        attend: { type: "pnj", role: "victime", libelle: "L'apprenti puni à sa place", raison: "un autre a payé" } },
      { id: "renvoi-modeles", texte: "{Il|Elle} est parti{|e} avec le carnet du maître et vend ses secrets de métier comme les siens.",
        trace: { sorte: "objet", texte: "un vieux carnet à la couverture arrachée", cause: "le carnet du maître, sans son nom" },
        attend: { type: "pnj", role: "maitre", libelle: "Le maître volé", raison: "le carnet manque à quelqu'un" } },
    ],
  },
  {
    id: "temple", themes: ["foi", "savoir"], humeur: [4, 3, 2, 0], alignements: ["loyal bon", "neutre bon", "loyal neutre"], mene: ["temple", "soin", "ecrit"],
    texte: "A été confié{|e} à un temple dès l'enfance, et y a appris à lire.",
    trace: { sorte: "objet", texte: "un cordon de prière aux grains usés", cause: "son enfance au temple" },
    secrets: [
      { id: "temple-registre", age: [20, 80], texte: "{Il|Elle} a emporté le registre des dons, et sait qui a payé pour quels pardons.",
        trace: { sorte: "objet", texte: "un livre enveloppé dans un linge, jamais ouvert devant témoin", cause: "le registre volé au temple", cache: true },
        attend: { type: "pnj", role: "commanditaire", libelle: "Le premier nom du registre", raison: "quelqu'un a acheté son pardon" } },
      { id: "temple-noble", age: [16, 60], saufMetiers: ["seigneur"], texte: "{Il|Elle} est l'enfant d'une grande maison, qui paie encore le temple pour que cela ne se sache pas.",
        trace: { sorte: "marque", texte: "une tache de naissance en croissant, derrière l'oreille", cause: "la même que dans sa vraie famille" },
        attend: { type: "pnj", role: "commanditaire", libelle: "Qui paie le temple chaque année", raison: "une grande maison achète le silence" } },
      { id: "temple-voeux", age: [22, 80], familles: ["temple", "ecrit", "soin", "autorite"], texte: "{Il|Elle} a rompu ses vœux, et signe encore des actes sacrés qui ne valent plus rien.",
        trace: { sorte: "objet", texte: "un anneau de vœux porté au mauvais doigt", cause: "les vœux rompus", cache: true },
        attend: { type: "pnj", role: "victime", libelle: "Un couple qui se croit marié", raison: "ses actes ne valent rien" } },
    ],
  },
  {
    id: "ruine", themes: ["argent", "honte", "perte"], humeur: [1, 3, 4, 1], alignements: ["neutre", "loyal neutre", "neutre bon"],
    texte: "Vient d'une famille riche, ruinée en une saison.",
    trace: { sorte: "objet", texte: "une bague au chaton vide", cause: "la pierre a été vendue pour payer les dettes" },
    secrets: [
      { id: "ruine-des", age: [26, 80], texte: "La ruine vient {de lui|d'elle} : {il|elle} a joué la maison aux dés, en une nuit.",
        trace: { sorte: "marque", texte: "des ongles rongés jusqu'au sang", cause: "la honte de cette nuit" },
        attend: { type: "pnj", role: "parent", libelle: "Son frère, qui cherche le coupable", raison: "la famille ne sait pas qui l'a ruinée" } },
      { id: "ruine-nom", texte: "{Il|Elle} vit sous un faux nom. Le vrai ferait accourir les créanciers.",
        trace: { sorte: "objet", texte: "un mouchoir brodé de deux lettres décousues", cause: "les initiales de son vrai nom" },
        attend: { type: "pnj", role: "creancier", libelle: "Qui cherche encore à se faire payer", raison: "une ruine laisse des créanciers" } },
      { id: "ruine-vengeance", cible: "faction", texte: "{Il|Elle} a la preuve que {X} a provoqué la ruine des siens, et attend le bon moment.", lien: ["garde de quoi lui nuire", "a ruiné sa famille"],
        trace: { sorte: "objet", texte: "une liasse de vieux contrats, ficelée serré", cause: "la preuve", cache: true },
        attend: { type: "pnj", role: "associe", libelle: "Qui l'aide à préparer son coup", raison: "une vengeance se prépare à deux" } },
    ],
  },
  {
    id: "naufrage", exige: ["eau"], age: [20, 80], themes: ["eau", "perte"], humeur: [2, 3, 3, 1], alignements: ["neutre", "neutre bon", "chaotique bon"], mene: ["eau"],
    texte: "A vécu sur les bateaux jusqu'à un naufrage qui a fait trois morts.",
    trace: { sorte: "marque", texte: "une trace de corde tout autour du poignet", cause: "l'amarre à laquelle {il|elle} s'est tenu{|e}" },
    secrets: [
      { id: "naufrage-barre", texte: "{Il|Elle} tenait la barre cette nuit-là, et {il|elle} avait bu.",
        trace: { sorte: "objet", texte: "une gourde qui ne contient que de l'eau", cause: "plus une goutte d'alcool depuis le naufrage" },
        attend: { type: "pnj", role: "victime", libelle: "La veuve d'un des noyés", raison: "le naufrage a fait trois morts" } },
      { id: "naufrage-voulu", texte: "Le bateau a été coulé exprès, pour cacher ce qu'il transportait. {Il|Elle} a percé la coque.",
        trace: { sorte: "objet", texte: "une vieille tarière qu'{il|elle} ne prête jamais", cause: "l'outil qui a percé la coque", cache: true },
        attend: { type: "pnj", role: "commanditaire", libelle: "Qui a payé pour couler le bateau", raison: "on ne coule pas un bateau pour rien" } },
      { id: "naufrage-noye", texte: "L'un des trois morts a regagné la rive. Depuis, il {le|la} fait chanter.",
        trace: { sorte: "marque", texte: "le regard qui revient toujours à la porte", cause: "le noyé peut entrer à tout moment" },
        attend: { type: "pnj", role: "maitre-chanteur", libelle: "Le noyé qui n'est pas mort", raison: "un des trois morts est vivant" } },
    ],
  },
  {
    id: "eboulement", exige: ["mine"], age: [19, 80], themes: ["mine", "perte"], humeur: [2, 3, 3, 1], alignements: ["neutre", "loyal neutre", "neutre bon"], mene: ["mine", "bois"],
    texte: "A travaillé sous terre jusqu'à l'éboulement qui a fermé sa galerie.",
    trace: { sorte: "marque", texte: "des points bleus de charbon sous la peau des mains", cause: "les années de fond" },
    secrets: [
      { id: "eboulement-voix", texte: "{Il|Elle} a entendu des voix derrière l'éboulis, et a laissé murer la galerie sans rien dire.",
        trace: { sorte: "marque", texte: "un sursaut au moindre coup sourd", cause: "les coups entendus derrière l'éboulis" },
        attend: { type: "pnj", role: "victime", libelle: "Qui attend toujours un mineur disparu", raison: "des hommes sont restés derrière" } },
      { id: "eboulement-filon", cible: "donjon", texte: "{Il|Elle} a trouvé de l'argent dans la roche {de X}, et n'en a parlé à personne.", lien: ["y connaît un filon d'argent", "un filon d'argent y attend"],
        trace: { sorte: "objet", texte: "un caillou brillant percé, en pendentif", cause: "un morceau du filon" },
        attend: { type: "pnj", role: "associe", libelle: "Qui sait creuser sans se faire voir", raison: "un filon ne se creuse pas seul" } },
      { id: "eboulement-etai", texte: "L'étai n'a pas cédé tout seul : {il|elle} l'avait scié, sur ordre.",
        trace: { sorte: "objet", texte: "une scie courte, rouillée, rangée à part", cause: "la scie de l'étai", cache: true },
        attend: { type: "pnj", role: "commanditaire", libelle: "Qui a donné l'ordre", raison: "l'éboulement a été commandé" } },
    ],
  },
  {
    id: "comptes", age: [24, 80], familles: ["ecrit", "commerce", "autorite", "ordre", "auberge", "temple", "soin", "artisanat"], cible: "faction", rangs: ["modeste", "aise", "notable"], themes: ["faction", "savoir"], humeur: [1, 3, 4, 1], alignements: ["loyal neutre", "neutre"], mene: ["ecrit", "commerce", "autorite", "ordre"],
    texte: "A tenu les comptes {de X} pendant six ans, et en est parti{|e} en bons termes, à ce qu'on dit.",
    trace: { sorte: "marque", texte: "une bosse d'écriture au majeur", cause: "six ans de registres" },
    secrets: [
      { id: "comptes-copie", cible: "faction", texte: "{Il|Elle} a gardé une copie des vrais comptes {de X}.", lien: ["garde une copie de ses vrais comptes", "ignore qu'il existe une copie de ses comptes"],
        trace: { sorte: "objet", texte: "un manteau à la doublure raide", cause: "les feuilles des comptes, cousues dedans" },
        attend: { type: "pnj", role: "acheteur", libelle: "Qui paierait cher ces comptes", raison: "une preuve pareille a un acheteur" } },
      { id: "comptes-espion", cible: "faction", profil: "espion", texte: "{Il|Elle} travaille toujours pour {X}, et lui écrit chaque semaine ce qui se dit ici.", lien: ["lui rapporte ce qui se dit ici", "reçoit ses rapports"],
        trace: { sorte: "marque", texte: "de l'encre fraîche au bord de la manche", cause: "le rapport de la semaine" },
        attend: { type: "pnj", role: "chef", libelle: "Qui lit ses rapports", raison: "un espion rend compte à quelqu'un" } },
      { id: "comptes-vol", cible: "faction", texte: "{Il|Elle} a détourné de l'argent, et {X} vient de rouvrir les registres.", lien: ["lui a volé de l'argent", "vient de rouvrir ses registres"],
        trace: { sorte: "objet", texte: "un sac de voyage toujours prêt, près de la porte", cause: "de quoi partir dans l'heure", cache: true },
        attend: { type: "pnj", role: "poursuivant", libelle: "Qui vérifie les registres", raison: "des registres rouverts ont un vérificateur" } },
    ],
  },
  {
    id: "rue", saufFamilles: ["autorite", "temple"], themes: ["fraude", "seul"], humeur: [1, 3, 4, 2], alignements: ["chaotique neutre", "neutre", "chaotique bon"], rangs: ["pauvre", "modeste"],
    texte: "A grandi dans la rue, avec une bande pour toute famille.",
    trace: { sorte: "marque", texte: "une encoche à l'oreille droite", cause: "la punition des petits voleurs, dans sa ville" },
    secrets: [
      { id: "rue-part", texte: "{Il|Elle} verse encore une part de ses gains à la bande qui l'a élevé{|e}.",
        trace: { sorte: "objet", texte: "une pièce coupée en deux, en médaille", cause: "le signe de la bande" },
        attend: { type: "pnj", role: "chef", libelle: "Qui ramasse la part de la bande", raison: "la bande envoie quelqu'un" } },
      { id: "rue-denonce", texte: "{Il|Elle} a dénoncé la bande. Tous ont été pendus, sauf un.",
        trace: { sorte: "marque", texte: "le dos toujours au mur", cause: "le dernier de la bande court encore" },
        attend: { type: "pnj", role: "poursuivant", libelle: "Le dernier de la bande", raison: "un seul a échappé à la corde" } },
      { id: "rue-serrures", profil: "espion", texte: "{Il|Elle} ouvre encore des serrures, les soirs de marché. Jamais deux fois la même maison.",
        trace: { sorte: "objet", texte: "des épingles à cheveux en acier", cause: "de quoi forcer une serrure", cache: true },
        attend: { type: "pnj", role: "acheteur", libelle: "Qui rachète ce qu'{il|elle} vole", raison: "un voleur a un receleur" } },
    ],
  },
  {
    id: "deuil", age: [30, 80], themes: ["perte", "famille"], humeur: [2, 4, 3, 0], alignements: ["neutre bon", "neutre", "loyal bon"],
    texte: "A enterré {sa femme|son mari} il y a quatre ans et n'en parle pas.",
    trace: { sorte: "objet", texte: "deux alliances au même doigt", cause: "la sienne et celle {de la défunte|du défunt}" },
    secrets: [
      { id: "deuil-vide", texte: "La tombe est vide. {Sa femme est partie|Son mari est parti} vivre ailleurs, sous un autre nom.",
        trace: { sorte: "marque", texte: "les yeux secs quand on parle des morts", cause: "la tombe est vide", cache: true },
        attend: { type: "pnj", role: "temoin", libelle: "Qui a creusé la tombe vide", raison: "un cercueil vide se remarque" } },
      { id: "deuil-poison", cible: "pnj", texte: "C'était du poison. {Il|Elle} l'a compris trop tard, et soupçonne {X}.", lien: ["<le|la> soupçonne d'un empoisonnement", "<le|la> soupçonne d'un empoisonnement"],
        trace: { sorte: "objet", texte: "une fiole vide, enveloppée dans un gant", cause: "ce qui restait du poison", cache: true },
        attend: { type: "pnj", role: "fournisseur", libelle: "Qui a vendu le poison", raison: "un poison s'achète quelque part" } },
      { id: "deuil-seconde", age: [34, 80], texte: "{La défunte|Le défunt} avait une seconde famille. {Il|Elle} lui envoie de l'argent sans dire d'où il vient.",
        trace: { sorte: "objet", texte: "un dessin d'enfant plié dans son étui", cause: "envoyé par la seconde famille" },
        attend: { type: "pnj", role: "enfant", libelle: "L'enfant de l'autre famille", raison: "l'argent part vers quelqu'un" } },
    ],
  },
  {
    id: "routes", age: [27, 80], themes: ["route", "argent"], humeur: [4, 3, 2, 0], alignements: ["neutre", "chaotique bon", "chaotique neutre"], mene: ["commerce", "route", "spectacle"],
    texte: "A fait les routes pendant douze ans, un ballot sur le dos.",
    trace: { sorte: "marque", texte: "une épaule plus basse que l'autre", cause: "le poids du ballot" },
    secrets: [
      { id: "routes-remede", texte: "{Il|Elle} a vendu un faux remède. Un enfant en est mort, deux villages plus loin.",
        trace: { sorte: "objet", texte: "un flacon étiqueté de sa main, jamais débouché", cause: "le dernier flacon du faux remède" },
        attend: { type: "pnj", role: "victime", libelle: "Le père de l'enfant", raison: "un faux remède a tué" } },
      { id: "routes-lettre", cible: "pnj", texte: "{Il|Elle} portait des lettres cachées pour {X}, et en a ouvert une.", lien: ["a lu une lettre qui lui était destinée", "ne sait pas que sa lettre a été lue"],
        trace: { sorte: "objet", texte: "un cachet de cire recollé, gardé dans une boîte", cause: "la lettre ouverte", cache: true },
        attend: { type: "pnj", role: "temoin", libelle: "Qui écrivait ces lettres", raison: "une lettre a deux bouts" } },
      { id: "routes-nom", texte: "{Il|Elle} a trouvé un voyageur mort au bord du chemin, et vit depuis avec son nom et sa bourse.",
        trace: { sorte: "marque", texte: "un temps d'arrêt quand on l'appelle par son nom", cause: "ce n'est pas le sien", cache: true },
        attend: { type: "pnj", role: "victime", libelle: "La famille du vrai voyageur", raison: "le mort était attendu quelque part" } },
    ],
  },
  {
    id: "fievre", age: [22, 80], themes: ["soin", "perte"], humeur: [3, 3, 3, 0], alignements: ["neutre bon", "loyal bon", "neutre"], mene: ["soin", "temple", "terre"],
    texte: "A soigné les malades pendant la fièvre qui a vidé son village.",
    trace: { sorte: "marque", texte: "des joues marquées de petites cicatrices rondes", cause: "la fièvre, dont {il|elle} a guéri" },
    secrets: [
      { id: "fievre-porteur", texte: "C'est {lui|elle} qui a apporté la fièvre au village, au retour d'un voyage. {Il|Elle} le savait.",
        trace: { sorte: "marque", texte: "des mains lavées si souvent qu'elles sont à vif", cause: "la peur de recommencer" },
        attend: { type: "pnj", role: "temoin", libelle: "Qui l'a vu{|e} rentrer malade", raison: "quelqu'un était à la porte ce jour-là" } },
      { id: "fievre-liste", texte: "{Il|Elle} vendait les remèdes au plus offrant, et garde la liste de ceux qu'{il|elle} a laissés mourir.",
        trace: { sorte: "objet", texte: "un petit carnet couvert de croix", cause: "la liste des morts", cache: true },
        attend: { type: "pnj", role: "victime", libelle: "Un nom rayé de la liste, par erreur", raison: "la liste compte un vivant" } },
      { id: "fievre-malade", cible: "ici", texte: "La fièvre n'est pas éteinte. {Il|Elle} cache un malade {à X}.", lien: ["y cache un malade", "un malade contagieux y est caché"],
        trace: { sorte: "objet", texte: "un panier toujours garni pour deux", cause: "les repas du malade", cache: true },
        attend: { type: "pnj", role: "protege", libelle: "Le malade caché", raison: "la fièvre a un dernier malade" } },
    ],
  },
  {
    id: "bagne", age: [25, 80], themes: ["fraude", "honte"], humeur: [1, 3, 3, 2], alignements: ["neutre", "chaotique neutre"], rangs: ["pauvre", "modeste"], saufFamilles: ["autorite", "temple"], mene: ["mine", "bois"],
    texte: "A purgé cinq ans de travaux forcés, et ne dit pas pourquoi.",
    trace: { sorte: "marque", texte: "la peau lisse et pâle autour des chevilles", cause: "les fers" },
    secrets: [
      { id: "bagne-evade", texte: "{Il|Elle} n'a pas fini sa peine : {il|elle} s'est évadé{|e}, il restait trois ans.",
        trace: { sorte: "marque", texte: "un numéro à demi effacé sur l'épaule", cause: "son matricule de forçat", cache: true },
        attend: { type: "pnj", role: "poursuivant", libelle: "Qui cherche le forçat manquant", raison: "un évadé est recherché" } },
      { id: "bagne-innocent", cible: "pnj", texte: "{Il|Elle} a payé pour le crime d'un autre. Le vrai coupable est {X}.", lien: ["a été {puni|punie} à sa place", "a fait cinq ans de bagne à sa place"],
        trace: { sorte: "objet", texte: "cinq cailloux identiques dans une bourse", cause: "un par année de bagne" },
        attend: { type: "pnj", role: "temoin", libelle: "Qui pourrait prouver son innocence", raison: "le vrai crime a eu un témoin" } },
      { id: "bagne-butin", texte: "Le butin que tout le monde croit perdu, {il|elle} l'a enterré avant d'être pris{|e}.",
        trace: { sorte: "marque", texte: "un tatouage de lignes et de points sur le mollet", cause: "le plan pour retrouver le butin" },
        attend: { type: "objet", libelle: "Le butin enterré", raison: "un butin attend sous terre" } },
    ],
  },
  {
    id: "seigneur", age: [22, 80], themes: ["savoir", "faction"], humeur: [2, 4, 3, 0], alignements: ["loyal neutre", "neutre", "loyal bon"], mene: ["auberge", "autorite", "ecrit"],
    texte: "A servi à la table d'un seigneur, assez près pour tout entendre.",
    trace: { sorte: "objet", texte: "des gants blancs, reprisés aux doigts", cause: "le service à la table du seigneur" },
    secrets: [
      { id: "seigneur-testament", texte: "{Il|Elle} a échangé un testament avant sa lecture, contre une belle somme.",
        trace: { sorte: "objet", texte: "un bâton de cire rouge entamé", cause: "la cire du faux testament" },
        attend: { type: "pnj", role: "victime", libelle: "L'héritier écarté", raison: "un testament échangé lèse quelqu'un" } },
      { id: "seigneur-oreille", cible: "faction", texte: "{Il|Elle} vendait à {X} ce qu'{il|elle} entendait à table, et {X} attend toujours la suite.", lien: ["lui vendait les secrets de son maître", "attend d'autres secrets"],
        trace: { sorte: "marque", texte: "les lèvres qui répètent en silence ce qu'on dit", cause: "l'habitude de tout retenir pour le vendre", cache: true },
        attend: { type: "pnj", role: "maitre-chanteur", libelle: "Qui sait qu'{il|elle} vendait son maître", raison: "un traître se fait remarquer" } },
      { id: "seigneur-enfant", age: [37, 80], texte: "{Il|Elle} élève l'enfant que le seigneur refuse de reconnaître, et le dit orphelin.",
        trace: { sorte: "objet", texte: "une timbale d'argent gravée d'un blason limé", cause: "le cadeau de naissance de l'enfant" },
        attend: { type: "pnj", role: "enfant", libelle: "L'enfant du seigneur", raison: "un enfant ignore d'où il vient" } },
    ],
  },
  {
    id: "chasse", exige: ["bois", "lande"], age: [22, 80], saufFamilles: ["ecrit", "autorite", "temple"], themes: ["nature", "seul"], humeur: [1, 4, 3, 1], alignements: ["neutre", "chaotique bon", "neutre bon"], mene: ["bois", "route", "terre", "ordre"],
    texte: "A chassé seul{|e} pendant des années, loin des villages.",
    trace: { sorte: "marque", texte: "trois lignes pâles sur le cou", cause: "une bête, l'hiver le plus dur" },
    secrets: [
      { id: "chasse-morsure", texte: "Ce n'était pas une bête ordinaire. À chaque pleine lune, la plaie s'ouvre, et {il|elle} s'enferme.",
        trace: { sorte: "objet", texte: "une chaîne lourde, pour une porte sans animal derrière", cause: "les nuits de pleine lune", cache: true },
        attend: { type: "pnj", role: "temoin", libelle: "Qui a entendu les cris, la nuit", raison: "une porte enchaînée fait parler" } },
      { id: "chasse-homme", cible: "lieu", texte: "{Il|Elle} a tué un homme en croyant tirer un cerf, et l'a enterré près {de X}.", lien: ["y a enterré un homme", "un homme y est enterré sans croix"],
        trace: { sorte: "marque", texte: "l'index droit qui tremble", cause: "la flèche de trop" },
        attend: { type: "pnj", role: "victime", libelle: "Qui cherche encore le disparu", raison: "l'homme avait une famille" } },
      { id: "chasse-louve", texte: "La bête qu'{il|elle} dit avoir tuée est vivante, et {il|elle} la nourrit en cachette.",
        trace: { sorte: "objet", texte: "un morceau de viande séchée, trop dur pour un homme", cause: "la part de la bête", cache: true },
        attend: { type: "pnj", role: "victime", libelle: "Qui perd des moutons chaque semaine", raison: "la bête mange plus que ce qu'on lui donne" } },
    ],
  },
  {
    id: "copiste", age: [22, 80], saufFamilles: ["bois", "mine", "eau"], themes: ["savoir"], humeur: [2, 4, 3, 0], alignements: ["neutre", "loyal neutre", "neutre bon"], mene: ["ecrit", "temple", "soin", "commerce"], rangs: ["modeste", "aise", "notable"],
    texte: "A copié des livres pour un érudit, jusqu'au jour où l'érudit a disparu.",
    trace: { sorte: "marque", texte: "des doigts tachés d'une encre brune qui ne part pas", cause: "l'encre de l'érudit" },
    secrets: [
      { id: "copiste-livre", profil: "cultiste", texte: "{Il|Elle} a gardé le dernier livre de l'érudit. Il lui parle, et {il|elle} commence à répondre.",
        trace: { sorte: "marque", texte: "des cernes de quelqu'un qui lit la nuit", cause: "le livre, chaque nuit" },
        attend: { type: "objet", libelle: "Le dernier livre de l'érudit", raison: "un livre pareil a une page à lui" } },
      { id: "copiste-prison", cible: "donjon", texte: "L'érudit n'a pas disparu : il est retenu {à X}, et {il|elle} le sait depuis le début.", lien: ["sait qui est retenu là-bas", "un érudit y est retenu"],
        trace: { sorte: "objet", texte: "des lunettes trop fortes pour ses yeux", cause: "celles de l'érudit", cache: true },
        attend: { type: "pnj", role: "erudit", libelle: "L'érudit disparu", raison: "l'érudit est vivant" } },
      { id: "copiste-cartes", saufEmployeur: true, cible: "faction", texte: "{Il|Elle} a vendu les cartes de l'érudit à {X}, avec une erreur volontaire.", lien: ["lui a vendu une carte fausse", "se sert d'une carte fausse sans le savoir"],
        trace: { sorte: "objet", texte: "un calque de carte, où un chemin est barré", cause: "la vraie carte", cache: true },
        attend: { type: "pnj", role: "victime", libelle: "Qui s'est perdu à cause de la carte", raison: "une carte fausse égare quelqu'un" } },
    ],
  },
  {
    id: "famine", themes: ["terre", "honte", "famille"], humeur: [3, 3, 3, 0], alignements: ["neutre bon", "neutre", "loyal neutre"], rangs: ["pauvre", "modeste"], mene: ["terre", "bois", "eau"],
    texte: "A quitté la ferme familiale l'année de la famine.",
    trace: { sorte: "objet", texte: "un quignon de pain toujours en poche", cause: "l'année de la famine" },
    secrets: [
      { id: "famine-semences", texte: "{Il|Elle} a volé les semences du village avant de partir. La famine a duré un an de plus.",
        trace: { sorte: "objet", texte: "un sachet de grains cousu à l'ourlet", cause: "ce qui reste des semences volées", cache: true },
        attend: { type: "pnj", role: "victime", libelle: "Qui a faim depuis cette année-là", raison: "le village n'a pas oublié" } },
      { id: "famine-frere", age: [26, 80], texte: "{Il|Elle} est parti{|e} de nuit, sans réveiller son frère. {Il|Elle} n'a jamais su s'il avait survécu.",
        trace: { sorte: "objet", texte: "un sabot d'enfant pendu à une ficelle", cause: "le sabot de son frère" },
        attend: { type: "pnj", role: "parent", libelle: "Son frère laissé derrière", raison: "le frère a peut-être survécu" } },
      { id: "famine-terre", age: [20, 55], cible: "faction", texte: "{Il|Elle} a vendu la terre à {X} en imitant la signature de son père.", lien: ["lui a vendu une terre volée aux siens", "possède une terre mal acquise"],
        trace: { sorte: "marque", texte: "un geste de la main quand {il|elle} signe, comme pour effacer", cause: "la fausse signature", cache: true },
        attend: { type: "pnj", role: "pere", libelle: "Le père, qui réclame sa terre", raison: "la vente ne vaut rien" } },
    ],
  },
  {
    id: "troupe", age: [20, 80], themes: ["route", "fraude"], humeur: [5, 3, 1, 0], alignements: ["chaotique bon", "chaotique neutre", "neutre"], mene: ["spectacle", "auberge", "commerce", "route"], saufFamilles: ["autorite", "temple"],
    texte: "A suivi une troupe de foire, de place en place, pendant sa jeunesse.",
    trace: { sorte: "objet", texte: "une balle de jonglage en cuir, polie par l'usage", cause: "les années de foire" },
    secrets: [
      { id: "troupe-maisons", profil: "espion", texte: "Pendant que la foule regardait, la troupe vidait les maisons. {Il|Elle} choisissait lesquelles.",
        trace: { sorte: "marque", texte: "un œil qui compte les fenêtres en entrant quelque part", cause: "l'habitude de repérer les maisons", cache: true },
        attend: { type: "pnj", role: "associe", libelle: "Un ancien de la troupe, de passage", raison: "la troupe tourne encore" } },
      { id: "troupe-recette", texte: "{Il|Elle} a quitté la troupe avec la recette de tout un été.",
        trace: { sorte: "objet", texte: "un coffret à grelots, dont on a bourré les grelots de laine", cause: "la caisse de la troupe, rendue muette", cache: true },
        attend: { type: "pnj", role: "poursuivant", libelle: "Qui réclame la recette", raison: "une troupe volée n'oublie pas" } },
      { id: "troupe-voyance", texte: "Son numéro de voyance n'était pas truqué. {Il|Elle} voit parfois juste, et a vu quelque chose arriver ici.",
        trace: { sorte: "objet", texte: "un jeu de cartes auquel il en manque une", cause: "la carte de ce qu'{il|elle} a vu, brûlée depuis" },
        attend: { type: "pnj", role: "client", libelle: "Qui vient {le|la} consulter en cachette", raison: "un don pareil se devine" } },
    ],
  },
  {
    id: "guet", age: [26, 80], themes: ["guerre", "faction"], humeur: [2, 3, 4, 0], alignements: ["loyal neutre", "loyal bon", "neutre"], mene: ["ordre", "autorite", "auberge"],
    texte: "A porté le tabard du guet dans une autre ville.",
    trace: { sorte: "objet", texte: "un vieux sifflet de guet, sans sa bille", cause: "ses années au guet" },
    secrets: [
      { id: "guet-porte", cible: "faction", texte: "{Il|Elle} laissait entrer les chariots {de X} sans les fouiller, contre une bourse.", lien: ["fermait les yeux sur ses chariots", "achetait son silence à la porte"],
        trace: { sorte: "objet", texte: "une bourse plus lourde que son métier", cause: "les pots-de-vin de la porte", cache: true },
        attend: { type: "pnj", role: "temoin", libelle: "Qui tenait la porte avec {lui|elle}", raison: "une garde se fait à deux" } },
      { id: "guet-innocent", texte: "{Il|Elle} a arrêté un innocent pour clore une affaire. L'homme a été pendu.",
        trace: { sorte: "marque", texte: "la main au col, sans y penser", cause: "le souvenir de la corde" },
        attend: { type: "pnj", role: "victime", libelle: "La fille du pendu", raison: "le pendu avait une famille" } },
      { id: "guet-cles", texte: "{Il|Elle} est parti{|e} avec un double des clés de la prison, et quelqu'un vient de l'apprendre.",
        trace: { sorte: "objet", texte: "une clé plus grosse que sa porte", cause: "la clé des cellules" },
        attend: { type: "pnj", role: "maitre-chanteur", libelle: "Qui veut emprunter la clé", raison: "une clé de prison intéresse quelqu'un" } },
    ],
  },
  {
    id: "fiancailles", age: [19, 70], themes: ["famille", "honte"], humeur: [3, 3, 3, 0], alignements: ["chaotique bon", "neutre", "chaotique neutre"],
    texte: "A rompu ses fiançailles la veille de la noce, et changé de pays.",
    trace: { sorte: "objet", texte: "un ruban blanc noué à son sac", cause: "la noce qui n'a pas eu lieu" },
    secrets: [
      { id: "fiancailles-dot", texte: "{Il|Elle} a gardé la dot, et l'a dépensée ici.",
        trace: { sorte: "objet", texte: "une ceinture à boucle d'argent", cause: "le reste de la dot" },
        attend: { type: "pnj", role: "creancier", libelle: "La belle-famille, qui veut la dot", raison: "une dot se rend" } },
      { id: "fiancailles-reconnu", age: [26, 80], cible: "pnj", texte: "Quelqu'un de l'autre famille vit ici : {X}. {Il|Elle} n'a pas encore été reconnu{|e}.", lien: ["craint d'en être {reconnu|reconnue}", "pourrait {le|la} reconnaître"],
        trace: { sorte: "marque", texte: "des cheveux teints, plus clairs à la racine", cause: "la peur d'être reconnu{|e}" },
        attend: { type: "pnj", role: "parent", libelle: "Qui l'a aidé{|e} à fuir", raison: "on ne disparaît pas sans aide" } },
      { id: "fiancailles-culte", texte: "{Il|Elle} a fui parce que l'autre famille priait quelque chose sous sa cave. Ils {le|la} cherchent.",
        trace: { sorte: "objet", texte: "trois amulettes de dieux différents", cause: "ce qu'{il|elle} a vu dans la cave" },
        attend: { type: "pnj", role: "poursuivant", libelle: "Qui l'a suivi{|e} jusqu'ici", raison: "une secte ne laisse pas partir les témoins" } },
    ],
  },
  {
    id: "exil", age: [22, 80], peuples: ["nain", "elfe", "gnome"], themes: ["seul", "famille"], humeur: [1, 4, 4, 1], alignements: ["loyal neutre", "neutre", "loyal bon"], poids: 2.5,
    texte: "A quitté les siens après une querelle plus vieille que les murs d'ici.",
    trace: { sorte: "objet", texte: "une fibule de clan, portée à l'envers", cause: "la querelle avec les siens" },
    secrets: [
      { id: "exil-banni", texte: "Ce n'était pas une querelle : son clan l'a banni{|e} et a effacé son nom.",
        trace: { sorte: "marque", texte: "une mèche coupée ras sur la tempe", cause: "la marque des bannis de son clan" },
        attend: { type: "pnj", role: "clan", libelle: "Qui a voté son bannissement", raison: "le clan a des yeux partout" } },
      { id: "exil-guetteur", cible: "donjon", texte: "{Il|Elle} surveille {X} pour les siens. L'endroit leur appartenait, et ils comptent le reprendre.", lien: ["surveille l'endroit pour son clan", "son clan veut reprendre l'endroit"],
        trace: { sorte: "objet", texte: "un calepin plein de dates et d'heures", cause: "ses observations", cache: true },
        attend: { type: "pnj", role: "clan", libelle: "L'envoyé du clan", raison: "un guetteur fait des rapports" } },
      { id: "exil-traite", cible: "ici", texte: "{Il|Elle} détient un vieux traité : la terre {de X} appartient toujours à son peuple.", lien: ["détient un traité qui en change le propriétaire", "un vieux traité lui donne un autre propriétaire"],
        trace: { sorte: "objet", texte: "un tube de cuivre scellé aux deux bouts", cause: "le traité" },
        attend: { type: "pnj", role: "acheteur", libelle: "Qui paierait pour brûler le traité", raison: "un traité pareil gêne quelqu'un" } },
    ],
  },
  {
    id: "deux-peuples", peuples: ["orc"], themes: ["seul", "famille"], humeur: [1, 3, 4, 2], alignements: ["neutre", "chaotique bon", "chaotique neutre"], poids: 4,
    texte: "A grandi chez les humains, loin des siens, sans être tout à fait accepté{|e} par personne.",
    trace: { sorte: "marque", texte: "une défense limée au ras de la lèvre", cause: "un essai pour passer inaperçu{|e}, très jeune" },
    secrets: [
      { id: "deux-peuples-convois", texte: "{Il|Elle} a retrouvé la tribu de ses parents, et la prévient quand un convoi mal gardé prend la route.",
        trace: { sorte: "objet", texte: "un miroir de poche piqué de rouille", cause: "les signaux envoyés depuis la colline" },
        attend: { type: "pnj", role: "chef", libelle: "Qui reçoit les signaux", raison: "la tribu a quelqu'un aux aguets" } },
      { id: "deux-peuples-mere", age: [16, 60], texte: "Ses parents ne l'ont pas abandonné{|e}, comme on le raconte. Ils sont revenus {le|la} chercher, et le village leur a menti.",
        trace: { sorte: "objet", texte: "un peigne de corne gravé en deux langues", cause: "laissé par sa mère, le jour où elle est revenue" },
        attend: { type: "pnj", role: "temoin", libelle: "Qui a menti à ses parents", raison: "un mensonge a un auteur" } },
      { id: "deux-peuples-coup", texte: "{Il|Elle} a tué un homme d'un seul coup de poing, dans un autre bourg. On cherche encore le coupable.",
        trace: { sorte: "marque", texte: "des poings toujours fermés dans les poches", cause: "la peur de sa propre force" },
        attend: { type: "pnj", role: "poursuivant", libelle: "Qui enquête sur la mort", raison: "un meurtre reste ouvert" } },
    ],
  },
  {
    id: "dettes-jeu", age: [21, 75], themes: ["argent", "fraude"], humeur: [4, 3, 2, 0], alignements: ["chaotique neutre", "neutre"], saufFamilles: ["temple", "autorite"], mene: ["auberge", "eau", "commerce", "spectacle"],
    texte: "A vécu des dés et des cartes, jusqu'à une partie de trop.",
    trace: { sorte: "marque", texte: "un petit doigt mal remis", cause: "les gens de la dernière partie" },
    secrets: [
      { id: "dettes-jeu-mise", texte: "{Il|Elle} doit toujours la mise de cette partie, et rembourse en répétant ce qu'{il|elle} entend.",
        trace: { sorte: "marque", texte: "l'oreille tendue vers la table d'à côté", cause: "la dette payée en renseignements", cache: true },
        attend: { type: "pnj", role: "creancier", libelle: "Qui se fait payer en secrets", raison: "la dette a un propriétaire" } },
      { id: "dettes-jeu-pipes", texte: "Ses dés étaient pipés. {Il|Elle} joue encore avec, les jours de foire.",
        trace: { sorte: "objet", texte: "une paire de dés d'os, polis par la main", cause: "les dés pipés" },
        attend: { type: "pnj", role: "victime", libelle: "Qui a tout perdu contre {lui|elle}", raison: "des dés pipés font des ruinés" } },
      { id: "dettes-jeu-maison", cible: "ici", texte: "{Il|Elle} a gagné une maison {à X} dans cette partie. L'ancien propriétaire est revenu, et cherche une preuve de triche.", lien: ["y a gagné une maison en trichant", "une maison y a été perdue aux dés"],
        trace: { sorte: "objet", texte: "un acte de propriété corné, toujours sur {lui|elle}", cause: "la maison gagnée aux dés", cache: true },
        attend: { type: "pnj", role: "victime", libelle: "L'ancien propriétaire", raison: "la maison a eu un autre maître" } },
    ],
  },
  {
    id: "lignee", age: [22, 80], themes: ["metier", "famille"], humeur: [4, 4, 1, 0], alignements: ["loyal neutre", "loyal bon", "neutre bon", "neutre"], familles: ["auberge", "artisanat", "eau", "terre", "bois", "mine", "commerce", "soin"], poids: 1.6,
    texte: "A repris le métier de ses parents, au même endroit, sans jamais partir.",
    trace: { sorte: "objet", texte: "un outil gravé de trois séries d'initiales", cause: "trois générations dans le même métier" },
    secrets: [
      { id: "lignee-adopte", age: [16, 60], texte: "{Il|Elle} n'est pas leur enfant. {Il|Elle} l'a lu en rangeant leurs papiers, et n'en a rien dit.",
        trace: { sorte: "objet", texte: "un médaillon au portrait d'inconnus", cause: "trouvé avec les papiers" },
        attend: { type: "pnj", role: "temoin", libelle: "Qui l'a déposé{|e} chez eux", raison: "un enfant ne vient pas de nulle part" } },
      { id: "lignee-tribut", saufEmployeur: true, cible: "faction", texte: "Ses parents versaient de l'argent à {X} chaque automne. {Il|Elle} a cessé, et attend la suite.", lien: ["a cessé de lui verser l'argent d'automne", "attend l'argent que ses parents versaient"],
        trace: { sorte: "marque", texte: "un bleu récent à la pommette", cause: "le premier avertissement" },
        attend: { type: "pnj", role: "homme-de-main", libelle: "Qui viendra réclamer l'argent", raison: "une somme impayée se réclame" } },
      { id: "lignee-cave", cible: "ici", texte: "{Il|Elle} a trouvé une porte murée sous la maison familiale, {à X}. {Il|Elle} l'a remurée le soir même.", lien: ["y a trouvé une porte murée", "une porte murée s'y cache"],
        trace: { sorte: "objet", texte: "une truelle propre, rangée avec soin", cause: "le mur refait en une nuit" },
        attend: { type: "lieu", libelle: "Ce qu'il y a derrière la porte murée", raison: "une porte murée mène quelque part" } },
    ],
  },
  {
    id: "disciple", age: [24, 80], themes: ["nature", "foi"], humeur: [2, 4, 3, 1], alignements: ["neutre", "neutre bon", "chaotique bon"], exige: ["bois", "lande"], mene: ["soin", "terre", "bois"],
    texte: "A passé deux ans dans les bois avec des gens qui parlaient aux arbres.",
    trace: { sorte: "marque", texte: "une feuille tatouée à l'intérieur du poignet", cause: "ses deux années dans les bois" },
    secrets: [
      { id: "disciple-serment", cible: "faction", texte: "{Il|Elle} a juré d'arrêter {X}, par tous les moyens, et a commencé par de petits sabotages.", lien: ["sabote son travail", "subit ses sabotages sans savoir de qui"],
        trace: { sorte: "marque", texte: "de la sève sèche sous les ongles", cause: "le dernier sabotage" },
        attend: { type: "pnj", role: "associe", libelle: "Qui a prêté le même serment", raison: "un serment pareil se prête à plusieurs" } },
      { id: "disciple-graine", cible: "ici", texte: "{Il|Elle} a planté quelque chose sous {X}. Cela pousse vite, et ce n'est pas un arbre.", lien: ["y a planté quelque chose", "quelque chose pousse dessous"],
        trace: { sorte: "objet", texte: "une cosse noire de la taille d'un poing", cause: "la cosse de ce qu'{il|elle} a planté" },
        attend: { type: "pnj", role: "temoin", libelle: "Qui a vu la terre bouger", raison: "ce qui pousse se remarque" } },
      { id: "disciple-parjure", texte: "{Il|Elle} a montré aux bûcherons où étaient les plus vieux arbres. Ses anciens amis le savent.",
        trace: { sorte: "marque", texte: "une cicatrice d'écorce, dure et brune, sur l'épaule", cause: "la malédiction des siens", cache: true },
        attend: { type: "pnj", role: "poursuivant", libelle: "Qui parle encore aux arbres", raison: "un parjure se paie" } },
    ],
  },
];

export const SECRETS: Record<string, Secret> = Object.fromEntries(PASSES.flatMap((p) => p.secrets.map((s) => [s.id, s])));
export const PASSES_PAR_ID: Record<string, Passe> = Object.fromEntries(PASSES.map((p) => [p.id, p]));
/** Le passé dont vient un secret. */
export const PASSE_DU_SECRET: Record<string, string> = Object.fromEntries(PASSES.flatMap((p) => p.secrets.map((s) => [s.id, p.id])));
