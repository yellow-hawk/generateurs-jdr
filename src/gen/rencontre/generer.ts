// Rencontre : qui, pourquoi ils sont là, comment ils s'y prennent, et comment s'en sortir.
// Ordre des choix : terrain -> peuplement (de préférence celui d'un donjon voisin du carnet) -> créatures dans le budget -> scène.
import { creerAlea } from "../../core/alea";
import type { Difficulte } from "../../core/donjon";
import type { ChoixRencontre } from "../../core/genere";
import { SOI, type Redaction } from "../../core/monde";
import type { CaseVide, DonneesEntite, Entite } from "../../core/types";
import type { ContenuMonde } from "../../core/vue";
import { capitale, cleDe, peser } from "../commun";
import { avec, citer } from "../francais";
import { ContrainteImpossible, type Alternative } from "../pnj/erreurs";
import { Carte, type GenreLieu } from "../pnj/lieux";
import type { Regle } from "../regles";
import { compter, CREATURE, type Terrain } from "./bestiaire";
import { budget, composer, conduiteDe, LIBELLE_DIFFICULTE, meilleur, niveauValide, nombreDe, pxDe } from "./budget";
import { PEUPLEMENT, PEUPLEMENTS, terrainsDe, type Peuplement } from "./peuplements";
import { DISTANCES, EN_MARCHE, SCENES, TERRAINS } from "./scenes";

export type ContraintesRencontre = ChoixRencontre["contraintes"];
export interface DemandeRencontre {
  contenu: ContenuMonde;
  graine: string;
  page?: string;
  cas?: CaseVide;
  contraintes?: ContraintesRencontre;
  avant?: ChoixRencontre;
  tirages?: Record<string, number>;
}
export interface RencontreEcrite extends Redaction {
  choix: ChoixRencontre;
  regles: Regle[];
}

/** Terrain autour d'un lieu de ce genre. */
const TERRAIN_DE: Partial<Record<GenreLieu, Terrain>> = { ville: "bourg", bourg: "route", hameau: "route", auberge: "route", taverne: "bourg", boutique: "bourg", foret: "foret", lande: "lande", mine: "souterrain", ruine: "ruine", chateau: "ruine", tour: "ruine", temple: "bourg", ferme: "route", moulin: "route", forge: "bourg", camp: "foret" };
const MOTS: [Terrain, RegExp][] = [
  ["foret", /for[êe]t|bois\b/i], ["marais", /marais|tourb/i], ["montagne", /montagne|col\b|falaise/i], ["bourg", /\brues?\b|ruelle|quai/i], ["route", /route|chemin/i], ["lande", /lande/i], ["souterrain", /salle|galerie|mine\b/i],
];
const TOUS_TERRAINS = Object.keys(TERRAINS) as Terrain[];
const RUSES = new Set(["bande", "tribu", "culte", "mort-malin", "embusque", "fielon"]);

const membresIci = (p: Peuplement, t: Terrain) => p.membres.filter((x) => CREATURE[x]!.terrains.includes(t));
const chefsIci = (p: Peuplement, t: Terrain) => p.chefs.filter((x) => CREATURE[x]!.terrains.includes(t) || p.id === "kobolds");
/** Part du budget que ces créatures peuvent atteindre sur ce terrain. */
const part = (p: Peuplement, t: Terrain, niveau: number, personnages: number, d: Difficulte): number => {
  const b = budget(niveau, personnages, d);
  return meilleur({ budget: b, niveau, personnages, membres: membresIci(p, t), chefs: chefsIci(p, t) }) / b;
};
const possibles = (terrain: Terrain, niveau: number, personnages: number, d: Difficulte): Peuplement[] => {
  const l = PEUPLEMENTS.filter((p) => !p.gardien && (!p.niveaux || (niveau >= p.niveaux[0] && niveau <= p.niveaux[1])) && terrainsDe(p).has(terrain));
  // Assez dangereux d'abord ; à défaut, ce que ce terrain a de plus proche du budget.
  for (const seuil of [0.6, 0.35, 0.01]) {
    const r = l.filter((p) => part(p, terrain, niveau, personnages, d) >= seuil);
    if (r.length) return r;
  }
  return l;
};
const DIFFICULTES = ["elevee", "moderee", "faible"] as const;

