// Du donjon généré à sa page : nom, résumé, liens vers le monde et cases vides.
import { creerAlea } from "../../core/alea";
import type { Donjon, Salle, TypeDonjon } from "../../core/donjon";
import { SOI, type Redaction } from "../../core/monde";
import type { DonneesEntite, Entite, Fragment } from "../../core/types";
import type { ContenuMonde } from "../../core/vue";
import { capitale, cleDe } from "../commun";
import { a, avec, citer } from "../francais";
import { genererNomLieu, nomsPris } from "../noms/noms";
import { Carte, HABITES } from "../pnj/lieux";
import { compter } from "../rencontre/bestiaire";
import { LIBELLE_DIFFICULTE, nombreDe } from "../rencontre/budget";
import { PEUPLEMENT } from "../rencontre/peuplements";
import type { Regle } from "../regles";
import { OBJET } from "../tresor/objets";
import { genererDonjon, LIBELLE_TAILLE, LIBELLE_TYPE, type ContraintesDonjon } from "./generer";
import { MODELES } from "./salles";

export interface DonjonEcrit extends Redaction {
  donjon: Donjon;
  regles: Regle[];
}
export interface DemandePage {
  contenu: ContenuMonde;
  graine: string;
  /** Page d'où l'on crée. */
  page?: string;
  contraintes?: ContraintesDonjon;
  /** Page déjà écrite : on garde son nom, ou seulement ses liens. */
  avant?: { donjon?: Donjon; nom: string; donnees: DonneesEntite };
  tirages?: Record<string, number>;
}

/** Ce qu'un commanditaire veut : une raison d'y envoyer le groupe, par type de lieu. */
const MOTIFS: Record<TypeDonjon, string[]> = {
  tombeau: ["veut savoir quel nom est gravé sur le cercueil, et paie pour une copie exacte", "veut qu'on y remette une bague, sans rien prendre"],
  grotte: ["cherche une source qui ne tarit pas, et a vu l'eau en sortir", "a perdu un troupeau de ce côté, et un frère parti le chercher"],
  mine: ["veut rouvrir la mine, et doit d'abord la savoir vide", "cherche le registre des morts, pour une affaire d'héritage"],
  fort: ["veut les murs, mais pas ce qu'il y a dedans", "cherche un acte de propriété, laissé dans le logis du capitaine"],
  temple: ["veut une relique avant que quelqu'un d'autre ne la vende", "rêve du lieu chaque nuit depuis un mois, et veut que cela cesse"],
  repaire: ["veut récupérer un coffret, et ne dit pas ce qu'il contient", "paie pour savoir qui y entre, et à quelle heure"],
};
/** Vu de dehors, lisible aux joueurs. */
const DEHORS: Record<TypeDonjon, string> = {
  tombeau: "Un tertre couvert d'herbe, trop régulier pour être une colline. Une porte de pierre donne au sud.",
  grotte: "Une bouche sombre au pied d'une falaise, assez haute pour un cavalier.",
  mine: "Une entrée charpentée dans le flanc de la colline, des rails rouillés et des tas de déblais.",
  fort: "Des murs encore debout sur trois côtés, une porte à moitié tombée, pas de bannière.",
  temple: "Un perron, des colonnes, et un toit dont il ne reste que les bords.",
  repaire: "Une maison ordinaire, volets clos. Rien ne dit ce qu'il y a dessous.",
};

/** « 1. Vestibule : trois kobolds », pour les étiquettes du plan. */
export const occupantsDe = (s: Salle): string | undefined => (s.combat ? s.combat.groupes.map((g) => compter(g.id, g.n)).join(", ") : undefined);

/** « Tumulus des Six » est un tombeau : le plan suit le nom que le MJ a écrit. */
const MOTS_TYPE: [TypeDonjon, RegExp][] = [
  ["tombeau", /tomb|tumulus|tertre|crypte|caveau|s[ée]pul|mausol|n[ée]cropole/i], ["mine", /\bmine|charbonni|puits|filon|carri[èe]re/i], ["grotte", /grotte|caverne|gouffre|antre|tani[èe]re|aven/i],
  ["fort", /\bfort|ch[âa]teau|citadelle|donjon|bastion|\btour\b/i], ["temple", /temple|sanctuaire|abbaye|monast|chapelle|[ée]glise/i], ["repaire", /repaire|cave|cachette|planque|cache\b/i],
];
const typeSelonNom = (nom: string): TypeDonjon | undefined => MOTS_TYPE.find(([, r]) => r.test(nom))?.[0];

