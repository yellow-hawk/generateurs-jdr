// Rôles attendus par les cases vides : ce que le nouveau venu est pour la page d'où on le crée.
import type { CaseVide } from "../../core/types";
import type { Rang } from "../../core/pnj";

export interface Role {
  id: string;
  /** Lu sur la page du nouveau PNJ, au-dessus du nom de l'autre. {m|f} : genre du nouveau ; <m|f> : genre de l'autre. */
  libelle: string;
  /** Lu sur la page de l'autre, au-dessus du nom du nouveau PNJ. Accords : genre du nouveau PNJ. */
  inverse: string;
  nature: string;
  /** Métiers plausibles ; « meme » : celui de l'autre, ou un métier de la même famille. */
  metiers?: string[] | "meme";
  /** Âge humain, ou écart d'âge avec l'autre. */
  age?: [number, number];
  ecart?: [number, number];
  rangs?: Rang[];
  /** Profil de stats imposé par le rôle ; le second à partir du niveau 5. */
  profil?: [string, string];
  /** Même peuple et même nom de famille que l'autre. */
  parent?: boolean;
  /** Passés et motivations qui contredisent ce rôle. */
  saufPasses?: string[];
  saufMotivations?: string[];
  /** Relation que les joueurs ne doivent jamais lire. */
  reserve?: boolean;
  /** Mots du libellé d'une case qui désignent ce rôle. */
  mots?: RegExp;
}

