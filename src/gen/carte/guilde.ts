// Carte vendue par une guilde : ce qu'elle imprime, et les 2 à 4 mensonges qui l'arrangent.
// Les mensonges portent sur le vrai carnet : le lieu qu'on cache, la mine qu'on dit fermée, la route qu'on dit sûre.
import { creerAlea } from "../../core/alea";
import type { Entite } from "../../core/types";
import { filtrerPourVue, type ContenuMonde, type Vue } from "../../core/vue";
import { capitale, melanger } from "../commun";
import { avec, citer } from "../francais";
import { Carte, HABITES } from "../pnj/lieux";
import { regionDe, surTrace, type Pt, type Region } from "./region";

export interface Erreur {
  sorte: "route" | "deplace" | "ferme" | "absent" | "gue" | "echelle";
  /** Où entourer. */
  p: Pt;
  /** Où se trouve la vérité, pour la flèche. */
  vrai?: Pt;
  titre: string;
  verite: string;
  /** Ce que la guilde y gagne. */
  motif: string;
  dd: string;
}
export interface CarteGuilde {
  titre: string;
  sousTitre: string;
  editeur: string;
  vente: string;
  region: Region;
  /** Texte sous un nom de lieu. */
  mentions: Record<string, string>;
  /** Route imprimée comme gardée. */
  sure?: number;
  lieues: number;
  /** Parcelles que la guilde exploite, coloriées à la main. */
  parcelles: { c: Pt; rx: number; ry: number; nom: string }[];
  /** Ponts et gués imprimés : les mêmes pour tout le monde. */
  ponts: Pt[];
  /** MJ seulement. */
  erreurs?: Erreur[];
}

/** Guilde qui vend la carte : celle que le carnet désigne, sinon celle qui parle de cartes, sinon la première. */
export function editeur(contenu: ContenuMonde): Entite | undefined {
  const carte = new Carte(contenu);
  const lien = carte.contenu.liens.find((l) => l.nature === "vendue-par" && !l.mjSeul);
  const choisie = lien && carte.pages.get(lien.vers);
  return choisie ?? carte.factions.find((f) => /carte/i.test(JSON.stringify(f.donnees)) && !f.mjSeul) ?? carte.factions.find((f) => !f.donnees.vide && !f.mjSeul);
}

