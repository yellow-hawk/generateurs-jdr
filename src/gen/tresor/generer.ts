// Trésor : combien (niveau, FP des gardiens), à qui il était, pourquoi il est ici, et qui le cherche encore.
import { creerAlea, type Alea } from "../../core/alea";
import type { ChoixTresor } from "../../core/genere";
import { SOI, type Redaction } from "../../core/monde";
import type { CaseVide, DonneesEntite, Entite } from "../../core/types";
import type { ContenuMonde } from "../../core/vue";
import { capitale, cleDe, peser } from "../commun";
import { avec, citer } from "../francais";
import { ContrainteImpossible } from "../pnj/erreurs";
import { Carte } from "../pnj/lieux";
import type { Regle } from "../regles";
import { CREATURE } from "../rencontre/bestiaire";
import { niveauValide } from "../rencontre/budget";
import { PEUPLEMENT } from "../rencontre/peuplements";
import { tirerButin, valeurTotale } from "./butin";
import { LIBELLE_RARETE, OBJET, RARETES, raretesPermises, type Rarete, type Style } from "./objets";

export type ContraintesTresor = ChoixTresor["contraintes"];
export const AMPLEURS = ["bourse", "coffre", "magot"] as const;
type Ampleur = (typeof AMPLEURS)[number];
export const LIBELLE_AMPLEUR: Record<Ampleur, string> = { bourse: "une bourse", coffre: "un coffre", magot: "un magot" };
/** Part de ce qu'un lieu entier rapporte, et nombre d'objets magiques. */
const PART: Record<Ampleur, [number, number, number]> = { bourse: [0.08, 0, 0], coffre: [0.25, 0, 1], magot: [0.6, 1, 2] };

