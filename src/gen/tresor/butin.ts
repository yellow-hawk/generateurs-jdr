// Combien, et quoi. Le SRD 5.2.1 ne donne pas de table de trésor : montants et listes sont ceux du projet.
import type { Alea } from "../../core/alea";
import type { Style, Rarete } from "./objets";
import { OBJETS, raretesPermises } from "./objets";

/** Valeur, en po, de tout ce qu'un groupe de quatre trouve dans un lieu moyen, par niveau. Table du projet. */
const PAR_NIVEAU = [0, 120, 250, 450, 700, 1500, 2200, 3000, 4000, 5500, 7500];
export const valeurTotale = (niveau: number, personnages: number): number => (PAR_NIVEAU[Math.min(10, Math.max(1, niveau))]! * personnages) / 4;

/** Pierres du pays : noms, raretés et prix du projet. [prix en po, [au singulier avec son article, au pluriel][]]. */
export const GEMMES: [number, [string, string][]][] = [
  [6, [["une perle de verre soufflé", "perles de verre soufflé"], ["un galet percé, poli par des doigts", "galets percés, polis par des doigts"]]],
  [15, [["un morceau d'ambre des tourbières", "morceaux d'ambre des tourbières"], ["un éclat de cristal fumé", "éclats de cristal fumé"]]],
  [40, [["une agate de rivière", "agates de rivière"], ["une larme de sel bleu", "larmes de sel bleu"]]],
  [75, [["un grenat de ruisseau", "grenats de ruisseau"], ["une pierre à moucheron, avec l'insecte dedans", "pierres à moucheron, avec l'insecte dedans"]]],
  [180, [["une opale de marais", "opales de marais"], ["un saphir laiteux", "saphirs laiteux"]]],
  [430, [["une émeraude fendue", "émeraudes fendues"], ["un rubis de forge, presque noir", "rubis de forge, presque noirs"]]],
];
/** Objets de valeur, par milieu : ce que ces gens possédaient vraiment. Objets et prix du projet. */
export const OBJETS_ART: Record<Style, [number, string][]> = {
  nain: [[18, "un gobelet de fer damasquiné"], [35, "une boucle de ceinture en forme d'enclume"], [60, "une chope d'argent gravée d'un nom de clan"], [110, "un compas de tailleur de pierre, en laiton et argent"], [210, "un heaume de parade incrusté de cuivre"], [460, "un livre de clan aux pages de métal"]],
  noble: [[20, "une paire d'éperons dépareillés, dorés à la feuille"], [35, "un éventail de plumes, cassé d'une branche"], [65, "une coupe d'argent aux armes effacées"], [120, "un jeu d'échecs de voyage, sans la reine blanche"], [230, "un arbre généalogique brodé au fil d'or"], [520, "une selle d'apparat à clous d'argent"]],
  temple: [[18, "un encensoir de bronze"], [30, "un livre de prières aux coins de cuivre"], [55, "une crécelle d'argent, pour les jours sans cloche"], [115, "une clochette d'or sans battant"], [240, "un reliquaire de vermeil, vide"], [480, "un vitrail démonté, chaque morceau emballé dans du lin"]],
  marchand: [[16, "un rouleau de soie bleue taché à un bout"], [32, "un coffret d'épices encore fermé"], [60, "une balance de poche en argent"], [130, "un ballot de fourrures de martre"], [220, "un jeu de poids de change, dans son étui"], [500, "une lettre de crédit au porteur, valable au bourg"]],
  soldat: [[15, "une médaille de campagne en argent"], [35, "une corne de guerre cerclée de cuivre"], [70, "un poignard d'officier à garde d'argent"], [125, "une longue-vue rayée"], [210, "une épée de parade émoussée"], [450, "la caisse d'un régiment, sceau intact"]],
  brigand: [[14, "une poignée de bagues dépareillées"], [33, "une montre-pendentif arrêtée"], [65, "un chandelier d'argent plié pour tenir dans un sac"], [140, "six cuillères à chiffre, de six maisons différentes"], [225, "une canne creuse à pommeau d'or"], [540, "un collier de mariée emballé dans une chemise"]],
  mage: [[20, "un astrolabe auquel il manque une aiguille"], [38, "un jeu de fioles en verre de couleur"], [70, "un grimoire de botanique annoté"], [120, "des lunettes à quatre verres, tous différents"], [235, "un planétaire de poche en laiton et or"], [490, "un traité relié en écailles"]],
  sauvage: [[14, "un collier de dents cerclées de cuivre"], [36, "une dépouille d'ours blanc, bien tannée"], [60, "un bois de cerf gravé sur toute sa longueur"], [115, "une corne à boire bordée d'argent"], [215, "un masque de danse en bois et nacre"], [470, "un tambour de cuir peint, très ancien"]],
  mine: [[17, "un lingot de plomb au poinçon effacé"], [32, "une lampe de laiton gravée d'un numéro"], [55, "un lingot de cuivre poinçonné"], [125, "un sac de minerai d'argent trié"], [245, "un lingot d'argent poinçonné"], [510, "une pépite grosse comme une noix, dans un mouchoir"]],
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
      lignes.push(n === 1 ? `${un.charAt(0).toUpperCase()}${un.slice(1)} (${v} po)` : `${n} ${pl} (${v} po pièce)`);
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