export function carteGuilde(contenu: ContenuMonde, vue: Vue): CarteGuilde {
  const { monde } = contenu;
  const complete = regionDe(contenu);
  const carte = new Carte(contenu);
  const guilde = editeur(contenu);
  const nomGuilde = guilde?.nom ?? "Compagnie des Arpenteurs";
  const domaines = guilde ? carte.domaines(guilde) : new Set<string>();
  const bois = domaines.has("bois") || domaines.has("charbon");
  const alea = creerAlea(`${monde.graine}/guilde/${guilde?.graine ?? ""}`);
  const publics = complete.points.filter((p) => !p.reserve);
  const ids = new Set(publics.map((p) => p.id));
  const siege = publics.find((p) => HABITES.includes(p.genre) && guilde && carte.liens(guilde.id).some((l) => l.de === p.id || l.vers === p.id)) ?? publics.find((p) => HABITES.includes(p.genre));

  // ----- mensonges possibles, du plus parlant au plus discret
  const erreurs: Erreur[] = [];
  const nomDe = (id: string) => carte.pages.get(id)!;
  const elle = /^(la|une)$/.test(guilde ? (citer(guilde).article ?? "la") : "la") ? "elle" : "il";
  const caches = complete.points.filter((p) => p.reserve && p.zone === undefined && !(p.p[0] > 0.44 && p.p[1] < 0.24));
  if (caches.length) {
    const c = alea.choisir(caches);
    erreurs.push({ sorte: "absent", p: c.p, titre: `Absent exprès : ${c.nom}`, verite: "la guilde sait qu'il est là, et l'a fait retirer de la plaque", motif: "qui l'ignore ne pose pas de questions", dd: "Intelligence (Histoire) DD 14 : une ancienne édition le montrait" });
  }
  const mentions: Record<string, string> = {};
  const donjons = publics.filter((p) => nomDe(p.id).type === "donjon");
  const melange = melanger(alea, donjons);
  const ferme = melange.find((p) => nomDe(p.id).donnees.donjon);
  if (ferme) {
    const { article } = citer(nomDe(ferme.id));
    const e = article === "la" ? "e" : "";
    mentions[ferme.id] = `(fermé${e}, sans intérêt)`;
    const occ = nomDe(ferme.id).donnees.donjon!.occupants.find((o) => o.role === "principal")!;
    erreurs.push({ sorte: "ferme", p: ferme.p, titre: `« Fermé${e} » : faux`, verite: `occupé${e} par ${occ.nom}`, motif: `${elle} ne veut personne là-bas avant d'y être passé${elle === "elle" ? "e" : ""}`, dd: "Sagesse (Perspicacité) DD 13 : le vendeur change de sujet" });
  }
  const deplace = melange.find((p) => p !== ferme);
  let region = complete;
  if (deplace) {
    // Imprimé de l'autre côté du bourg le plus proche, loin des autres noms.
    const faux = [[0.17, 0.02], [-0.17, 0.03], [0.02, -0.17], [0.03, 0.17], [0.13, -0.13], [-0.13, 0.13]]
      .map(([x, y]): Pt => [deplace.p[0] + x!, deplace.p[1] + y!])
      .filter((q) => q[0] > 0.08 && q[0] < 0.9 && q[1] > 0.1 && q[1] < 0.9 && !(q[0] > 0.42 && q[1] < 0.24) && !(q[0] < 0.36 && q[1] > 0.78))
      .map((q) => ({ q, l: Math.min(surTrace(complete.riviere.trace, q).d * 1.5, ...complete.points.filter((o) => o.id !== deplace.id).map((o) => Math.hypot(o.p[0] - q[0], o.p[1] - q[1]))) }))
      .sort((x, y) => y.l - x.l)[0];
    if (faux && faux.l > 0.08) {
      const [dx, dy] = [deplace.p[0] - faux.q[0], deplace.p[1] - faux.q[1]];
      const cote = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "à l'est" : "à l'ouest") : dy > 0 ? "au sud" : "au nord";
      erreurs.push({ sorte: "deplace", p: faux.q, vrai: deplace.p, titre: `${deplace.nom} : mal placé`, verite: `le vrai est ${Math.max(1, Math.round(Math.hypot(dx, dy) * LIEUES * 4))} km plus ${cote}`, motif: "les curieux tournent en rond, et reviennent acheter un guide", dd: "Sagesse (Survie) DD 14 : le relief ne correspond pas" });
      region = { ...complete, points: complete.points.map((p) => (p === deplace ? { ...p, p: faux.q } : p)), routes: complete.routes.filter((r) => r.vers !== deplace.id && r.de !== deplace.id) };
    }
  }
  // La route « sûre » : celle qui traverse le plus de forêt ou de relief, et finit chez la guilde.
  const risque = (r: Region["routes"][number]) => r.trace.filter((p) => complete.zones.some((z) => z.sorte !== "lande" && ((p[0] - z.c[0]) / z.rx) ** 2 + ((p[1] - z.c[1]) / z.ry) ** 2 < 1.2)).length + (r.gue ? 4 : 0);
  const imprimees = region.routes.filter((r) => ids.has(r.de) && (r.vers === "bord" || ids.has(r.vers)));
  const surs = imprimees.filter((r) => r.trace.length > 4 && r.vers !== "bord").sort((x, y) => risque(y) - risque(x));
  const sure = surs[0];
  if (sure) {
    const m = sure.trace[Math.floor(sure.trace.length * 0.55)]!;
    const r = risque(sure);
    erreurs.push({ sorte: "route", p: m, titre: "« Route sûre » : faux", verite: r > 5 ? "elle coupe deux ravins, et on y attaque la nuit" : "elle fait payer trois fois, et rallonge d'une heure", motif: "tous les péages sont sur celle-ci", dd: "Sagesse (Survie) DD 15 : aucune trace de patrouille" });
  }
  const gue = imprimees.find((r) => r.gue && r !== sure);
  if (gue && erreurs.length < 4) erreurs.push({ sorte: "gue", p: gue.gue!, titre: "Gué non indiqué", verite: "on passe à pied ici, sauf après la pluie", motif: "le bac et le pont sont payants", dd: "Intelligence (Nature) DD 13 : la rivière s'élargit" });
  if (erreurs.length < 2) erreurs.push({ sorte: "echelle", p: [0.78, 0.93], titre: "Échelle fausse", verite: "tout est un tiers plus loin", motif: "les relais de la guilde semblent tomber juste", dd: "Intelligence (Investigation) DD 12, après une journée de marche" });
  // Deux à quatre, pas plus : une carte qui ment partout ne se vend pas.
  const gardees = erreurs.slice(0, 4);

  // ----- parcelles : dans la forêt la plus proche, et une hors de ses droits
  const parcelles: CarteGuilde["parcelles"] = [];
  if (bois) {
    const f = complete.zones.filter((z) => z.sorte === "foret" || z.sorte === "brulis").slice(0, 2);
    f.forEach((z, i) => {
      const q: Pt[] = [[z.c[0] + z.rx * 0.35, z.c[1] + z.ry * 0.45], [z.c[0] - z.rx * 0.4, z.c[1] - z.ry * 0.3], [z.c[0], z.c[1] + z.ry * 0.1]];
      const c = q.find((x) => region.points.every((p) => p.zone !== undefined || Math.hypot(p.p[0] - x[0], p.p[1] - x[1]) > 0.1) && imprimees.every((r) => surTrace(r.trace, x).d > 0.05) && !(x[0] > 0.4 && x[1] < 0.26));
      if (c) parcelles.push({ c, rx: 0.085, ry: 0.04, nom: `Coupe n° ${i === 0 ? alea.entier(3, 6) : alea.entier(1, 2)}` });
    });
  }

  if (siege && domaines.has("peage")) mentions[siege.id] = /^Compagnie/.test(nomGuilde) ? "péage de la Compagnie" : "péage";
  const prix = /(\d+) p[ao]/.exec(JSON.stringify(contenu.entites.find((e) => e.type === "carte" && contenu.liens.some((l) => l.de === e.id && l.nature === "vendue-par"))?.donnees.resume ?? ""))?.[0] ?? `${alea.entier(3, 8)} pa`;

  const rendu: CarteGuilde = {
    titre: monde.nom, sousTitre: bois ? "relevé des coupes et des chemins" : domaines.has("mine") ? "relevé des mines et des chemins" : domaines.has("peage") ? "routes, ponts et péages" : "villes, routes et relais", editeur: capitale(nomGuilde),
    vente: `vendu au comptoir${siege ? ` ${avec("de", citer({ nom: siege.nom, type: "lieu" }))}` : ""}, ${prix}`,
    region: { ...region, routes: imprimees, points: region.points.filter((p) => !p.reserve), galeries: [] }, mentions, ...(sure ? { sure: imprimees.indexOf(sure) } : {}), lieues: 3, parcelles,
    ponts: imprimees.flatMap((r) => (r.gue && !(r === gue && gardees.some((e) => e.sorte === "gue")) ? [r.gue] : [])),
  };
  if (vue === "mj") rendu.erreurs = gardees;
  return rendu;
}
/** Largeur de la région, en lieues de 4 km. */
export const LIEUES = 7;