interface Histoire {
  id: string;
  styles: Style[];
  /** Page visée : faction, pnj, lieu, donjon. Absent : aucune. */
  cible?: "faction" | "pnj" | "lieu" | "donjon";
  nom: string;
  aQui: string;
  pourquoi: string;
  cherche: string;
  /** Lien posé sur la page visée. */
  lien?: [string, string];
  /** Trouvé sur des créatures. */
  surEux?: boolean;
}
const H: Histoire[] = [
  { id: "solde", styles: ["soldat", "marchand"], cible: "faction", nom: "Solde disparue", aQui: "La paie d'un mois, au sceau {de X}", pourquoi: "Le convoyeur l'a enterrée quand il s'est vu suivi, et n'est pas revenu", cherche: "{X} {offre|offrent} un dixième à qui la rapporte, et {surveille|surveillent} qui dépense trop", lien: ["la paie qu'on lui a volée", "la cherche, et offre un dixième"] },
  { id: "caisse", styles: ["marchand", "brigand"], cible: "faction", nom: "Caisse noire", aQui: "L'argent que {X} ne {déclare|déclarent} à personne", pourquoi: "On le dépose ici tous les trois mois, à quelqu'un qui ne sait pas ce qu'il garde", cherche: "Personne ne portera plainte : se plaindre, ce serait avouer", lien: ["sa caisse noire", "y cache ce qui n'est déclaré nulle part"] },
  { id: "heritage", styles: ["noble", "marchand"], cible: "pnj", nom: "Héritage caché", aQui: "La part d'héritage {de X}, que sa famille dit perdue", pourquoi: "Un parent l'a mise ici avant de mourir, et l'a écrit dans une lettre qui n'est jamais arrivée", cherche: "{X} n'en sait rien. Le lui rendre change une amitié", lien: ["lui revient de droit", "son héritage, sans le savoir"] },
  { id: "gage", styles: ["brigand", "marchand", "noble"], cible: "pnj", nom: "Gages impayés", aQui: "Des objets mis en gage, dont une bague {de X}", pourquoi: "Le prêteur a quitté le pays en une nuit, sans tout emporter", cherche: "{X} reconnaît la bague au premier coup d'œil, et veut savoir où est le reste", lien: ["y a laissé une bague en gage", "une bague à elle ou à lui s'y trouve"] },
  { id: "offrandes", styles: ["temple"], cible: "lieu", nom: "Offrandes détournées", aQui: "Les dons faits pour les pauvres {de X}", pourquoi: "Celui qui tenait le tronc en prenait un sur trois, et n'a rien osé dépenser", cherche: "Les anciens {de X} se souviennent de la quête, et du nom de celui qui la faisait", lien: ["l'argent de ses pauvres", "d'où viennent les offrandes"] },
  { id: "taxe", styles: ["noble", "soldat"], cible: "lieu", nom: "Impôt perdu", aQui: "L'impôt {de X}, une année de mauvaise récolte", pourquoi: "Les collecteurs ont été attaqués, et le seul survivant a tout jeté dans un trou", cherche: "{X} {a|ont} payé deux fois cette année-là, et personne ne l'a oublié", lien: ["son impôt, payé deux fois", "l'impôt disparu en vient"] },
  { id: "butin-lieu", styles: ["mine", "nain", "temple", "soldat"], cible: "donjon", nom: "Part d'un ancien pillage", aQui: "Des pièces prises {à X}, il y a des années", pourquoi: "Le pilleur en est ressorti seul, et n'a jamais osé vendre", cherche: "Ce qui vit là-bas sait ce qui manque, et reconnaît l'odeur", lien: ["en a été sorti il y a des années", "il en manque une part, retrouvée ailleurs"] },
  { id: "nains", styles: ["nain", "mine"], nom: "Dot naine", aQui: "La dot d'une fille de clan, jamais remise", pourquoi: "Le mariage a été rompu en route, et personne n'a voulu ramener la honte à la maison", cherche: "Un clan garde la liste exacte, objet par objet, depuis quatre-vingts ans" },
  { id: "mage", styles: ["mage"], nom: "Malle d'un mage", aQui: "Les affaires d'un mage parti « pour deux jours »", pourquoi: "Il payait un an de loyer d'avance, puis plus rien", cherche: "Son ancien élève passe chaque automne, et demande si on a trouvé quelque chose" },
  { id: "chasseurs", styles: ["sauvage"], nom: "Cache de trappeur", aQui: "La saison d'un trappeur, trois hivers de peaux et ce qu'il en a tiré", pourquoi: "Il ne faisait pas confiance aux auberges", cherche: "Personne. Une tombe sans nom, à cent pas, explique pourquoi" },
  { id: "deserteur", styles: ["soldat"], nom: "Paquetage de déserteur", aQui: "Ce qu'un officier a emporté la nuit de sa fuite", pourquoi: "Trop lourd pour courir : il l'a laissé là, et a compté ses pas", cherche: "Son régiment, qui a rayé son nom et pas la dette" },
  { id: "voyageurs", styles: ["marchand", "brigand"], surEux: true, nom: "Affaires de voyageurs", aQui: "Ce que portaient leurs dernières victimes : des marchands, d'après les papiers", pourquoi: "Ils n'ont pas encore trouvé à qui le vendre", cherche: "Une veuve a mis une affiche au relais, avec la liste" },
  { id: "part", styles: ["brigand", "soldat"], surEux: true, nom: "Parts du dernier coup", aQui: "Le dernier coup, déjà partagé en parts inégales", pourquoi: "Ils portent tout sur eux : aucun ne laisse sa part aux autres", cherche: "Le chef qu'ils ont oublié de prévenir" },
  { id: "proie", styles: ["sauvage", "marchand"], surEux: true, nom: "Sac abandonné", aQui: "Le sac d'un voyageur, mordu à un coin", pourquoi: "La bête a pris l'homme et laissé le reste", cherche: "Une lettre dans la doublure donne un nom et une rue" },
];

export interface DemandeTresor {
  contenu: ContenuMonde;
  graine: string;
  page?: string;
  cas?: CaseVide;
  contraintes?: ContraintesTresor;
  avant?: ChoixTresor;
  tirages?: Record<string, number>;
}
export interface TresorEcrit extends Redaction {
  choix: ChoixTresor;
  regles: Regle[];
}

const STYLES_LIEU: Record<string, Style> = { tombeau: "noble", grotte: "sauvage", mine: "mine", fort: "soldat", temple: "temple", repaire: "brigand" };