export function ecrireDonjon(d: DemandePage): DonjonEcrit {
  const { contenu, graine, avant } = d;
  const carte = new Carte(contenu);
  const { monde } = contenu;
  const page = d.page ? carte.pages.get(d.page) : undefined;
  const genre = page && (page.type === "lieu" || page.type === "donjon") ? carte.genre(page) : undefined;
  const ancien = avant?.donjon;
  // Un nouveau tirage repart des mêmes réglages.
  const contraintes: ContraintesDonjon = ancien
    ? { type: ancien.type, taille: ancien.taille, niveau: ancien.niveau, personnages: ancien.personnages, ...ancien.contraintes }
    : { ...(avant ? { type: typeSelonNom(avant.nom) } : {}), ...d.contraintes };
  const donjon = genererDonjon({
    graine, niveau: monde.niveauGroupe, contraintes, tirages: d.tirages ?? ancien?.tirages, explorees: ancien?.explorees,
    // Autour d'un bois, plutôt une grotte ; dans une ville, plutôt un repaire.
    attrait: genre && (["ville", "bourg"].includes(genre) ? { repaire: 3 } : ["foret", "lande"].includes(genre) ? { grotte: 2, tombeau: 2, repaire: 0.3 } : genre === "temple" ? { temple: 3 } : undefined),
  });
  // « Autre plan » : s1, s2… désignent d'autres salles. Rien de ce que le groupe a vu ne s'y reporte, mais il connaît le lieu.
  if (ancien && (ancien.tirages.plan ?? 0) !== (donjon.tirages.plan ?? 0)) donjon.explorees = [];
  const connu = ancien ? (ancien.connu ?? (ancien.explorees.length ? "vu" : undefined)) : avant ? "ecrit" : undefined;
  if (connu) donjon.connu = connu;
  // Les secrets déjà trouvés le restent si le plan n'a pas changé.
  if (ancien && (ancien.tirages.plan ?? 0) === (donjon.tirages.plan ?? 0)) {
    for (const p of donjon.passages) if (p.secret && ancien.passages.find((x) => x.id === p.id)?.secret?.trouve) p.secret.trouve = true;
    for (const x of donjon.acces) if (x.secret && ancien.acces.find((y) => y.id === x.id)?.secret?.trouve) x.secret.trouve = true;
  }

  const t = (nom: string) => creerAlea(graine).derive(`${nom}#${donjon.tirages[nom] ?? 0}`);
  const principal = PEUPLEMENT[donjon.occupants.find((o) => o.role === "principal")!.peuplement]!;

  // ----- le monde autour : bourg voisin, employeur des occupants, commanditaire
  if (ancien) donjon.attaches = { ...ancien.attaches };
  else {
    const dansLieu = page?.type === "lieu" ? page : page && carte.lieuDe(page);
    const groupe = monde.lieuDuGroupe ? carte.pages.get(monde.lieuDuGroupe) : undefined;
    const lieu = dansLieu ?? groupe ?? carte.lieux.find((l) => l.type === "lieu" && HABITES.includes(carte.genre(l)));
    if (lieu?.type === "lieu") donjon.attaches.lieu = lieu.id;
    const liens = t("attaches");
    const factions = carte.factions.filter((f) => !f.donnees.vide);
    if (principal.faction && factions.length && liens.suivant() < 0.55) donjon.attaches.faction = (page?.type === "faction" ? page : liens.choisir(factions)).id;
    const gens = carte.pnjs.filter((p) => !p.mjSeul && p.donnees.pnj?.attitude !== "hostile");
    if (page?.type === "pnj") donjon.attaches.commanditaire = page.id;
    else if (gens.length && liens.suivant() < 0.6) donjon.attaches.commanditaire = liens.choisir(gens).id;
    if (donjon.attaches.commanditaire) donjon.attaches.motif = liens.choisir(MOTIFS[donjon.type]);
  }
  // L'employeur a pu être choisi pour d'autres occupants : il ne reste que si ceux-ci en acceptent un.
  if (!principal.faction) delete donjon.attaches.faction;
  const vise = (id?: string): Entite | undefined => (id ? carte.pages.get(id) : undefined);
  const { lieu: idLieu, faction: idFaction, commanditaire: idCom, motif } = donjon.attaches;
  const [lieu, faction, com] = [vise(idLieu), vise(idFaction), vise(idCom)];

  // ----- nom
  const noms = t("nom");
  let nom = avant?.nom ?? "";
  if (!nom || (ancien && (d.tirages?.nom ?? 0) !== (ancien.tirages.nom ?? 0))) {
    const mots = MODELES[donjon.type].noms.filter((m) => !m.endsWith(" du"));
    const propre = genererNomLieu(monde.graine, "marche", noms, nomsPris(contenu.entites));
    nom = `${noms.choisir(mots).replace(/ de$/, "")} ${avec("de", { texte: propre })}`;
  }

  // ----- page
  const cite = (e: Entite, prep: "" | "de" | "à" = "") => avec(prep, citer(e), (n) => `[[${e.id}|${n}]]`);
  const mj = (texte: string): Fragment => ({ texte, mjSeul: true });
  const combats = donjon.salles.filter((s) => s.combat);
  const resume: Fragment[] = [
    `${capitale(LIBELLE_TYPE[donjon.type])}${lieu ? `, près ${cite(lieu, "de")}` : ""}.`,
    mj(` ${donjon.salles.length} salles, pour ${donjon.personnages} personnages de niveau ${donjon.niveau}. Tenu par ${principal.nom}.`),
  ];
  // Une page déjà écrite à la main garde son résumé et son texte.
  const garde = avant && !avant.donnees.vide && !ancien;
  const donnees: DonneesEntite = garde
    ? { ...avant.donnees, donjon }
    : { resume: ancien && avant?.donnees.resume ? majResume(avant.donnees.resume, resume) : resume, texte: ancien && avant?.donnees.texte ? avant.donnees.texte : [DEHORS[donjon.type]], donjon };

  // ----- liens
  const l = (regle: string) => cleDe(monde.id, graine, "l", regle);
  const c = (regle: string) => cleDe(monde.id, graine, "c", regle);
  const liens: Redaction["liens"] = [];
  if (lieu && !garde) liens.push({ id: l("lieu"), de: SOI, vers: lieu.id, nature: "pres-de", libelle: "à l'écart du chemin", libelleInverse: `${LIBELLE_TYPE[donjon.type]} à l'écart du chemin`, source: "attaches" });
  if (faction) liens.push({ id: l("faction"), de: SOI, vers: faction.id, nature: "tenu-pour", libelle: `${principal.court} : à sa solde`, libelleInverse: `y paie ${principal.nom}`, mjSeul: true, source: "attaches" });
  if (com) liens.push({ id: l("commanditaire"), de: SOI, vers: com.id, nature: "commande", libelle: motif!, libelleInverse: motif!, mjSeul: true, source: "attaches" });

  // ----- cases vides
  const cases: Redaction["cases"] = [];
  const ou = lieu ? `, ${a(lieu)}` : "";
  if (!garde) {
    if (!com) cases.push({ id: c("commanditaire"), surEntite: SOI, type: "pnj", libelle: `Qui paie pour qu'on y descende${ou}`, raison: "on n'envoie pas un groupe là-bas sans raison", natureLien: "commande", source: "attaches" });
    cases.push({ id: c("revenu"), surEntite: SOI, type: "pnj", libelle: `Qui en est revenu${ou}`, raison: "quelqu'un connaît au moins la première salle", natureLien: "a-vu", source: "attaches" });
    cases.push({ id: c("chemin"), surEntite: SOI, type: "rencontre", libelle: "Sur le chemin du retour", raison: `${principal.court} : ils chassent aussi dehors`, natureLien: "autour-de", mjSeul: true, source: "occupants" });
  }

  const regles: Regle[] = [
    { titre: "Bâti", texte: `${donjon.eres[0]!.texte}.` },
    { titre: "Occupé", texte: `${donjon.eres.at(-1)!.texte}.` },
    { titre: "Écologie", texte: `${donjon.occupants.find((o) => o.role === "principal")!.ecologie}.` },
    { titre: "Danger", texte: `Cinq niveaux, de l'entrée au fond. ${combats.length} salles occupées sur ${donjon.salles.length}, jusqu'à ${LIBELLE_DIFFICULTE.elevee} au fond (${Math.max(...combats.map((s) => s.combat!.px)).toLocaleString("fr-FR")} PX).` },
    { titre: "Au fond", texte: `${capitale(occupantsDe(donjon.salles.find((s) => s.fonction === MODELES[donjon.type].coeur.id)!) ?? "personne")}. Objets magiques du lieu : ${donjon.salles.flatMap((s) => s.butin?.magie ?? []).map((id) => OBJET[id]!.nom).join(", ").toLowerCase()}.` },
    { titre: "Taille", texte: `${capitale(LIBELLE_TAILLE[donjon.taille])} : ${donjon.salles.length} salles, ${combats.reduce((s, x) => s + nombreDe(x.combat!.groupes), 0)} créatures.` },
  ].map((r) => ({ ...r, mjSeul: true }));
  return { nom, donnees, liens, cases, donjon, regles };
}

/** Le résumé est réécrit, sauf si le MJ l'a changé à la main (il ne commence plus par le type du lieu). */
const majResume = (vieux: NonNullable<DonneesEntite["resume"]>, neuf: Fragment[]): NonNullable<DonneesEntite["resume"]> =>
  Array.isArray(vieux) && vieux[0] === neuf[0] ? neuf : vieux;
