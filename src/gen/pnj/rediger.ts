// Des choix à la page : résumé, apparence, faits, stats, liens et cases vides.
// Aucun hasard ici : mêmes choix et même carnet = même page.
import type { Apparence, ChoixPnj, Detail, Element } from "../../core/pnj";
import type { Redaction } from "../../core/monde";
import { SOI } from "../../core/monde";
import type { CaseVide, DonneesEntite, Entite, Fragment } from "../../core/types";
import type { ContenuMonde } from "../../core/vue";
import { avec, citer, majuscule, remplir, type Genre } from "../francais";
import { construireBloc, tromperie } from "../stats/bloc";
import { attenteDe } from "./attentes";
import { choisirProfil, citable, empreinte, retirer, tirer, type Demande } from "./generer";
import { Carte, LIBELLE_GENRE } from "./lieux";
import { MANIERES_PAR_ID, mineDe } from "./manieres";
import { METIERS, type Metier } from "./metiers";
import { MOTIVATIONS_PAR_ID } from "./motivations";
import { PASSES_PAR_ID, SECRETS, type Trace } from "./passes";
import { PEUPLES_5E, accorder, ageHumain, nomPeuple } from "./peuples";
import { ROLES } from "./roles";

/** Une règle appliquée, telle que la page Nouvelle page l'explique. */
export interface Regle {
  titre: string;
  texte: string;
  mjSeul?: boolean;
}

export interface PnjEcrit extends Redaction {
  choix: ChoixPnj;
  regles: Regle[];
}

/** Génère un PNJ complet : mêmes demande et carnet = même PNJ. */
export function genererPnj(d: Demande): PnjEcrit {
  return rediger(d.contenu, tirer(d), d.graine);
}

/** Réécrit la page après un nouveau tirage d'un élément. */
export function regenererPnj(contenu: ContenuMonde, entite: Entite, element: Element): PnjEcrit {
  return rediger(contenu, retirer(contenu, entite, element), entite.graine);
}

/** Genre à donner à « <lui|elle> » : celui de la page visée (« la Compagnie », « le Syndicat »). */
function genreDe(carte: Carte, e: Entite): Genre {
  if (e.type === "pnj") return carte.genrePnj(e);
  const { article } = citer(e);
  return article === "le" || article === "les" ? "m" : "f";
}

/** Métier tel qu'il est exercé : un apprenti n'a pas encore le titre, qui est retiré, caché ou retenu ne travaille plus. */
function titre(m: Metier, x: ChoixPnj): string {
  if (x.role === "apprenti") return `${x.genre === "m" ? "apprenti" : "apprentie"} ${m[x.genre]}`;
  return x.statut && x.statut !== "passage" ? `${x.genre === "m" ? "ancien" : "ancienne"} ${m[x.genre]}` : m[x.genre];
}