export function tirerRencontre(d: DemandeRencontre): ChoixRencontre {
  const carte = new Carte(d.contenu);
  const c: ContraintesRencontre = d.avant?.contraintes ?? d.contraintes ?? {};
  const tirages = d.tirages ?? d.avant?.tirages ?? {};
  const pour = (nom: string) => creerAlea(d.graine).derive(`${nom}#${tirages[nom] ?? 0}`);
  const niveau = niveauValide(c.niveau ?? d.avant?.niveau ?? d.contenu.monde.niveauGroupe);
  const personnages = Math.min(6, Math.max(3, c.personnages ?? 4));
  const idPage = d.cas?.surEntite ?? d.page;
  const page = idPage ? carte.pages.get(idPage) : undefined;
  const donjon = page?.donnees.donjon;

  // Où : ce que dit la case, sinon le lieu d'où l'on crée.
  const texte = d.cas ? `${d.cas.libelle} ${d.cas.raison}` : "";
  // La raison précise mieux que le libellé (« route du Gué, terrain lande »).
  const dit = d.cas ? (MOTS.find(([, r]) => r.test(d.cas!.raison)) ?? MOTS.find(([, r]) => r.test(texte)))?.[0] : undefined;
  const lieu = d.avant ? (d.avant.attaches.lieu ? carte.pages.get(d.avant.attaches.lieu) : undefined) : page && (page.type === "lieu" || page.type === "donjon") ? page : page ? carte.lieuDe(page) : d.contenu.monde.lieuDuGroupe ? carte.pages.get(d.contenu.monde.lieuDuGroupe) : undefined;
  if (c.terrain !== undefined && !(c.terrain in TERRAINS)) throw new ContrainteImpossible<ContraintesRencontre>("genre-impossible-ici", "terrain", `Terrain inconnu : « ${c.terrain} ».`, TOUS_TERRAINS.slice(0, 3).map((t) => ({ libelle: TERRAINS[t].nom, contraintes: { ...c, terrain: t } })));
  const terrain = (c.terrain ?? d.avant?.terrain ?? dit ?? (donjon && /retour/i.test(texte) ? "route" : donjon ? (donjon.type === "grotte" || donjon.type === "mine" ? "souterrain" : "ruine") : lieu ? TERRAIN_DE[carte.genre(lieu)] : undefined) ?? "route") as Terrain;

  const difficulte: Difficulte = c.difficulte ?? d.avant?.difficulte ?? (donjon && /salle 1\b|entrée/i.test(texte) ? "faible" : peser(pour("difficulte"), ["faible", "moderee", "elevee"] as const, (x) => ({ faible: 3, moderee: 4, elevee: 1.5 })[x]));
  // Qui : d'abord ceux qu'un donjon du carnet abrite déjà.
  const l = possibles(terrain, niveau, personnages, difficulte);
  const voisins = new Map<string, Entite>();
  for (const e of carte.lieux) {
    const p = e.donnees.donjon?.occupants.find((o) => o.role === "principal")?.peuplement;
    if (p && !voisins.has(p)) voisins.set(p, e);
  }
  let peuplement: Peuplement;
  if (c.peuplement !== undefined) {
    const p = PEUPLEMENT[c.peuplement];
    const proches = [...l].sort((a, b) => Number(b.conduite === p?.conduite) - Number(a.conduite === p?.conduite)).slice(0, 3).map((x): Alternative<ContraintesRencontre> => ({ libelle: `${x.court}, ${TERRAINS[terrain].ou}`, contraintes: { ...c, peuplement: x.id } }));
    if (!p) throw new ContrainteImpossible<ContraintesRencontre>("creature-inconnue", "peuplement", `« ${c.peuplement} » n'est pas dans les tables.`, proches);
    if (!terrainsDe(p).has(terrain)) {
      const t = [...terrainsDe(p)].filter((x) => possibles(x, niveau, personnages, difficulte).includes(p)).slice(0, 2);
      throw new ContrainteImpossible<ContraintesRencontre>("occupants-impossibles-ici", "peuplement", `${capitale(p.nom)} : on n'en croise pas ${TERRAINS[terrain].ou}.`, [...t.map((x): Alternative<ContraintesRencontre> => ({ libelle: `${p.court}, ${TERRAINS[x].ou}`, contraintes: { ...c, terrain: x } })), ...proches]);
    }
    if (part(p, terrain, niveau, personnages, difficulte) < 0.35) {
      const n = Array.from({ length: 10 }, (_, i) => i + 1).filter((x) => part(p, terrain, x, personnages, difficulte) >= 0.35).sort((a, b) => Math.abs(a - niveau) - Math.abs(b - niveau))[0];
      const moins = DIFFICULTES.find((x) => x !== difficulte && part(p, terrain, niveau, personnages, x) >= 0.35);
      throw new ContrainteImpossible<ContraintesRencontre>("occupants-hors-niveau", "peuplement", `Rencontre ${LIBELLE_DIFFICULTE[difficulte]}, ${personnages} personnages de niveau ${niveau} : ${p.nom} ${n !== undefined && n < niveau ? "ne suffisent pas" : "sont hors de portée"}.`, [
        ...(moins ? [{ libelle: `${p.court}, difficulté ${LIBELLE_DIFFICULTE[moins]}`, contraintes: { ...c, difficulte: moins } }] : []), ...(n ? [{ libelle: `${p.court}, au niveau ${n}`, contraintes: { ...c, niveau: n } }] : []), ...proches,
      ]);
    }
    peuplement = p;
  } else {
    const chezEux = donjon && !/retour/i.test(texte) ? PEUPLEMENT[donjon.occupants.find((o) => o.role === "principal")!.peuplement] : undefined;
    peuplement = chezEux && part(chezEux, terrain, niveau, personnages, difficulte) > 0 && !tirages.creatures ? chezEux : peser(pour("creatures"), l, (p) => (voisins.has(p.id) ? 4 : 1) * (p.dehors ? 1.5 : 1));
  }

  const b = budget(niveau, personnages, difficulte);
  const alea = pour("creatures").derive("groupe");
  // Un chef seulement si la rencontre compte : une escarmouche n'a pas de capitaine.
  const chefs = difficulte === "faible" && part({ ...peuplement, chefs: [] }, terrain, niveau, personnages, difficulte) > 0.4 ? [] : chefsIci(peuplement, terrain);
  const membres = membresIci(peuplement, terrain);
  const base = { budget: b, niveau, personnages, membres, chefs };
  const groupes = composer(alea, base) ?? composer(alea, { ...base, membres: peuplement.membres, chefs: peuplement.chefs });
  if (!groupes) throw new ContrainteImpossible<ContraintesRencontre>("contraintes-incompatibles", "difficulte", `Une rencontre ${LIBELLE_DIFFICULTE[difficulte]} de niveau ${niveau} laisse ${b} PX : ${peuplement.nom} n'y tiennent pas.`, [{ libelle: "difficulté élevée", contraintes: { ...c, difficulte: "elevee" } }]);

  const conduite = conduiteDe(groupes, peuplement.conduite);
  const seule = nombreDe(groupes) === 1;
  const scenes = SCENES[conduite].filter((s) => (!s.ou || s.ou.includes(terrain)) && !(s.plusieurs && seule) && !(s.seule && !seule));
  const scene = pour("scene").choisir(scenes);
  const T = TERRAINS[terrain];
  const usage = pour("terrain").choisir(RUSES.has(conduite) && !seule && !EN_MARCHE.has(scene.id) ? T.ruse : T.brute);
  const s = pour("signe");
  const signe = `${s.choisir(DISTANCES)} : ${s.choisir(peuplement.piste)}`;

  let attaches = d.avant?.attaches;
  if (!attaches) {
    const liens = pour("attaches");
    const factions = carte.factions.filter((f) => !f.donnees.vide);
    attaches = {
      ...(lieu ? { lieu: lieu.id } : {}),
      ...(peuplement.faction && factions.length && liens.suivant() < 0.45 ? { faction: liens.choisir(factions).id } : {}),
      ...(voisins.has(peuplement.id) && voisins.get(peuplement.id) !== page ? { donjon: voisins.get(peuplement.id)!.id } : {}),
    };
  } else if (tirages.creatures !== (d.avant!.tirages.creatures ?? 0)) attaches = { ...(attaches.lieu ? { lieu: attaches.lieu } : {}), ...(voisins.has(peuplement.id) && voisins.get(peuplement.id)!.id !== attaches.lieu ? { donjon: voisins.get(peuplement.id)!.id } : {}) };
  return { version: 1, niveau, personnages, difficulte, terrain, peuplement: peuplement.id, groupes, px: pxDe(groupes), budget: b, but: scene.but, attitude: scene.attitude, issue: scene.issue, usage, signe, contraintes: c, attaches, tirages };
}