export function tirerTresor(d: DemandeTresor): ChoixTresor {
  const carte = new Carte(d.contenu);
  const c: ContraintesTresor = d.avant?.contraintes ?? d.contraintes ?? {};
  const tirages = d.tirages ?? d.avant?.tirages ?? {};
  const pour = (nom: string): Alea => creerAlea(d.graine).derive(`${nom}#${tirages[nom] ?? 0}`);
  const idPage = d.avant?.origine ?? d.cas?.surEntite ?? d.page;
  const page = idPage ? carte.pages.get(idPage) : undefined;
  const rencontre = page?.donnees.rencontre;
  const donjon = page?.donnees.donjon;
  // Le trésor d'une rencontre ou d'un donjon est à leur niveau, pas à celui du carnet.
  const autour = rencontre ?? donjon;
  const niveau = niveauValide(c.niveau ?? d.avant?.niveau ?? autour?.niveau ?? d.contenu.monde.niveauGroupe);
  const personnages = Math.min(6, Math.max(3, c.personnages ?? d.avant?.personnages ?? autour?.personnages ?? 4));
  const permises = raretesPermises(niveau);
  if (c.rarete !== undefined && !permises.includes(c.rarete as Rarete)) {
    const r = RARETES.includes(c.rarete as Rarete) ? (c.rarete as Rarete) : undefined;
    throw new ContrainteImpossible<ContraintesTresor>(
      "rarete-hors-niveau", "rarete",
      r ? `Un objet ${LIBELLE_RARETE[r]} ne se trouve pas avant le niveau 5 (règle du projet), et le groupe est au niveau ${niveau}.` : `Rareté inconnue : « ${c.rarete} ».`,
      [{ libelle: "un objet peu commun", contraintes: { ...c, rarete: "peu-commun" } }, { libelle: "le même, au niveau 5", contraintes: { ...c, niveau: 5 } }],
    );
  }
  // Sur des créatures, la quantité suit leur FP autant que le niveau du groupe.
  const fp = rencontre ? Math.max(...rencontre.groupes.map((g) => CREATURE[g.id]!.fp)) : undefined;
  const rang = fp === undefined ? niveau : Math.max(1, Math.round((niveau + Math.min(niveau, fp)) / 2));
  const ampleur = (c.ampleur ?? (rencontre ? "bourse" : peser(pour("ampleur"), AMPLEURS, (x) => ({ bourse: 1, coffre: 3, magot: 1.2 })[x]))) as Ampleur;

  const conduite = rencontre && PEUPLEMENT[rencontre.peuplement]!.conduite;
  const cibles: Record<NonNullable<Histoire["cible"]>, Entite[]> = {
    faction: carte.factions.filter((e) => !e.donnees.vide), pnj: carte.pnjs.filter((e) => !e.mjSeul && e.id !== page?.id),
    lieu: carte.lieux.filter((e) => e.type === "lieu" && !e.mjSeul && !e.donnees.vide && ["bourg", "ville", "hameau"].includes(carte.genre(e))), donjon: carte.lieux.filter((e) => e.type === "donjon" && e.id !== page?.id),
  };
  // Une provenance déjà servie dans ce carnet sert moins.
  const servies = new Set(d.contenu.entites.filter((e) => !d.avant || e.donnees.tresor !== d.avant).map((e) => e.donnees.tresor?.histoire));
  const p = pour("provenance");
  const styleVoulu = donjon && STYLES_LIEU[donjon.type];
  const ouvertes = H.filter((h) => (!h.cible || cibles[h.cible].length) && !!h.surEux === !!rencontre && (!rencontre || (h.id === "proie") === !["bande", "tribu", "culte", "guet", "geant"].includes(conduite!)));
  const h = peser(p, ouvertes, (x) => (x.cible ? 1.4 : 1) * (servies.has(x.id) ? 0.15 : 1) * (styleVoulu && x.styles.includes(styleVoulu) ? 3 : 1) * (x.cible && page?.type === x.cible ? 2 : 1));
  const cible = h.cible ? (cibles[h.cible].find((e) => e.id === page?.id) ?? p.choisir(cibles[h.cible])) : undefined;
  const style = styleVoulu && h.styles.includes(styleVoulu) ? styleVoulu : p.choisir(h.styles);

  const [part, min, max] = PART[ampleur];
  const contenu = pour("contenu");
  const nb = Math.max(c.rarete ? 1 : 0, contenu.entier(min, max));
  const pris = new Set(d.contenu.entites.filter((e) => e.donnees.tresor && e.donnees.tresor !== d.avant).flatMap((e) => e.donnees.tresor!.magie));
  const demande = { valeur: valeurTotale(rang, personnages) * part, style, niveau, pris: new Set(pris) };
  const b = tirerButin(contenu, { ...demande, magie: 0 });
  const magie = tirerButin(pour("magie"), { ...demande, magie: nb, ...(c.rarete ? { rareteMax: c.rarete as Rarete } : {}) }).magie;
  // Une rareté demandée est tenue pour le premier objet.
  if (c.rarete && OBJET[magie[0] ?? ""]?.rarete !== c.rarete) {
    const l = Object.values(OBJET).filter((x) => x.rarete === c.rarete && !pris.has(x.id) && !magie.includes(x.id));
    const duMilieu = l.filter((x) => x.styles.includes(style));
    magie[0] = pour("magie").derive("voulu").choisir(duMilieu.length ? duMilieu : l).id;
  }
  const lieu = page?.type === "lieu" || page?.type === "donjon" ? page.id : undefined;
  return { version: 1, niveau, personnages, ampleur, style, histoire: h.id, ...(cible ? { cible: cible.id } : {}), ...(lieu ? { lieu } : {}), ...(page ? { origine: page.id } : {}), po: b.po, lignes: b.lignes, magie, contraintes: c, tirages };
}