export function rediger(contenu: ContenuMonde, x: ChoixPnj, graine: string): PnjEcrit {
  const carte = new Carte(contenu);
  const page = (id?: string): Entite | undefined => {
    const e = id === undefined ? undefined : carte.pages.get(id);
    if (id !== undefined && !e) throw new Error(`Page introuvable : ${id}`);
    return e;
  };
  const g = x.genre;
  const m = METIERS[x.metier]!;
  const peuple = PEUPLES_5E[x.peuple];
  const passe = PASSES_PAR_ID[x.passe.id]!;
  const secret = SECRETS[x.secret.id]!;
  const motivation = MOTIVATIONS_PAR_ID[x.motivation.id]!;
  const ecrire = (t: string, cible?: string) => remplir(t, g, { X: page(cible) });
  /** Relation : {m|f} pour ce PNJ, <m|f> pour la page d'en face. */
  const relation = (t: string, autre: Entite) => accorderAutre(remplir(t, g), autre);
  const accorderAutre = (t: string, autre: Entite) => {
    const ga = genreDe(carte, autre);
    return t.replace(/<([^|>]*)\|([^>]*)>/g, (_, a1: string, b1: string) => (ga === "m" ? a1 : b1));
  };

  const lieu = page(x.lieu);
  const poste = page(x.poste);
  const nom = `${x.prenom} ${x.famille}`;
  const metier = titre(m, x);

  // ----- stats
  const { profil, raison } = choisirProfil(x);
  const servi = profil === "garde" && m.profil === "roturier";
  const stats = construireBloc({
    profil: x.profil,
    peuple: x.peuple,
    genre: g,
    alignement: x.alignement,
    arme: m.arme,
    formation: m.formation,
    noteArmure: servi ? "11 sans l'armure gardée du service" : x.profil === "noble" ? "11 sans la cuirasse des grands jours" : x.profil === "acolyte" ? "10 sans la chemise de mailles" : undefined,
  });
  const dd = 10 + tromperie(stats);

  // ----- apparence
  const detail = (t: Trace, source: Detail["source"]): Detail => ({ texte: ecrire(t.texte), cause: ecrire(t.cause), source, visible: t.cache ? "mj" : "joueurs" });
  const traces: [Trace, Detail["source"]][] = [
    [passe.trace, "passe"],
    [secret.trace, "secret"],
  ];
  const outil: Detail = { texte: m.objet[0], cause: m.objet[1], source: "metier", visible: "joueurs" };
  const apparence: Apparence = {
    peuple: x.peuple,
    genre: g,
    age: x.age,
    ageHumain: Math.round(ageHumain(peuple, x.age)),
    carrure: x.carrure,
    cheveux: x.cheveux,
    tenue: { texte: m.tenue[0], pigment: m.tenue[1] },
    mine: mineDe(x, graine),
    ...(x.tirages.visage ? { visage: x.tirages.visage } : {}),
    marques: traces.filter(([t]) => t.sorte === "marque").map(([t, s]) => detail(t, s)),
    objets: [outil, ...traces.filter(([t]) => t.sorte === "objet").map(([t, s]) => detail(t, s))],
  };
  const details = [...apparence.marques, ...apparence.objets];
  const vus = details.filter((d) => d.visible === "joueurs");
  const caches = details.filter((d) => d.visible === "mj");
  const signes: Fragment[] = ["On remarque "];
  vus.forEach((d, i) => {
    if (i > 0) signes.push(i === vus.length - 1 ? " et " : ", ");
    signes.push(d.texte, { texte: ` (${d.cause})`, mjSeul: true });
  });
  signes.push(".");
  for (const d of caches) signes.push({ texte: ` À laisser trouver : ${d.texte} (${d.cause}).`, mjSeul: true });

  // ----- résumé : « Naine, 120 ans. Serveuse à l'Auberge du Bac, à Gué-Sombre. »
  const resume: Fragment[] = [`${majuscule(nomPeuple(x.peuple, g))}, ${x.age} ans. ${majuscule(metier)}`];
  const situer = (e: Entite, avant: string) => {
    const t = `${avant}${avec("à", citer(e), (n) => `[[${e.id}|${n}]]`)}`;
    resume.push(citable(e) ? t : { texte: t, mjSeul: true });
  };
  const etat = { passage: " de passage", ancien: "", cache: remplir(", {caché|cachée}", g), retenu: remplir(", {retenu|retenue}", g) };
  if (x.statut) resume.push(x.statut === "cache" || x.statut === "retenu" ? { texte: etat[x.statut], mjSeul: true } : etat[x.statut]);
  if (poste) situer(poste, " ");
  if (lieu && lieu !== poste) situer(lieu, poste ? ", " : " ");
  resume.push(".", { texte: ` Attitude ${{ amicale: "amicale", indifferente: "indifférente", mefiante: "méfiante", hostile: "hostile" }[x.attitude]}.`, mjSeul: true });

  // ----- pourquoi il est là : la case qu'il a remplie, puis son histoire
  const origine = page(x.origine);
  const role = x.role ? ROLES[x.role] : undefined;
  const attente = attenteDe(x.cas?.regle, x.role);
  const cibleSecret = page(origine?.donnees.pnj?.secret.cible);
  const annonce = x.cas && `${x.cas.libelle} : ${x.cas.raison}`;
  const pourquoi: DonneesEntite["faits"] = [];
  if (x.cas) {
    const depuis = origine ?? poste ?? lieu;
    const histoire = attente.histoire && origine ? ` ${premiere(accorderAutre(remplir(attente.histoire, g, { X: origine, C: cibleSecret }), origine))}` : "";
    const sur = depuis && depuis.type !== "lieu" && !(histoire && attente.histoire!.includes("X}")) ? `, sur la page ${avec("de", citer(depuis), (n) => `[[${depuis.id}|${n}]]`)}` : "";
    pourquoi.push({ libelle: `Pourquoi ${g === "m" ? "il" : "elle"} est là`, valeur: `« ${x.cas.libelle} » (${x.cas.raison})${sur}.${histoire}`, ...(x.cas.mjSeul || (depuis && !citable(depuis)) ? { mjSeul: true } : {}) });
  }

  // ----- faits
  const il = g === "m" ? "il" : "elle";
  const donnees: DonneesEntite = {
    resume,
    texte: [`${majuscule(accorder(x.carrure, g))}, cheveux ${x.cheveux.couleur}, ${x.cheveux.coupe}. Porte ${m.tenue[0]}.`, signes],
    faits: [
      ...pourquoi,
      { libelle: "Sa façon de parler", valeur: ecrire(MANIERES_PAR_ID[x.maniere]!.texte), element: "maniere" },
      { libelle: `Ce qu'${il} veut`, valeur: `${majuscule(ecrire(motivation.texte, x.motivation.cible))}.`, mjSeul: true, element: "motivation" },
      { libelle: "Son passé", valeur: majuscule(ecrire(passe.texte, x.passe.cible)), mjSeul: true, element: "passe" },
      { libelle: `Ce qu'${il} cache`, valeur: `${premiere(ecrire(secret.texte, x.secret.cible))} (Perspicacité DD ${dd} pour voir qu'${il} ment.)`, mjSeul: true, element: "secret" },
    ],
    pnj: x,
    apparence,
    stats,
  };

  // ----- liens
  const h = empreinte(contenu.monde.id, graine);
  const liens: Redaction["liens"] = [];
  const lier = (vers: Entite, nature: string, libelle: string, libelleInverse: string, source: string, mjSeul = false, detail?: string) => {
    liens.push({
      id: `l-${h}-${source}-${liens.filter((l) => l.source === source).length + 1}`,
      de: SOI,
      vers: vers.id,
      nature,
      libelle: relation(libelle, vers),
      libelleInverse: relation(libelleInverse, vers),
      ...(detail ? { detail } : {}),
      ...(mjSeul || !citable(vers) ? { mjSeul: true } : {}),
      source,
    });
  };
  if (lieu) {
    const chez = !poste || lieu === poste;
    const ici = { passage: "de passage", ancien: "y habite", cache: "s'y cache", retenu: remplir("y est {retenu|retenue}", g) };
    // Case posée sur le lieu lui-même : ce qu'elle annonçait se lit sur ce renvoi.
    const annonceIci = !origine ? annonce : undefined;
    const reserve = x.statut === "cache" || x.statut === "retenu";
    lier(lieu, "vit-a", x.statut ? ici[x.statut] : chez ? metier : "y habite", x.statut && x.statut !== "ancien" ? `${metier}, ${ici[x.statut].replace(/^(s'y|y est) /, "")}` : metier, "lieu", reserve, poste && poste !== lieu ? undefined : annonceIci);
    if (!chez) lier(poste!, m.tient && x.role !== "apprenti" ? "tient" : "travaille-a", metier, metier, "lieu", false, origine ? undefined : annonce);
  }
  if (x.faction) {
    const f = page(x.faction)!;
    const direct = m.faction?.domaines.some((t) => carte.domaines(f).has(t));
    const libelle = direct ? m.faction!.libelle : "travaille pour <lui|elle> à l'occasion";
    lier(f, "membre-de", libelle, libelle, "metier");
  }
  // Une case réservée au MJ garde son secret : le renvoi qui la remplace aussi.
  const cache = !!x.cas?.mjSeul;
  if (origine && role) {
    const [sien, autre] = attente.lien ?? [role.libelle, role.inverse];
    lier(origine, role.nature, sien, autre, "role", role.reserve || cache, annonce);
  } else if (origine && origine.id !== x.faction && !liens.some((l) => l.vers === origine.id)) {
    if (origine.type === "pnj") lier(origine, "connait", "<le|la> connaît bien", "{le|la} connaît bien", "role", cache, annonce);
    else if (origine.type === "lieu" || origine.type === "donjon") lier(origine, "frequente", "y passe souvent", "y passe souvent", "role", cache, annonce);
    else lier(origine, "attache", "en sait quelque chose", "en sait quelque chose", "role", cache, annonce);
  } else if (origine && annonce) {
    // Déjà relié à cette page (lieu ou employeur) : l'annonce s'ajoute au renvoi existant.
    const l = liens.find((y) => y.vers === origine.id);
    if (l) l.detail = annonce;
  }
  for (const r of x.relations) {
    const e = page(r.id)!;
    if (r.regle === "emploi") lier(e, "travaille-pour", "travaille pour <lui|elle>", "{son employé|son employée}", "metier");
    else if (r.regle === "loge") lier(e, "connait", "loge chez <lui|elle>", "loge chez <lui|elle>", "metier");
    else if (r.regle === "local" && m.local) lier(e, "frequente", m.local.libelle, m.local.inverse, "metier");
    else if (r.regle === "verre") lier(e, "connait", "boit un verre chez <lui|elle>, le soir", "{un habitué|une habituée}", "voisinage");
    else if (r.regle === "vue") lier(e, "connait", "<le|la> connaît de vue", "{le|la} connaît de vue", "voisinage");
    else lier(e, "voisin", "<son voisin|sa voisine>", "{son voisin|sa voisine}", "voisinage");
  }
  // Viser le lieu où il vit déjà : le renvoi existe, la phrase suffit.
  if (motivation.lien && x.motivation.cible && x.motivation.cible !== x.lieu) lier(page(x.motivation.cible)!, "motivation", motivation.lien[0], motivation.lien[1], "motivation", true);
  if (secret.lien && x.secret.cible) lier(page(x.secret.cible)!, "secret", secret.lien[0], secret.lien[1], "secret", true);

  // ----- cases vides
  const cases: Redaction["cases"] = [];
  const attendre = (source: string, cle: string, c: Pick<CaseVide, "type" | "libelle" | "raison" | "role" | "natureLien" | "mjSeul">) =>
    cases.push({ id: `c-${h}-${source}-${cle}`, surEntite: SOI, source, ...c });
  const cm = x.caseMetier === undefined ? undefined : m.cases?.[x.caseMetier];
  if (cm) attendre("metier", cm.role, { type: "pnj", libelle: ecrire(cm.libelle), raison: ecrire(cm.raison), role: cm.role, natureLien: ROLES[cm.role]!.nature, ...(cm.mj || ROLES[cm.role]!.reserve ? { mjSeul: true } : {}) });
  if (secret.attend) {
    const { type, role: r, libelle, raison: pourquoi } = secret.attend;
    attendre("secret", x.secret.id, { type, libelle: ecrire(libelle), raison: ecrire(pourquoi), ...(r ? { role: r } : {}), natureLien: r ? ROLES[r]!.nature : "cache", mjSeul: true });
  }

  return { nom, donnees, liens, cases, choix: x, regles: expliquer(carte, x, { metier, poste, lieu, raison, passe: majuscule(ecrire(passe.texte, x.passe.cible)).replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1") }) };
}

/** Une phrase peut s'ouvrir sur un renvoi (« [[…|Compagnie]] lui verse ») : majuscule à l'article. */
const premiere = (t: string): string => t.charAt(0).toUpperCase() + t.slice(1);

/** Pourquoi ce PNJ-là : une ligne par règle, dans l'ordre où elles s'appliquent. */
function expliquer(carte: Carte, x: ChoixPnj, o: { metier: string; poste?: Entite; lieu?: Entite; raison: string; passe: string }): Regle[] {
  const m = METIERS[x.metier]!;
  const p = PEUPLES_5E[x.peuple];
  const ou = o.poste ?? o.lieu;
  const passe = PASSES_PAR_ID[x.passe.id]!;
  const cible = x.motivation.cible ? carte.pages.get(x.motivation.cible) : undefined;
  const regles: Regle[] = [];
  if (ou) regles.push({ titre: "Lieu", texte: `${ou.nom.split(",")[0]} est ${LIBELLE_GENRE[carte.genre(ou)]} : seuls les métiers qui y existent sont tirés.`, mjSeul: !citable(ou) || undefined });
  regles.push({ titre: "Métier", texte: `${majuscule(o.metier)}${m.unique && x.role !== "apprenti" ? " : la place était libre, il n'en faut qu'un" : ""}${m.exige && ou ? `${m.unique ? ", et" : " :"} l'endroit s'y prête` : m.unique ? "" : " : un métier courant ici"}.` });
  regles.push({ titre: "Âge", texte: `${x.age} ans, l'équivalent de ${Math.round(ageHumain(p, x.age))} ans pour un humain. Adulte à ${p.ages[0]} ans chez ce peuple.` });
  if (x.cas) regles.push({ titre: "Case", texte: `${x.cas.libelle} : métier, âge, peuple et passé vont avec.`, mjSeul: true });
  regles.push({ titre: "Passé", texte: `${o.passe} ${passe.age ? `(possible dès l'équivalent de ${passe.age[0]} ans)` : passe.exige ? "(le pays s'y prête)" : "(va avec son métier et son rang)"}`, mjSeul: true });
  regles.push({ titre: "Secret", texte: "Il découle de ce passé, et laisse une trace sur lui.".replace("lui", x.genre === "m" ? "lui" : "elle"), mjSeul: true });
  regles.push({ titre: "Motivation", texte: cible ? `Tournée vers une page du carnet : ${cible.nom.split(",")[0]}.` : `Aucune page à viser pour l'instant.`, mjSeul: true });
  regles.push({ titre: "Stats", texte: `Profil du SRD choisi d'après ${o.raison}.`, mjSeul: true });
  return regles;
}