export function ecrireRencontre(d: DemandeRencontre): RencontreEcrite {
  const x = tirerRencontre(d);
  const carte = new Carte(d.contenu);
  const p = PEUPLEMENT[x.peuplement]!;
  const vise = (id?: string) => (id ? carte.pages.get(id) : undefined);
  const [lieu, faction, donjon] = [vise(x.attaches.lieu), vise(x.attaches.faction), vise(x.attaches.donjon)];
  const T = TERRAINS[x.terrain as Terrain];
  const cite = (e: Entite, prep: "" | "de" | "à" = "") => avec(prep, citer(e), (n) => `[[${e.id}|${n}]]`);
  const qui = x.groupes.map((g) => compter(g.id, g.n)).join(", ");
  const { id: mondeId } = d.contenu.monde;
  const l = (r: string) => cleDe(mondeId, d.graine, "l", r);
  const c = (r: string) => cleDe(mondeId, d.graine, "c", r);

  // Trois molosses ne sont pas des cultistes : sans personne du groupe annoncé, le titre nomme qui est là.
  const gros = [...x.groupes].sort((a, b) => b.n - a.n)[0]!;
  const annonce = x.groupes.some((g) => g.id === p.membres[0] || CREATURE[g.id]!.conduite === p.conduite);
  const nom = `${capitale(nombreDe(x.groupes) === 1 ? compter(x.groupes[0]!.id, 1) : annonce ? p.court : gros.n > 1 ? CREATURE[gros.id]!.pluriel : compter(gros.id, 1))} ${T.ou}`;
  // Le libellé dit la difficulté réelle : à haut niveau, un terrain n'a pas toujours de quoi remplir le budget demandé.
  const reelle = (["faible", "moderee", "elevee"] as const).find((d) => x.px <= budget(x.niveau, x.personnages, d))!;
  const donnees: DonneesEntite = {
    resume: `${capitale(qui)}, ${T.ou}${lieu ? `, près ${cite(lieu, "de")}` : ""}. Rencontre ${LIBELLE_DIFFICULTE[reelle]} : ${x.px.toLocaleString("fr-FR")} PX sur ${budget(x.niveau, x.personnages, reelle).toLocaleString("fr-FR")}, pour ${x.personnages} personnages de niveau ${x.niveau}.`,
    rencontre: x,
  };
  const liens: Redaction["liens"] = [];
  const mj = { mjSeul: true } as const;
  if (lieu) liens.push({ id: l("lieu"), de: SOI, vers: lieu.id, nature: "autour-de", libelle: "tout près", libelleInverse: `${p.court}, ${T.ou}`, source: "attaches", ...mj });
  if (faction) liens.push({ id: l("faction"), de: SOI, vers: faction.id, nature: "tenu-pour", libelle: "les paie, sans le dire", libelleInverse: `y paie ${p.nom}`, source: "attaches", ...mj });
  if (donjon) liens.push({ id: l("donjon"), de: SOI, vers: donjon.id, nature: "vient-de", libelle: "leur antre", libelleInverse: `en sortent, et rôdent ${T.ou}`, source: "attaches", ...mj });
  const cases: Redaction["cases"] = [];
  if (["bande", "tribu", "culte", "geant", "dragon", "guet"].includes(p.conduite)) cases.push({ id: c("butin"), surEntite: SOI, type: "objet", libelle: "Ce qu'ils transportent", raison: "personne ne voyage les mains vides", natureLien: "porte", source: "creatures", ...mj });
  else cases.push({ id: c("butin"), surEntite: SOI, type: "objet", libelle: "Ce qui reste de leur dernière proie", raison: "le dernier voyageur avait un sac", natureLien: "porte", source: "creatures", ...mj });
  cases.push({ id: c("temoin"), surEntite: SOI, type: "pnj", libelle: `Qui leur a échappé${lieu && lieu.type === "lieu" ? `, ${avec("à", citer(lieu))}` : ""}`, raison: "quelqu'un a donné l'alerte", natureLien: "a-vu", source: "attaches", ...mj });
  const regles: Regle[] = [
    { titre: "Qui", texte: `${capitale(qui)}.` }, { titre: "Budget", texte: `${x.px} PX sur ${x.budget} (difficulté visée : ${LIBELLE_DIFFICULTE[x.difficulte]}, ${x.personnages} personnages de niveau ${x.niveau}). FP ${x.niveau} au plus.` },
    { titre: "But", texte: `${x.but}.` }, { titre: "Attitude", texte: `${x.attitude}.` }, { titre: "Terrain", texte: `${x.usage}.` }, { titre: "Sans combat", texte: `${x.issue}.` }, { titre: "Signe", texte: x.signe },
    ...(donjon ? [{ titre: "Lien", texte: `Mêmes occupants que ${donjon.nom} : ils en viennent.` }] : []),
  ].map((r) => ({ ...r, mjSeul: true }));
  return { nom, donnees, liens, cases, choix: x, regles, mjSeul: true };
}