/** Ce que les voyageurs ont écrit : seulement ce qui est lisible aux joueurs. */
export function notesDeMarge(contenu: ContenuMonde, region: Region): { lieu?: string; texte: string }[] {
  const c = filtrerPourVue(contenu, "joueurs");
  const carte = new Carte(c);
  const alea = creerAlea(`${contenu.monde.graine}/marge`);
  const visites = region.points.filter((p) => p.visite !== undefined && !p.reserve).sort((x, y) => x.visite! - y.visite!);
  const out: { lieu?: string; texte: string }[] = [];
  visites.forEach((p) => {
    const e = carte.pages.get(p.id);
    if (!e) return;
    const plan = e.donnees.plan;
    const fait = e.donnees.faits?.find((f) => f.libelle === "Ce qui le distingue")?.valeur;
    const phrase = (texteBrut(e.donnees.texte?.[0]) ?? "").split(/(?<=[.!?])\s/)[0] ?? "";
    const t = plan ? `${plan.salles.length} salle${plan.salles.length > 1 ? "s" : ""} vue${plan.salles.length > 1 ? "s" : ""}, il y en a d'autres.` : fait && fait.length < 90 ? fait : phrase.length > 8 && phrase.length < 90 ? phrase : "";
    if (t) out.push({ lieu: p.id, texte: t });
  });
  const sortes = new Set(region.zones.map((z) => z.sorte));
  const fonds: string[] = [
    ...(sortes.has("brulis") ? ["Souches noires, rien ne repousse. Ne pas camper là."] : []), ...(sortes.has("marais") ? ["Tourbe. Rester sur les planches."] : []),
    "Eau claire en amont, bouillir en aval.", "Fumée au nord, deux soirs de suite.", "Les corneilles se taisent près des pierres.", "Vent de face toute la journée.",
  ];
  const libres = melanger(alea, fonds);
  // La cendre et la tourbe se notent toujours : c'est ce qui sert au prochain passage.
  if (sortes.has("brulis") || sortes.has("marais")) out.splice(1, 0, { texte: fonds[0]! });
  while (out.length < 3) {
    const t = libres.pop();
    if (!t) break;
    if (!out.some((x) => x.texte === t)) out.push({ texte: t });
  }
  return out.slice(0, 5);
}
const texteBrut = (t: unknown): string | undefined => {
  if (t === undefined) return undefined;
  const l = (Array.isArray(t) ? t : [t]) as (string | { texte: string })[];
  return l.map((f) => (typeof f === "string" ? f : f.texte)).join("").replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1");
};