export function ecrireTresor(d: DemandeTresor): TresorEcrit {
  const x = tirerTresor(d);
  const carte = new Carte(d.contenu);
  const h = H.find((y) => y.id === x.histoire)!;
  const vise = (id?: string) => (id ? carte.pages.get(id) : undefined);
  const [cible, origine] = [vise(x.cible), vise(x.origine)];
  // « {a|ont} » s'accorde avec la page citée : « Les Écorces ont payé ».
  const accorder = (t: string) => t.replace(/\{([^{}|]+)\|([^{}|]+)\}/g, (_, un: string, des: string) => (cible && citer(cible).article === "les" ? des : un));
  const cite = (t: string) => capitaleLien(accorder(t).replace(/\{(?:(de|à) )?X\}/g, (_, prep: "de" | "à" | undefined) => avec(prep ?? "", citer(cible!), (n) => `[[${cible!.id}|${n}]]`)));
  const total = x.po + x.magie.reduce((s, id) => s + OBJET[id]!.prix, 0);
  const { id: mondeId } = d.contenu.monde;
  const cle = (sorte: "c" | "l", r: string) => cleDe(mondeId, d.graine, sorte, r);
  const mj = { mjSeul: true } as const;
  const donnees: DonneesEntite = {
    resume: `${origine?.type === "rencontre" ? "Ce qu'ils portent" : capitale(LIBELLE_AMPLEUR[x.ampleur as Ampleur])}${origine && origine.type !== "rencontre" ? `, ${avec("à", citer(origine), (n) => `[[${origine.id}|${n}]]`)}` : ""}. ${x.po.toLocaleString("fr-FR")} po en pièces et objets${x.magie.length ? `, ${total.toLocaleString("fr-FR")} po avec la magie` : ""}, pour un groupe de niveau ${x.niveau}.`,
    faits: [
      { libelle: "À qui", valeur: `${cite(h.aQui)}.`, ...mj },
      { libelle: "Pourquoi ici", valeur: `${h.pourquoi}.`, ...mj },
      { libelle: "Qui le cherche", valeur: `${cite(h.cherche)}.`, ...mj },
    ],
    tresor: x,
  };
  const liens: Redaction["liens"] = [];
  if (cible) liens.push({ id: cle("l", "provenance"), de: SOI, vers: cible.id, nature: "vient-de", libelle: h.lien![0], libelleInverse: h.lien![1], source: "provenance", ...mj });
  if (origine && origine.id !== cible?.id) liens.push({ id: cle("l", "lieu"), de: SOI, vers: origine.id, nature: "se-trouve-a", libelle: origine.type === "rencontre" ? "ils le portent sur eux" : "s'y trouve", libelleInverse: origine.type === "rencontre" ? "ce qu'ils portent" : "à trouver ici", source: "lieu", ...mj });
  const cases: Redaction["cases"] = cible ? [] : [{ id: cle("c", "chercheur"), surEntite: SOI, type: "pnj", libelle: "Qui le cherche encore", raison: h.cherche, natureLien: "cherche", source: "provenance", ...mj }];
  const regles: Regle[] = [
    { titre: "Quantité", texte: `${x.po} po : la part d'${x.ampleur === "bourse" ? "une bourse" : x.ampleur === "coffre" ? "un coffre" : "un magot"} au niveau ${x.niveau} (table du projet).` },
    { titre: "Provenance", texte: `${cite(h.aQui).replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1")}.` }, { titre: "Ici", texte: `${h.pourquoi}.` },
    { titre: "Magie", texte: x.magie.length ? `${x.magie.map((id) => `${OBJET[id]!.nom} (${LIBELLE_RARETE[OBJET[id]!.rarete]})`).join(", ")}. ${x.niveau < 5 ? "Rien de rare avant le niveau 5." : "Le rare est permis dès le niveau 5."}` : "Aucun objet." },
  ].map((r) => ({ ...r, mjSeul: true }));
  return { nom: h.nom, donnees, liens, cases, choix: x, regles, mjSeul: true };
}
const capitaleLien = (t: string) => (t.startsWith("[[") ? t : capitale(t));