const LISTE: Role[] = [
  { id: "acheteur", saufPasses: ["lignee"], reserve: true, libelle: "lui rachète sa marchandise", inverse: "{son acheteur|son acheteuse}", nature: "commerce", mots: /acheteur|receleur|client secret/,
    metiers: ["marchand", "brocanteur", "colporteur", "batelier", "epicier", "tavernier", "notaire"], rangs: ["modeste", "aise", "notable"], age: [25, 65], profil: ["espion", "espion"] },
  { id: "homme-de-main", saufPasses: ["lignee"], reserve: true, libelle: "fait ses basses besognes", inverse: "{son homme de main|sa femme de main}", nature: "emploie", mots: /homme de main|sbire|garde du corps/,
    metiers: ["mercenaire", "debardeur", "bucheron", "veilleur", "palefrenier", "mineur"], rangs: ["pauvre", "modeste"], age: [18, 48], profil: ["malfrat", "capitaine"] },
  { id: "temoin", saufPasses: ["lignee"], reserve: true, libelle: "connaît son secret", inverse: "connaît son secret", nature: "connait", mots: /temoin|secret de|qui sait/, age: [16, 75] },
  { id: "maitre-chanteur", saufPasses: ["lignee"], reserve: true, libelle: "<le|la> tient par un secret", inverse: "{le maître chanteur|la maîtresse chanteuse}", nature: "chantage", mots: /chantage|maitre chanteur/, age: [20, 65], profil: ["espion", "espion"] },
  { id: "apprenti", saufPasses: ["lignee", "renvoi", "comptes", "copiste"], libelle: "apprend le métier chez <lui|elle>", inverse: "{son apprenti|son apprentie}", nature: "apprend", mots: /apprenti/, metiers: "meme", age: [16, 22], rangs: ["pauvre", "modeste"] },
  { id: "maitre", saufPasses: ["lignee", "renvoi", "rue", "bagne"], libelle: "lui a appris le métier", inverse: "{son ancien maître|son ancienne maîtresse}", nature: "apprend", mots: /ancien maitre|maitre du metier/, metiers: "meme", ecart: [12, 30] },
  { id: "rival", libelle: "lui dispute le même travail", inverse: "{son rival|sa rivale}", nature: "rival", mots: /rival|concurrent/, metiers: "meme", age: [22, 65] },
  { id: "associe", saufPasses: ["lignee"], libelle: "partage une affaire avec <lui|elle>", inverse: "{son associé|son associée}", nature: "associe", mots: /associe|complice/, age: [20, 65] },
  { id: "fournisseur", libelle: "lui fournit de quoi travailler", inverse: "{son fournisseur|sa fournisseuse}", nature: "commerce", mots: /fournisseur|fournit/, metiers: ["marchand", "colporteur", "batelier", "bucheron", "fermier", "berger", "charbonnier", "pecheur", "epicier"], age: [20, 65] },
  { id: "client", libelle: "lui passe commande", inverse: "{son meilleur client|sa meilleure cliente}", nature: "commerce", mots: /client|commande/, rangs: ["modeste", "aise", "notable"], age: [22, 75] },
  { id: "creancier", saufPasses: ["lignee", "bagne", "famine"], reserve: true, libelle: "lui réclame une vieille dette", inverse: "{son créancier|sa créancière}", nature: "dette", mots: /creancier|dette/, metiers: ["marchand", "notaire", "tavernier", "aubergiste", "epicier", "percepteur", "mercenaire"], rangs: ["modeste", "aise", "notable"], age: [28, 70] },
  { id: "commanditaire", saufPasses: ["lignee", "rue", "bagne", "famine"], reserve: true, libelle: "paie pour son silence", inverse: "paie pour son silence", nature: "paie", mots: /commanditaire|qui paie/, metiers: ["marchand", "notaire", "intendant", "prevot", "seigneur", "contremaitre", "percepteur"], rangs: ["aise", "notable"], age: [32, 72] },
  { id: "poursuivant", saufPasses: ["lignee", "bagne", "contrebande", "rue"], reserve: true, libelle: "suit sa trace", inverse: "suit sa trace", nature: "poursuit", mots: /poursui|chasseur de primes|qui tient la liste/, metiers: ["mercenaire", "garde", "messager", "guide", "percepteur"], age: [24, 58], profil: ["eclaireur", "veteran"] },
  { id: "victime", saufPasses: ["lignee"], reserve: true, libelle: "attend réparation", inverse: "attend réparation", nature: "victime", mots: /victime|trahi|lese/, age: [18, 72] },
  { id: "chef", libelle: "lui donne ses ordres", inverse: "{son supérieur|sa supérieure}", nature: "commande", mots: /\bchef|superieur|patron/, metiers: ["contremaitre", "intendant", "marchand", "notaire"], rangs: ["aise", "notable", "modeste"], age: [32, 68] },
  { id: "parent", saufPasses: ["lignee", "temple", "rue", "exil"], saufMotivations: ["l-tombe"], libelle: "de la même famille", inverse: "{son frère|sa sœur}", nature: "famille", mots: /frere|soeur|cousin/, ecart: [-9, 9], parent: true },
  { id: "enfant", saufPasses: ["lignee", "temple", "rue", "ruine", "famine", "exil", "deux-peuples", "troupe", "fievre", "chasse", "routes"], saufMotivations: ["l-tombe", "n-famille"], reserve: true, libelle: "a été {élevé|élevée} sous son toit", inverse: "{l'enfant caché|l'enfant cachée}", nature: "famille", mots: /enfant/, age: [16, 24] },
  { id: "protege", saufPasses: ["lignee"], reserve: true, libelle: "se cache chez <lui|elle>", inverse: "{caché|cachée} sous son toit", nature: "protege", mots: /cache chez|protege|malade/, age: [16, 70], rangs: ["pauvre", "modeste"] },
  { id: "pere", reserve: true, saufPasses: ["lignee"], libelle: "son enfant", inverse: "son père", nature: "famille", ecart: [18, 35], parent: true },
  { id: "clan", saufPasses: ["exil"], libelle: "du même clan", inverse: "du même clan", nature: "famille" },
  { id: "erudit", reserve: true, libelle: "lui dictait ses livres", inverse: "l'érudit qui a disparu", nature: "connait" },
  { id: "servant", libelle: "sert l'office avec <lui|elle>", inverse: "sert l'office avec <lui|elle>", nature: "travaille-pour" },
  { id: "escorte", libelle: "lui sert d'escorte", inverse: "son escorte", nature: "emploie", mots: /escorte/,
    metiers: ["mercenaire", "garde", "debardeur", "bucheron"], rangs: ["pauvre", "modeste"], age: [18, 50], profil: ["malfrat", "malfrat"] },
  { id: "noctambule", libelle: "<le|la> croise toutes les nuits", inverse: "{le|la} croise toutes les nuits", nature: "connait", age: [18, 78] },
  { id: "habitue", libelle: "vient souvent <le|la> voir", inverse: "{un habitué|une habituée}", nature: "connait", mots: /habitue|voisin/, age: [18, 78] },
];

export const ROLES: Record<string, Role> = Object.fromEntries(LISTE.map((r) => [r.id, r]));

const simple = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/g, "oe").toLowerCase();

/** Rôle d'une case : celui que la règle a noté, sinon celui que son libellé laisse deviner. */
export function roleDeCase(c: Pick<CaseVide, "role" | "libelle" | "raison">): Role | undefined {
  if (c.role && ROLES[c.role]) return ROLES[c.role];
  return LISTE.find((r) => r.mots?.test(simple(c.libelle)));
}
