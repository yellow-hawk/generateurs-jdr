// Combien, et quoi. Le SRD 5.2.1 ne donne pas de table de trésor : montants et listes sont ceux du projet.
import type { Alea } from "../../core/alea";
import type { Style, Rarete } from "./objets";
import { OBJETS, raretesPermises } from "./objets";

/** Valeur, en po, de tout ce qu'un groupe de quatre trouve dans un lieu moyen, par niveau. Table du projet. */
const PAR_NIVEAU = [0, 120, 250, 450, 700, 1500, 2200, 3000, 4000, 5500, 7500];
export const valeurTotale = (niveau: number, personnages: number): number => (PAR_NIVEAU[Math.min(10, Math.max(1, niveau))]! * personnages) / 4;

/** [nom au singulier, nom au pluriel] par valeur unitaire. */
type Piece = [string, string];
const GEMMES: [number, Piece[]][] = [
  [10, [["quartz bleu", "quartz bleus"], ["malachite", "malachites"], ["œil de tigre", "yeux de tigre"], ["turquoise", "turquoises"]]],
  [50, [["cornaline", "cornalines"], ["pierre de lune", "pierres de lune"], ["onyx", "onyx"], ["jaspe", "jaspes"]]],
  [100, [["grenat", "grenats"], ["morceau d'ambre", "morceaux d'ambre"], ["perle", "perles"], ["améthyste", "améthystes"]]],
  [500, [["topaze", "topazes"], ["péridot", "péridots"]]],
];
/** Objets de valeur, par milieu : ce que ces gens possédaient vraiment. */
const OBJETS_ART: Record<Style, [number, string][]> = {
  nain: [[25, "un gobelet de fer damasquiné"], [25, "une boucle de ceinture en forme d'enclume"], [50, "une chope d'argent gravée d'un nom de clan"], [100, "un compas de tailleur de pierre, en laiton et argent"], [250, "un heaume de parade incrusté de cuivre"], [500, "un livre de clan aux pages de métal"]],
  noble: [[25, "une paire de gants brodés, trop petits"], [25, "un miroir à main au tain piqué"], [50, "une coupe d'argent aux armes effacées"], [100, "un portrait miniature dans un cadre d'or"], [250, "une couronne de baptême en argent doré"], [500, "un sceptre court à pommeau de cristal"]],
  temple: [[25, "un encensoir de bronze"], [25, "un livre de prières aux coins de cuivre"], [50, "un calice d'argent cabossé"], [100, "une clochette d'or sans battant"], [250, "un reliquaire de vermeil, vide"], [500, "une statuette de dieu en ivoire et or"]],
  marchand: [[25, "un rouleau de soie bleue taché à un bout"], [25, "un coffret d'épices encore fermé"], [50, "une balance de poche en argent"], [100, "un ballot de fourrures de martre"], [250, "un jeu de poids en or, dans son étui"], [500, "une lettre de crédit au porteur, valable au bourg"]],
  soldat: [[25, "une médaille de campagne en argent"], [25, "une corne de guerre cerclée de cuivre"], [50, "un poignard d'officier à garde d'argent"], [100, "une longue-vue rayée"], [250, "une épée de parade émoussée"], [500, "la caisse d'un régiment, sceau intact"]],
  brigand: [[25, "une poignée de bagues dépareillées"], [25, "une montre-pendentif arrêtée"], [50, "un chandelier d'argent plié pour tenir dans un sac"], [100, "un collier de perles au fil cassé"], [250, "une tabatière d'or gravée « à mon fils »"], [500, "un diadème emballé dans une chemise"]],
  mage: [[25, "un astrolabe auquel il manque une aiguille"], [25, "un jeu de fioles en verre de couleur"], [50, "un grimoire de botanique annoté"], [100, "une loupe à monture d'argent"], [250, "un planétaire de poche en laiton et or"], [500, "un traité relié en écailles"]],
  sauvage: [[25, "un collier de dents cerclées de cuivre"], [25, "une dépouille d'ours blanc, bien tannée"], [50, "un bois de cerf gravé sur toute sa longueur"], [100, "une corne à boire bordée d'argent"], [250, "une idole d'ambre grosse comme le poing"], [500, "un tambour de cuir peint, très ancien"]],
  mine: [[25, "un lingot de plomb au poinçon effacé"], [25, "une lampe de laiton gravée d'un numéro"], [50, "un lingot de cuivre poinçonné"], [100, "un sac de minerai d'argent trié"], [250, "un lingot d'argent poinçonné"], [500, "une pépite grosse comme une noix, dans un mouchoir"]],
};

