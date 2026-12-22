// Ce que chaque case vide impose à celui qui la remplit. Une case annonce quelqu'un de précis (« Le père, qui réclame
// sa terre ») : son âge, son peuple, son métier et son passé doivent aller avec, et son histoire est écrite sur sa page.
import type { ChoixPnj, IdPeuple } from "../../core/pnj";
import type { CaseVide } from "../../core/types";
import type { Genre } from "../francais";
import { METIERS } from "./metiers";
import { SECRETS } from "./passes";

export interface Attente {
  /**
   * Pourquoi il est là, vu de sa page. {X} : la page qui l'attendait ; {C} : la page que vise le secret ;
   * {m|f} : lui ; <m|f> : la personne qui l'attendait.
   */
  histoire?: string;
  genre?: Genre;
  /** Âge humain, et écart avec celui qui l'attend. */
  age?: [number, number];
  ecart?: [number, number];
  /** « meme » : celui de la personne qui l'attend. */
  peuple?: "meme" | IdPeuple;
  /** Porte le même nom de famille. */
  famille?: boolean;
  metiers?: string[];
  /** Vit forcément là où est celui qui l'attend. */
  ici?: boolean;
  /** Ne travaille plus : caché, ou retenu quelque part. */
  statut?: "cache" | "retenu";
  /** Lieu, ou employeur : la page que vise le secret. */
  ou?: "cible";
  employeur?: "cible";
  /** Passés acceptés, ou exclus ; secrets exclus. */
  passes?: string[];
  saufPasses?: string[];
  saufSecrets?: string[];
  /** Motivations imposées par sa situation. */
  motivations?: string[];
  saufMotivations?: string[];
  /** Relation lue sur sa page, puis sur l'autre, quand celle du rôle serait fausse. */
  lien?: [string, string];
  /** Profil imposé ; false : celui de son métier, pas celui du rôle. */
  profil?: string | false;
  /** Il ne sait pas ce qu'on lui a fait : pas de colère. */
  ignore?: boolean;
}

/** Passés qui disent d'où il vient : incompatibles avec une famille que la case décrit déjà. */
const ORIGINES = ["temple", "rue", "ruine", "famine", "lignee", "exil", "deux-peuples"];
/** « Les siens » : il lui faut une famille. */
const SANS_FAMILLE = ["temple", "rue", "exil", "lignee"];
/** Un proche de la famille : sa vie d'adulte seulement. */
const PROCHE: Attente = { saufPasses: [...ORIGINES, "fievre"], saufMotivations: ["l-tombe", "n-famille", "f-payer", "l-vieux"], peuple: "meme", famille: true };

export const SUITES: Record<string, Attente> = {
  "incendie-allume": { histoire: "A perdu les siens dans l'incendie, et cherche encore qui l'a allumé.", saufPasses: [...SANS_FAMILLE, "incendie"], ignore: true, lien: ["a tout perdu dans le même incendie", "a tout perdu dans le même incendie"] },
  "incendie-rente": { histoire: "A survécu au même incendie que {X}, et n'a jamais rien reçu pour se taire.", saufMotivations: ["f-loyal", "f-entrer", "f-contrat", "f-protection"], saufPasses: ["incendie", "lignee"] },
  "incendie-frere": { ...PROCHE, histoire: "Passe pour mort depuis l'incendie. {X} est la seule personne à savoir où il est.", genre: "m", statut: "cache", ecart: [-6, 9], motivations: ["c-nom", "c-partir"], saufPasses: [...PROCHE.saufPasses!, "incendie"] },
  "contrebande-continue": { histoire: "Rachète les caisses que {X} fait passer, une nuit par lune." },
  "contrebande-vendus": {
    histoire: "Passait des caisses avec {X}, qui l'a vendu au guet. Vient de sortir de prison.", genre: "m", age: [26, 70],
    metiers: ["debardeur", "batelier", "colporteur", "mercenaire", "bucheron", "palefrenier", "scieur", "pecheur", "mineur"],
    passes: ["bagne", "naufrage", "routes", "dettes-jeu", "rue", "troupe"], saufSecrets: ["bagne-evade", "bagne-innocent", "routes-nom", "rue-part"],
  },
  "soldat-deserteur": { histoire: "Tient la liste des déserteurs du régiment où servait {X}.", metiers: ["mercenaire", "garde", "messager"], passes: ["soldat", "guet", "deuil", "seigneur"], saufSecrets: ["soldat-deserteur"] },
  "soldat-solde": { histoire: "Son frère était le sergent {de X}. La solde n'est jamais revenue à la famille.", ecart: [-12, 25], saufPasses: SANS_FAMILLE },
  "soldat-ordre": { histoire: "Était enfant dans le village que {X} a brûlé, et se souvient de son visage.", ecart: [-32, -10], saufPasses: ["lignee", "ruine", "famine", "fievre", "exil", "deux-peuples", "incendie"], saufMotivations: ["l-tombe"] },
  "renvoi-lettres": { histoire: "A écrit les fausses lettres de maîtrise {de X}, et se fait payer pour le taire.", metiers: ["ecrivain", "notaire", "brocanteur", "colporteur"], passes: ["copiste", "comptes", "temple", "seigneur", "dettes-jeu", "rue", "troupe", "ruine"] },
  "renvoi-accuse": { histoire: "Apprenait chez le même maître que {X}, et a été puni pour une faute qui n'était pas la sienne.", genre: "m", ecart: [-7, 7], passes: ["renvoi", "soldat", "routes", "eboulement", "naufrage", "dettes-jeu", "guet", "chasse", "famine"], saufSecrets: ["renvoi-accuse", "renvoi-modeles"] },
  "renvoi-modeles": { histoire: "A eu {X} pour <apprenti|apprentie> pendant sept ans, et cherche le carnet qui lui manque.", genre: "m", saufPasses: ["disciple"] },
  "temple-registre": { histoire: "A payé cher un pardon au temple. Son nom ouvre le registre que {X} a emporté." },
  "temple-noble": { histoire: "Paie le temple chaque année pour cacher que {X} est l'enfant de sa maison.", peuple: "meme", ecart: [14, 45], metiers: ["intendant", "notaire", "marchand", "seigneur"], passes: ["seigneur", "comptes", "deuil", "soldat", "copiste", "guet"], saufSecrets: ["soldat-deserteur"] },
  "temple-voeux": { histoire: "S'est {marié|mariée} devant {X}. L'acte ne vaut rien, et personne ne le lui a dit.", saufPasses: ["fiancailles", "deuil", "temple"], ignore: true, lien: ["s'est {marié|mariée} devant <lui|elle>", "s'est {marié|mariée} devant <lui|elle>"] },
  "ruine-des": { ...PROCHE, histoire: "Cherche qui a ruiné la famille, sans savoir que c'est {X}.", genre: "m", ecart: [-6, 9] },
  "ruine-nom": { histoire: "Cherche depuis des années quelqu'un qui a disparu avec ses dettes, et n'a pas encore reconnu {X}.", lien: ["cherche quelqu'un qui lui ressemble", "cherche quelqu'un qui lui ressemble"] },
  "ruine-vengeance": { histoire: "Aide {X} à préparer un coup contre ceux qui ont ruiné sa famille.", lien: ["l'aide à préparer un coup", "l'aide à préparer un coup"] },
  "naufrage-barre": { histoire: "Son mari s'est noyé la nuit où {X} tenait la barre.", genre: "f", age: [22, 75], saufPasses: ["naufrage", "fiancailles", "lignee"], saufSecrets: ["deuil-vide", "deuil-poison"] },
  "naufrage-voulu": { histoire: "A payé {X} pour couler le bateau, et ce qu'il transportait avec.", saufPasses: ["naufrage"] },
  "naufrage-noye": {
    histoire: "Compte parmi les trois morts du naufrage. A regagné la rive, et fait payer {X}.", genre: "m", metiers: ["colporteur", "batelier", "debardeur", "mercenaire", "pecheur"],
    passes: ["contrebande", "dettes-jeu", "rue", "routes", "famine", "soldat", "troupe"], saufMotivations: ["l-charge", "l-marche"],
  },
  "eboulement-voix": { histoire: "Attend toujours son frère, resté derrière l'éboulis que {X} a laissé murer.", saufPasses: [...SANS_FAMILLE, "eboulement"], ignore: true, lien: ["attend un mineur disparu avec <lui|elle>", "attend un mineur disparu avec <lui|elle>"] },
  "eboulement-filon": { histoire: "Connaît la roche, et a proposé {à X} de creuser la nuit.", metiers: ["mineur", "debardeur", "charbonnier", "scieur", "bucheron", "forgeron"] },
  "eboulement-etai": { histoire: "A donné l'ordre de scier l'étai. {X} l'a fait.", metiers: ["contremaitre", "marchand", "intendant", "notaire"], saufPasses: ["eboulement"] },
  "comptes-copie": { histoire: "Paierait cher les comptes que garde {X}.", lien: ["voudrait lui acheter des papiers", "voudrait lui acheter des papiers"] },
  "comptes-espion": { histoire: "Lit chaque semaine les rapports {de X}.", employeur: "cible", metiers: ["contremaitre", "percepteur", "marchand", "notaire"] },
  "comptes-vol": { histoire: "Vérifie les registres, et remonte vers {X} ligne après ligne.", employeur: "cible", metiers: ["percepteur", "notaire", "ecrivain", "contremaitre"], passes: ["copiste", "seigneur", "guet", "temple", "ruine", "deuil", "soldat"], profil: false },
  "rue-part": { histoire: "Ramasse, au nom de la bande, la part que verse {X}.", metiers: ["colporteur", "mercenaire", "brocanteur", "debardeur", "musicien"], passes: ["rue", "bagne", "contrebande", "dettes-jeu", "troupe"], saufSecrets: ["rue-denonce", "rue-part"], lien: ["lui prend la part de la bande", "lui prend la part de la bande"] },
  "rue-denonce": { histoire: "A échappé à la corde quand {X} a dénoncé la bande.", genre: "m", ecart: [-15, 15], metiers: ["mercenaire", "colporteur", "debardeur"], passes: ["rue", "bagne", "dettes-jeu", "troupe", "routes"], saufSecrets: ["rue-part", "rue-denonce"] },
  "rue-serrures": { histoire: "Rachète ce que {X} vole les soirs de marché.", metiers: ["brocanteur", "colporteur", "marchand", "tavernier"] },
  "deuil-vide": { histoire: "A creusé la tombe pour {X}, et senti que le cercueil ne pesait rien.", metiers: ["fossoyeur"], ici: true, age: [24, 80] },
  "deuil-poison": { histoire: "A vendu le poison sans demander pour qui. {X} n'a pas encore fait le lien.", metiers: ["herboriste", "colporteur", "epicier", "rebouteux"], lien: ["a vendu le poison", "a vendu le poison"] },
  "deuil-seconde": { histoire: "Vient de l'autre famille. L'argent {de X} arrive chaque mois, sans nom.", ecart: [-45, -13], age: [20, 32], saufPasses: SANS_FAMILLE, ignore: true, lien: ["reçoit son argent sans savoir d'où il vient", "vit de l'argent envoyé en secret"] },
  "routes-remede": { histoire: "A perdu un enfant à cause du remède que lui a vendu {X}.", genre: "m", age: [26, 72] },
  "routes-lettre": { histoire: "Écrivait en secret les lettres que portait {X}.", saufPasses: ["routes"], lien: ["lui confiait des lettres cachées", "lui confiait des lettres cachées"] },
  "routes-nom": { histoire: "Cherche son frère, parti sur les routes. {X} porte son nom, et sa bourse.", peuple: "meme", famille: true, ecart: [-12, 12], saufPasses: [...ORIGINES, "routes"], saufMotivations: ["n-famille"], ignore: true, lien: ["porte le même nom de famille", "porte le même nom de famille"] },
  "fievre-porteur": { histoire: "Était à la porte du village quand {X} est <rentré|rentrée> malade.", saufPasses: ["lignee", "fievre", "rue", "temple", "exil"], age: [22, 80] },
  "fievre-liste": { histoire: "A guéri {seul|seule} de la fièvre, alors que {X} {le|la} comptait parmi les morts.", saufPasses: ["fievre", "lignee"] },
  "fievre-malade": { histoire: "Porte la fièvre. {X} {le|la} cache, et {le|la} nourrit.", statut: "cache", saufPasses: ["fievre", "lignee"], motivations: ["c-guerir", "c-partir"] },
  "bagne-evade": { histoire: "Remonte la piste d'un forçat évadé. Elle mène {à X}." },
  "bagne-innocent": { histoire: "A vu le vrai coupable, et sait que {X} a payé à sa place.", age: [24, 80], saufPasses: ["bagne"] },
  "seigneur-testament": { histoire: "Devait hériter. Le testament échangé par {X} l'a laissé sans rien.", genre: "m", saufPasses: [...ORIGINES, "bagne", "seigneur"] },
  "seigneur-oreille": { histoire: "Servait dans la même maison que {X}, et a tout vu.", passes: ["seigneur", "copiste", "deuil", "dettes-jeu", "guet", "famine"], saufSecrets: ["seigneur-oreille", "seigneur-enfant"] },
  "seigneur-enfant": { histoire: "Se croit {orphelin|orpheline}. {X} l'a {élevé|élevée} sans lui dire qui est son père.", ecart: [-50, -17], age: [20, 24], saufPasses: ["fiancailles"] },
  "chasse-morsure": { histoire: "Dort assez près de chez {X} pour entendre les cris, les nuits de pleine lune.", ici: true },
  "chasse-homme": { histoire: "Cherche son père, qui n'est jamais rentré de la chasse. {X} sait où il est.", age: [16, 48], saufPasses: SANS_FAMILLE, ignore: true, lien: ["lui a demandé de l'aide pour retrouver un disparu", "cherche un disparu, et lui a demandé de l'aide"] },
  "chasse-louve": { histoire: "Perd des moutons chaque semaine, sans savoir que {X} nourrit la bête.", metiers: ["berger", "fermier"], ignore: true, lien: ["lui parle souvent de ses moutons perdus", "perd des moutons chaque semaine"] },
  "copiste-prison": {
    histoire: "Est retenu {à C}. {X} le sait, et n'a rien dit.", genre: "m", age: [50, 78], statut: "retenu", ou: "cible", metiers: ["ecrivain", "notaire", "mage"], motivations: ["c-sortir", "c-livre"],
    passes: ["temple", "ruine", "deuil", "seigneur", "incendie", "fiancailles"], saufSecrets: ["deuil-seconde", "temple-voeux", "fiancailles-reconnu"], profil: false,
  },
  "copiste-cartes": { histoire: "S'est {perdu|perdue} trois semaines à cause de l'erreur que {X} a glissée dans une carte.", metiers: ["guide", "messager", "colporteur", "marchand", "batelier"] },
  "famine-semences": { histoire: "Vient du village {de X}, qui a eu faim un an de plus, faute de semences.", saufPasses: ["temple", "rue", "exil", "lignee", "ruine"], saufSecrets: ["famine-semences"] },
  "famine-frere": { ...PROCHE, histoire: "S'est réveillé seul à la ferme, l'année de la famine, et cherche {X} depuis.", genre: "m", ecart: [-6, 9], saufPasses: PROCHE.saufPasses!.filter((p) => p !== "famine"), saufSecrets: ["famine-frere", "famine-semences", "famine-terre"] },
  "famine-terre": { ...PROCHE, histoire: "Réclame la terre que {X} a vendue en imitant sa signature.", genre: "m", metiers: ["fermier", "berger", "bucheron", "apiculteur", "pecheur"], passes: ["deuil", "incendie", "soldat", "eboulement", "chasse"], saufSecrets: ["deuil-seconde", "incendie-frere", "soldat-deserteur"] },
  "troupe-maisons": { histoire: "Vidait les maisons avec {X}, et propose de recommencer.", genre: "m", metiers: ["musicien", "conteur", "colporteur"], passes: ["troupe", "dettes-jeu", "rue", "routes"], saufSecrets: ["rue-denonce"] },
  "troupe-recette": { histoire: "La troupe l'envoie reprendre {à X} la recette de l'été.", passes: ["troupe", "dettes-jeu", "rue", "soldat"], saufSecrets: ["troupe-recette", "rue-denonce"] },
  "troupe-voyance": { histoire: "Consulte {X} en cachette avant chaque décision.", lien: ["vient <le|la> consulter en cachette", "vient <le|la> consulter en cachette"] },
  "guet-porte": { histoire: "Tenait la porte avec {X}, et a vu passer les chariots.", metiers: ["garde", "veilleur", "mercenaire", "percepteur", "palefrenier"], age: [26, 72], passes: ["guet", "soldat", "deuil", "dettes-jeu", "famine"], saufSecrets: ["guet-porte"] },
  "guet-innocent": { histoire: "Son père a été pendu pour un crime qu'il n'avait pas commis. {X} l'avait arrêté.", genre: "f", age: [16, 45], saufPasses: [...SANS_FAMILLE, "guet"] },
  "guet-cles": { histoire: "Sait que {X} garde un double des clés de la prison, et veut s'en servir." },
  "fiancailles-dot": { histoire: "Vient de la famille qui attendait la noce. {X} a gardé la dot.", saufPasses: [...SANS_FAMILLE, "fiancailles", "bagne", "famine"] },
  "fiancailles-reconnu": { ...PROCHE, histoire: "A aidé {X} à partir la veille de la noce, et n'en a rien dit à la famille.", ecart: [-6, 9], saufPasses: [...PROCHE.saufPasses!, "fiancailles"] },
  "fiancailles-culte": { histoire: "Prie la même chose que l'autre famille, et a suivi {X} jusqu'ici.", profil: "cultiste", passes: ["copiste", "deuil", "fievre", "ruine", "incendie", "routes"] },
  "exil-banni": { histoire: "A voté le bannissement {de X}, et veille à ce qu'<il|elle> ne revienne pas.", peuple: "meme", ecart: [-5, 30], saufPasses: ORIGINES },
  "exil-guetteur": { histoire: "Vient au nom du clan chercher ce que {X} a noté.", genre: "m", peuple: "meme", metiers: ["messager", "marchand", "mercenaire", "colporteur", "guide"], saufPasses: ORIGINES, lien: ["vient chercher ses rapports, au nom du clan", "vient chercher ses rapports, au nom du clan"] },
  "exil-traite": { histoire: "Paierait cher pour que le traité {de X} disparaisse.", metiers: ["marchand", "notaire", "intendant", "prevot"], lien: ["voudrait lui acheter un vieux papier", "voudrait lui acheter un vieux papier"] },
  "deux-peuples-convois": { histoire: "Reçoit, depuis la colline, les signaux {de X} sur les convois.", peuple: "meme", metiers: ["mercenaire", "guide", "berger", "bucheron", "charbonnier", "mineur"], passes: ["deux-peuples", "chasse", "soldat", "bagne", "rue"], saufSecrets: ["deux-peuples-convois", "soldat-deserteur"] },
  "deux-peuples-mere": { histoire: "A renvoyé les parents {de X}, en leur jurant que l'enfant était mort.", peuple: "humain", ecart: [14, 45], saufPasses: ["exil", "deux-peuples"] },
  "deux-peuples-coup": { histoire: "Enquête sur un homme tué d'un seul coup de poing. La piste mène {à X}." },
  "dettes-jeu-mise": { histoire: "Tient la dette {de X}, et se fait payer en renseignements." },
  "dettes-jeu-pipes": { histoire: "A tout perdu contre {X}, un jour de foire.", saufMotivations: ["l-commerce", "l-maison"], age: [20, 75], saufPasses: ["dettes-jeu", "lignee", "ruine"] },
  "dettes-jeu-maison": { histoire: "A perdu sa maison aux dés contre {X}, et cherche la preuve de la triche.", genre: "m", age: [24, 75], saufPasses: ["dettes-jeu", "lignee", "incendie", "ruine"] },
  "lignee-adopte": { histoire: "A déposé {X} devant leur porte, une nuit, il y a longtemps.", ecart: [14, 45] },
  "lignee-tribut": { histoire: "Viendra réclamer {à X} l'argent que ses parents versaient.", employeur: "cible", lien: ["vient lui réclamer l'argent d'automne", "vient lui réclamer l'argent d'automne"] },
  "disciple-serment": { histoire: "A prêté le même serment que {X}, et attend son tour d'agir.", lien: ["a prêté le même serment", "a prêté le même serment"], passes: ["disciple", "chasse", "incendie", "famine", "fievre", "temple"], saufSecrets: ["disciple-parjure", "incendie-rente", "famine-terre"], saufMotivations: ["f-entrer", "f-contrat", "f-protection", "f-loyal", "f-prime", "f-monter", "f-dette"] },
  "disciple-graine": { histoire: "A vu la terre bouger là où {X} a creusé.", ici: true },
  "disciple-parjure": { histoire: "A vécu dans les bois avec {X}, et n'a pas pardonné les arbres abattus.", metiers: ["ermite", "herboriste", "berger", "guide", "apiculteur"], passes: ["disciple", "chasse"], saufSecrets: ["disciple-parjure"], profil: false },
};