export interface DemandeButin {
  /** Valeur visée, en po, sans les objets magiques. */
  valeur: number;
  style: Style;
  niveau: number;
  /** Nombre d'objets magiques. */
  magie: number;
  rareteMax?: Rarete;
  /** Objets déjà donnés dans ce lieu ou dans ce carnet. */
  pris: Set<string>;
  /** Objets de valeur déjà cités dans ce lieu. */
  arts?: Set<string>;
}

/** Pièces, gemmes, objets de valeur et objets magiques d'un même milieu. */
export function tirerButin(alea: Alea, d: DemandeButin): { po: number; lignes: string[]; magie: string[] } {
  const lignes: string[] = [];
  let reste = Math.max(2, Math.round(d.valeur));
  const visee = reste;
  const nb = visee >= 60 ? alea.entier(1, visee >= 400 ? 3 : 2) : 0;
  const deja = d.arts ?? new Set<string>();
  const poserArt = () => {
    const l = OBJETS_ART[d.style].filter(([v, t]) => v <= reste * 0.6 && v >= visee * 0.06 && !deja.has(t));
    if (!l.length) return;
    const [v, t] = alea.choisir(l);
    deja.add(t);
    lignes.push(`${t.charAt(0).toUpperCase()}${t.slice(1)} (${v} po)`);
    reste -= v;
  };
  for (let i = 0; i < nb; i++) poserArt();
  if (visee >= 80 && alea.suivant() < 0.55) {
    const l = GEMMES.filter(([v]) => v <= reste * 0.5 && v >= visee * 0.03);
    if (l.length) {
      const [v, noms] = l[l.length - 1]!;
      const n = Math.min(6, Math.max(1, Math.floor((reste * alea.entre(0.3, 0.6)) / v)));
      const [un, pl] = alea.choisir(noms);
      lignes.push(n === 1 ? `${/^(malachite|turquoise|cornaline|pierre|perle|améthyste|topaze)/.test(un) ? "Une" : "Un"} ${un} (${v} po)` : `${n} ${pl} (${v} po pièce)`);
      reste -= n * v;
    }
  }
  // Le reste en pièces : du cuivre et de l'argent chez les pauvres, du platine à partir du niveau 7.
  const enArgent = Math.min(30, Math.round(reste * alea.entre(0.1, 0.35)));
  const po = Math.max(1, reste - enArgent);
  const pa = Math.max(0, (reste - po) * 10);
  const pp = d.niveau >= 7 && po > 300 ? Math.floor((po * 0.3) / 10) : 0;
  lignes.unshift([pp ? `${pp} pp` : "", `${po - pp * 10} po`, pa ? `${pa} pa` : ""].filter(Boolean).join(", "));

  const permises = raretesPermises(d.niveau).filter((r) => !d.rareteMax || ORDRE[r] <= ORDRE[d.rareteMax]);
  const magie: string[] = [];
  for (let i = 0; i < d.magie; i++) {
    // Une fois sur quatre un objet durable bas niveau, une potion sinon ; le rare reste rare.
    const r = permises.length === 1 ? permises[0]! : permises.includes("rare") && alea.suivant() < 0.3 ? "rare" : alea.suivant() < 0.75 ? "peu-commun" : "commun";
    const libres = OBJETS.filter((x) => x.rarete === r && !d.pris.has(x.id) && permises.includes(x.rarete));
    const duMilieu = libres.filter((x) => x.styles.includes(d.style));
    const l = duMilieu.length ? duMilieu : libres;
    if (!l.length) continue;
    const x = alea.choisir(l);
    d.pris.add(x.id);
    magie.push(x.id);
  }
  return { po: visee, lignes, magie };
}
const ORDRE: Record<Rarete, number> = { commun: 0, "peu-commun": 1, rare: 2 };