/** Histoire d'une case écrite à la main : seul le rôle est connu. */
const HISTOIRE_ROLE: Record<string, string> = {
  acheteur: "Rachète la marchandise {de X}, et la revend plus loin.",
  "homme-de-main": "Frappe quand {X} le demande, et ne pose pas de questions.",
  temoin: "Sait ce que cache {X}, et n'a pas encore décidé quoi en faire.",
};

/** Règle qui a posé une case (« secret:temple-noble », « metier:boulanger:apprenti »), lue dans son identifiant. */
export function regleDeCase(c: Pick<CaseVide, "id">, origine?: Pick<ChoixPnj, "metier">): string | undefined {
  const secret = /^c-[a-z0-9]+-secret-(.+)$/.exec(c.id)?.[1];
  if (secret && SECRETS[secret]) return `secret:${secret}`;
  const metier = /^c-[a-z0-9]+-metier-(.+)$/.exec(c.id)?.[1];
  return metier && origine ? `metier:${origine.metier}:${metier}` : undefined;
}

/** Tout ce qu'une case demande, d'après sa règle et son rôle. */
export function attenteDe(regle: string | undefined, role: string | undefined): Attente {
  const [sorte, a, b] = (regle ?? "").split(":");
  const base = sorte === "secret" ? SUITES[a!] : sorte === "metier" ? METIERS[a!]?.cases?.find((c) => c.role === b) : undefined;
  if (base) return base;
  return role && HISTOIRE_ROLE[role] ? { histoire: HISTOIRE_ROLE[role] } : {};
}
