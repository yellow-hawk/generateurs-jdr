// Créatures du SRD 5.2.1 : les valeurs viennent de bestiaire-srd521.json (extrait et comparé sur deux transcriptions),
// les noms et les textes sont traduits ici. Attribution CC-BY-4.0 : voir CREDITS.md.
// Un texte cite les DD et les dés de la source : un test vérifie que chacun s'y trouve.
import type { BlocStats, Carac } from "../../core/pnj";
import { CARACS, modificateur, signe } from "../../core/pnj";
import { construireBloc, metres } from "../stats/bloc";
import { PROFILS } from "../stats/profils";
import brut from "./bestiaire-srd521.json";

export interface Capacite {
  cat: "t" | "a" | "b" | "r";
  nom: string;
  usage?: string;
  att?: { genre: "corps" | "distance" | "deux"; toucher: number; allonge: number | null; portee: number[] | null; degats: [number, string, string][] };
  /** Dés et DD cités par la source, pour le contrôle des textes traduits. */
  ref: string[];
}
interface Valeurs {
  ca: number; initiative: number; pv: number; des: string; vitesse: Record<string, number>; plane: boolean; caracs: number[];
  sauvegardes: Partial<Record<Carac, number>>; competences: Record<string, number>; taille: Taille; type: string; alignement: string;
  resistances: string[]; vulnerabilites: string[]; immunites: string[]; etats: string[]; sens: string[]; passive: number; langues: string[];
  equipement: string[]; fp: string; px: number; maitrise: number; capacites: Capacite[];
}
export const VALEURS = brut as unknown as Record<string, Valeurs>;

export type Taille = "TP" | "P" | "M" | "G" | "TG";
/** Où on croise la créature quand rien ne l'a amenée là. */
export type Terrain = "route" | "foret" | "lande" | "montagne" | "marais" | "bourg" | "souterrain" | "ruine";
/** Façon d'agir : elle commande le but, l'attitude et l'issue sans combat (scenes.ts). */
export type Conduite = "bande" | "culte" | "tribu" | "geant" | "mort-lent" | "mort-malin" | "affame" | "predateur" | "vermine" | "garde" | "gelee" | "fielon" | "dragon" | "embusque" | "guet" | "veilleur";

export interface Creature {
  id: string;
  /** Nom de la source, dans le SRD. */
  src: string;
  nom: string;
  pluriel: string;
  genre: "f" | "m";
  terrains: Terrain[];
  conduite: Conduite;
  /** Elle vit en groupe de cette taille au plus. */
  groupe: number;
  taille: Taille;
  fp: number;
  fpTexte: string;
  px: number;
  /** Se nourrit, boit, dort : faux pour les morts-vivants et les créatures fabriquées. */
  vivant: boolean;
  textes: Record<string, string>;
}

const M = "Avantage à son jet d'attaque si un allié valide est à 1,50 m de la cible.";
const FORME = "Se faufile par une fente de 2,5 cm sans ralentir.";
const SOLEIL = "En plein soleil : désavantage aux tests de caractéristique et aux jets d'attaque.";
const INCORPOREL = "Traverse créatures et objets comme un terrain difficile ; 5 (1d10) dégâts de force s'il finit son tour dans un objet.";
const NUEE = "Partage la case d'une autre créature et passe par toute ouverture assez large pour une seule de ses bêtes. Ne regagne pas de PV.";
const TERRE = "La cible tombe à terre";
/** Textes partagés par plusieurs créatures, par nom de la source. */
const COMMUNS: Record<string, string> = {
  "Pack Tactics": M, Amorphous: FORME, "Sunlight Sensitivity": SOLEIL, "Incorporeal Movement": INCORPOREL, Swarm: NUEE,
  "Spider Climb": "Grimpe partout, plafonds compris, sans test.",
  "Web Walker": "Les toiles ne le gênent pas ; il sent toute créature qui touche la même toile.",
  Amphibious: "Respire dans l'air et dans l'eau.",
  "Magic Resistance": "Avantage aux sauvegardes contre les sorts et les effets magiques.",
  "Immutable Form": "Ne peut pas changer de forme.",
  "Nimble Escape": "Se désengage ou se cache.",
  "Bloodied Fury": "Avantage aux jets d'attaque tant qu'il est à la moitié de ses PV ou moins.",
  "Undead Fortitude": "À 0 PV, sauvegarde de Constitution (DD 5 + dégâts reçus) sauf dégâts radiants ou coup critique : réussie, il reste à 1 PV.",
  "Hold Breath": "Retient son souffle 1 heure.",
  "Ice Walk": "Marche et grimpe sur la glace sans test ; glace et neige ne le ralentissent pas.",
  Abduct: "Déplacer une créature agrippée ne lui coûte rien.",
  Berserk: "À la moitié de ses PV ou moins, jette 1d6 au début de son tour : sur 6, il devient fou furieux et frappe le plus proche, jusqu'à sa destruction.",
  Split: "Réaction. À la moitié de ses PV ou moins, ou touché par la foudre ou une lame, s'il a 10 PV ou plus : se sépare en deux, une taille en dessous, PV partagés.",
};
/** Noms des capacités, traduits par le projet. */
export const NOMS: Record<string, string> = {
  Multiattack: "Attaques multiples", Bite: "Morsure", Bites: "Morsures", Rend: "Lacération", Claw: "Griffe", Claws: "Griffes", Slam: "Coup", Gore: "Coup de corne", Pseudopod: "Pseudopode",
  "Pack Tactics": "Tactique de meute", "Spider Climb": "Pattes d'araignée", "Magic Resistance": "Résistance à la magie", "Sunlight Sensitivity": "Sensibilité au soleil", Amorphous: "Amorphe",
  Swarm: "Nuée", Amphibious: "Amphibie", Javelin: "Javeline", "Nimble Escape": "Fuite agile", Shortbow: "Arc court", "Incorporeal Movement": "Déplacement incorporel", "Life Drain": "Drain de vie",
  "Immutable Form": "Forme immuable", "Web Walker": "Marche sur la toile", Sting: "Dard", "Fire Breath": "Souffle de feu", Spellcasting: "Sorts", Longsword: "Épée longue", Spear: "Lance", Dagger: "Dague",
  Scimitar: "Cimeterre", Longbow: "Arc long", Abduct: "Enlèvement", Morningstar: "Morgenstern", Regeneration: "Régénération", "Undead Fortitude": "Ténacité des morts", Berserk: "Folie furieuse",
  "Bloodied Fury": "Rage du blessé", "Bloodied Frenzy": "Rage du blessé", "Hold Breath": "Apnée", Reel: "Traction", "Corrosive Form": "Forme corrosive", Split: "Division", "Shape-Shift": "Changement de forme", Tentacle: "Tentacule",
  Tentacles: "Tentacules", Tail: "Queue", "Acid Breath": "Souffle d'acide", "Ice Walk": "Marche sur la glace", "Cold Breath": "Souffle de froid", Greataxe: "Grande hache", "Pact Blade": "Lame du pacte",
  "Spiritual Weapon": "Arme spirituelle", Warhammer: "Marteau de guerre", "Heavy Crossbow": "Arbalète lourde", "Shield Bash": "Coup de bouclier", Parry: "Parade", "Redirect Attack": "Bouclier vivant",
  "Aura of Authority": "Aura d'autorité", Greatsword: "Épée à deux mains", Grab: "Empoignade", "Light Hammer": "Marteau léger", "Quick Grapple": "Prise rapide", "Bone Bow": "Arc d'os", Rampage: "Carnage",
  "Bone Cudgel": "Gourdin d'os", Greatclub: "Massue", "Loathsome Limbs": "Membres vivaces", Charge: "Charge", Battleaxe: "Hache d'armes", "Tree Club": "Tronc d'arbre", "Trash Lob": "Jet d'ordures",
  "Abyssal Glaive": "Coutille abyssale", Shortsword: "Épée courte", Stench: "Puanteur", "Sunlight Weakness": "Faiblesse au soleil", "Draining Swipe": "Griffe d'ombre", "Shadow Stealth": "Fondu dans l'ombre",
  "Necrotic Sword": "Épée nécrotique", "Necrotic Bow": "Arc nécrotique", "Create Specter": "Lever un spectre", "Rotting Fist": "Poing putride", "Dreadful Glare": "Regard d'effroi", Ephemeral: "Éphémère",
  Illumination: "Lueur", Shock: "Décharge", "Consume Life": "Souffle volé", Vanish: "Disparition", "Swarm of Grasping Hands": "Mains agrippantes", "Vampire Weakness": "Faiblesses du vampire",
  Forbiddance: "Seuil interdit", "Running Water": "Eau courante", "Stake to the Heart": "Pieu dans le cœur", Sunlight: "Soleil", "Deathless Agility": "Agilité des morts", Slash: "Taille", Smother: "Étouffement",
  Flyby: "Vol rasant", "Aversion to Fire": "Peur du feu", "Lightning Absorption": "Absorption de la foudre", "Acid Absorption": "Absorption de l'acide", Hasten: "Hâte", "Force Bolt": "Trait de force", Slow: "Lenteur",
  Bound: "Lié à l'amulette", "Spell Storing": "Sort en réserve", Fist: "Poing", Protection: "Protection", Web: "Toile", "Standing Leap": "Bond", Swallow: "Gober", Tunneler: "Fouisseur", "Acid Spray": "Jet d'acide",
  "Petrifying Gaze": "Regard pétrifiant", "Deadly Leap": "Bond écrasant", Leap: "Saut", Crush: "Écrasement", "Darkness Aura": "Aura de ténèbres", "Web Strand": "Fil de toile", "Ooze Cube": "Cube de gelée",
  Transparent: "Transparent", Engulf: "Engloutir", "Dissolving Pseudopod": "Pseudopode dissolvant", Beak: "Bec", "Luring Song": "Chant envoûtant", Adhesive: "Adhésif (forme d'objet)", "Tentacle Slam": "Coup de masse",
  "Ethereal Sight": "Vision éthérée", "Ethereal Jaunt": "Saut éthéré", "Iron Scent": "Flair du fer", Antennae: "Antennes", "Destroy Metal": "Ronger le métal", "Reflexive Antennae": "Antennes réflexes",
  "Tail Spike": "Pointe de queue", "Multiple Heads": "Têtes multiples", "Reactive Heads": "Têtes aux aguets", "Light Sensitivity": "Sensibilité à la lumière", Attach: "Enveloppement", Moan: "Gémissement",
  Phantasms: "Images trompeuses", "Rotting Touch": "Toucher putride", "Coven Magic": "Magie du cercle", Mimicry: "Imitation", Invisibility: "Invisibilité", "Fetid Cloud": "Nuage fétide", Beard: "Barbe",
  "Infernal Glaive": "Coutille infernale", "Barbed Hide": "Peau barbelée", "Diabolical Restoration": "Retour aux Enfers", "Hurl Flame": "Jet de flammes", "Demonic Restoration": "Retour aux Abysses", Shred: "Déchirure",
  Spores: "Spores", "Stunning Screech": "Cri étourdissant", "Earth Glide": "Glissement dans la terre", "Siege Monster": "Monstre de siège", "Rock Launch": "Jet de pierre", "Death Burst": "Explosion finale", Touch: "Toucher",
  Evasion: "Esquive totale", "Cunning Action": "Ruse", "Light Crossbow": "Arbalète légère", "Stone Club": "Massue de pierre", Boulder: "Rocher", "Deflect Missile": "Détourner un projectile", "Frost Axe": "Hache de givre",
  "Great Bow": "Grand arc", "War Cry": "Cri de guerre", "Flame Sword": "Épée de flammes", "Hammer Throw": "Marteau lancé", "Boulder Toss": "Jet de rocher", "Hail of Bark": "Grêle d'écorce", "Animate Trees": "Animer les arbres",
  Ram: "Coup de bélier", "Snake Hair": "Chevelure de serpents", "Poison Ray": "Rayon empoisonné", "Treasure Sense": "Flair des trésors", Foreleg: "Patte avant", "Poison Burst": "Jet de poison", "Magic of the Spider Queen": "Magie de la Reine araignée",
  Chain: "Chaîne", "Conjure Infernal Chain": "Chaîne infernale", "Unnerving Gaze": "Regard troublant", "Petrifying Breath": "Souffle pétrifiant", Trample: "Piétinement", Rapier: "Rapière", Pistol: "Pistolet", Riposte: "Riposte",
  "Ignited Illumination": "Embrasement", Proboscis: "Trompe",
};

const C: Creature[] = [];
type Noms = [singulier: string, pluriel: string, genre?: "f" | "m"];
function ajouter(id: string, src: string, [nom, pluriel, genre = "m"]: Noms, terrains: string, conduite: Conduite, groupe: number, textes: Record<string, string> = {}): void {
  const v = VALEURS[src]!;
  const fpTexte = v.fp;
  C.push({
    id, src, nom, pluriel, genre, terrains: terrains.split(" ").filter(Boolean) as Terrain[], conduite, groupe, taille: v.taille, fp: lireFp(fpTexte), fpTexte, px: v.px,
    vivant: !/undead|construct|elemental/.test(v.type), textes,
  });
}
/** « 1/8 » donne 0,125. */
export const lireFp = (t: string): number => (t.includes("/") ? 1 / Number(t.split("/")[1]) : Number(t));

// Humanoïdes : les 15 profils des PNJ servent aussi de combattants.
const profil = (id: string, nom: Noms, terrains: string, conduite: Conduite, groupe: number) => {
  const p = PROFILS[id]!;
  C.push({ id, src: `profil:${id}`, nom: nom[0], pluriel: nom[1], genre: nom[2] ?? "m", terrains: terrains.split(" ") as Terrain[], conduite, groupe, taille: "M", fp: lireFp(p.fp), fpTexte: p.fp, px: p.px, vivant: true, textes: {} });
};
profil("bandit", ["bandit", "bandits"], "route foret lande bourg ruine", "bande", 12);
profil("malfrat", ["dur à cuire", "durs à cuire"], "route bourg", "bande", 6);
profil("capitaine", ["capitaine bandit", "capitaines bandits"], "route foret bourg ruine", "bande", 1);
profil("eclaireur", ["éclaireur", "éclaireurs"], "foret lande montagne", "bande", 4);
profil("espion", ["espion", "espions"], "bourg route", "bande", 2);
profil("garde", ["garde", "gardes"], "bourg route", "guet", 8);
profil("veteran", ["vétéran", "vétérans"], "bourg route", "bande", 2);
profil("chevalier", ["chevalier", "chevaliers"], "bourg route", "guet", 1);
profil("cultiste", ["cultiste", "cultistes"], "route bourg ruine souterrain", "culte", 10);
profil("mage", ["mage", "mages"], "ruine bourg", "culte", 1);

ajouter("berserker", "berserker", ["guerrier enragé", "guerriers enragés"], "lande montagne", "bande", 4, { "Bloodied Frenzy": "À la moitié de ses PV ou moins : avantage aux jets d'attaque et aux sauvegardes." });
ajouter("fanatique", "cultist-fanatic", ["fanatique", "fanatiques"], "route ruine souterrain", "culte", 3, {
  Spellcasting: "DD 12, +4 pour toucher. À volonté : lumière, thaumaturgie. 2/jour : injonction. 1/jour : immobilisation de personne.",
  "Spiritual Weapon": "Lance le sort Arme spirituelle.",
});
ajouter("chef-malfrat", "tough-boss", ["chef des gros bras", "chefs des gros bras"], "bourg route", "bande", 1, { Multiattack: "Deux attaques, au marteau ou à l'arbalète.", Warhammer: "La cible de taille G ou moins est repoussée de 3 m." });
ajouter("capitaine-garde", "guard-captain", ["capitaine de la garde", "capitaines de la garde"], "bourg route", "guet", 1, { Multiattack: "Deux attaques, à la javeline ou à l'épée." });
ajouter("gladiateur", "gladiator", ["gladiateur", "gladiateurs"], "bourg", "bande", 2, {
  Multiattack: "Trois attaques de lance. Un coup de bouclier peut en remplacer une.",
  "Shield Bash": "Sauvegarde de Force DD 15, une créature à 1,50 m. Échec : 9 (2d4 + 4) dégâts contondants, et à terre si elle est de taille M ou moins.",
  Parry: "Touché au corps à corps, arme en main : +3 à la CA contre cette attaque.",
});
ajouter("fantassin", "warrior-infantry", ["fantassin", "fantassins"], "route bourg", "bande", 10);

ajouter("assassin", "assassin", ["assassin", "assassins"], "bourg route ruine", "bande", 1, {
  Evasion: "Sauvegarde de Dextérité pour moitié des dégâts : aucun si réussie, la moitié si ratée. Pas s'il est neutralisé.", Multiattack: "Trois attaques, à l'épée courte ou à l'arbalète.",
  Shortsword: "La cible est empoisonnée jusqu'au début du prochain tour de l'assassin.", "Cunning Action": "Fonce, se désengage ou se cache.",
});
ajouter("capitaine-pirate", "pirate-captain", ["capitaine pirate", "capitaines pirates"], "bourg route", "bande", 1, {
  Multiattack: "Trois attaques, à la rapière ou au pistolet.", Rapier: "Avantage à sa prochaine attaque avant la fin du tour.", Riposte: "Touché au corps à corps, arme en main : +3 à la CA contre cette attaque. Si elle rate, une attaque de rapière en retour.",
});

ajouter("gobelin-larbin", "goblin-minion", ["gobelin larbin", "gobelins larbins"], "route foret lande montagne souterrain ruine", "tribu", 12);
const RUSE = "Avec l'avantage au jet d'attaque : 2 (1d4) dégâts de plus.";
ajouter("gobelin", "goblin-warrior", ["gobelin", "gobelins"], "route foret lande montagne souterrain ruine", "tribu", 10, { Scimitar: RUSE, Shortbow: RUSE });
ajouter("chef-gobelin", "goblin-boss", ["chef gobelin", "chefs gobelins"], "route foret lande montagne souterrain ruine", "tribu", 1, {
  Multiattack: "Deux attaques, au cimeterre ou à l'arc.", Scimitar: RUSE, Shortbow: RUSE,
  "Redirect Attack": "Visé par une créature qu'il voit : il échange sa place avec un allié de taille P ou M à 1,50 m, qui devient la cible.",
});
ajouter("hobgobelin", "hobgoblin-warrior", ["hobgobelin", "hobgobelins"], "lande montagne route ruine", "tribu", 8);
ajouter("capitaine-hobgobelin", "hobgoblin-captain", ["capitaine hobgobelin", "capitaines hobgobelins"], "lande montagne route ruine", "tribu", 1, {
  "Aura of Authority": "Lui et ses alliés à 3 m ont l'avantage aux jets d'attaque et aux sauvegardes, tant qu'il est valide.", Multiattack: "Deux attaques, à l'épée ou à l'arc.",
});
ajouter("gobelours", "bugbear-warrior", ["gobelours", "gobelours"], "foret montagne souterrain ruine", "tribu", 4, { Grab: "La cible de taille M ou moins est agrippée (évasion DD 12).", "Light Hammer": "Avantage si la cible est agrippée par lui." });
ajouter("gobelours-rodeur", "bugbear-stalker", ["gobelours rôdeur", "gobelours rôdeurs"], "foret montagne souterrain ruine", "tribu", 1, {
  Multiattack: "Deux attaques, à la javeline ou à la morgenstern.", "Quick Grapple": "Sauvegarde de Dextérité DD 13, une créature de taille M ou moins à 3 m. Échec : agrippée (évasion DD 13).",
});
ajouter("kobold", "kobold-warrior", ["kobold", "kobolds"], "montagne souterrain ruine", "tribu", 14);
ajouter("gnoll", "gnoll-warrior", ["gnoll", "gnolls"], "route lande foret", "tribu", 8, { Rampage: "Juste après avoir blessé une créature déjà à la moitié de ses PV : se déplace de la moitié de sa vitesse et fait une lacération." });
ajouter("grimlock", "grimlock", ["grimlock", "grimlocks"], "souterrain", "tribu", 8);

ajouter("ogre", "ogre", ["ogre", "ogres"], "route foret lande montagne marais", "geant", 3);
ajouter("troll", "troll", ["troll", "trolls"], "foret montagne marais souterrain", "geant", 2, {
  "Loathsome Limbs": "S'il finit un tour à la moitié de ses PV après 15 dégâts tranchants ou plus, un de ses membres tombe et se bat seul (Membre de troll du SRD). Un niveau d'épuisement par membre perdu, jusqu'à ce qu'il regagne des PV.",
  Regeneration: "15 PV au début de son tour, sauf s'il a subi de l'acide ou du feu depuis. Ne meurt que s'il commence son tour à 0 PV sans se régénérer.",
  Multiattack: "Trois lacérations.", Charge: "Avance de la moitié de sa vitesse droit sur un ennemi visible.",
});
ajouter("ettin", "ettin", ["ettin", "ettins"], "route lande montagne souterrain", "geant", 1, { Multiattack: "Une attaque à la hache et une à la morgenstern.", Battleaxe: `${TERRE} si elle est de taille G ou moins.`, Morningstar: "Désavantage au prochain jet d'attaque de la cible, avant la fin de son prochain tour." });
ajouter("geant-collines", "hill-giant", ["géant des collines", "géants des collines"], "route lande montagne", "geant", 2, { Multiattack: "Deux attaques, au tronc d'arbre ou au jet d'ordures.", "Tree Club": `${TERRE} si elle est de taille G ou moins.`, "Trash Lob": "La cible est empoisonnée jusqu'à la fin de son prochain tour." });
ajouter("geant-pierre", "stone-giant", ["géant de pierre", "géants de pierre"], "montagne souterrain lande", "geant", 2, {
  Multiattack: "Deux attaques, à la massue ou au rocher.", Boulder: `${TERRE} si elle est de taille G ou moins.`,
  "Deflect Missile": "Touché à distance par une attaque physique : 11 (1d10 + 6) dégâts de moins. À 0, il renvoie le coup : sauvegarde de Dextérité DD 17, une créature à 18 m, 11 (1d10 + 6) dégâts de force si ratée.",
});
ajouter("geant-givre", "frost-giant", ["géant du givre", "géants du givre"], "montagne", "geant", 2, {
  Multiattack: "Deux attaques, à la hache ou à l'arc.", "Great Bow": "La vitesse de la cible baisse de 3 m jusqu'à la fin de son prochain tour.",
  "War Cry": "Lui ou une créature qui l'entend : 16 (2d10 + 5) PV temporaires et avantage aux attaques jusqu'à son prochain tour.",
});
ajouter("geant-feu", "fire-giant", ["géant du feu", "géants du feu"], "montagne souterrain ruine", "geant", 2, {
  Multiattack: "Deux attaques, à l'épée ou au marteau lancé.", "Hammer Throw": "La cible est repoussée de 4,50 m, et a le désavantage à sa prochaine attaque avant la fin de son prochain tour.",
});
ajouter("minotaure", "minotaur-of-baphomet", ["minotaure", "minotaures"], "souterrain ruine", "geant", 1, { Gore: "Après 3 m ou plus en ligne droite, contre une cible de taille G ou moins : 10 (3d6) dégâts perforants de plus, et à terre." });

ajouter("squelette", "skeleton", ["squelette", "squelettes"], "ruine souterrain", "mort-lent", 12);
ajouter("squelette-minotaure", "minotaur-skeleton", ["squelette de minotaure", "squelettes de minotaures"], "ruine souterrain", "mort-lent", 2, { Gore: "Après 6 m ou plus en ligne droite, contre une cible de taille G ou moins : 9 (2d8) dégâts perforants de plus, et à terre." });
ajouter("zombie", "zombie", ["zombie", "zombies"], "ruine souterrain marais", "mort-lent", 12);
ajouter("zombie-ogre", "ogre-zombie", ["zombie d'ogre", "zombies d'ogres"], "ruine souterrain marais", "mort-lent", 2);
const PARALYSIE = "Sauvegarde de Constitution DD 10. Échec : paralysée jusqu'à la fin de son prochain tour.";
ajouter("goule", "ghoul", ["goule", "goules", "f"], "ruine souterrain marais", "affame", 8, { Multiattack: "Deux morsures.", Claw: `Sauf mort-vivant ou elfe : ${PARALYSIE}` });
ajouter("bleme", "ghast", ["blême", "blêmes"], "ruine souterrain", "affame", 2, { Stench: "Qui commence son tour à 1,50 m : sauvegarde de Constitution DD 10. Échec : empoisonné jusqu'à son prochain tour. Réussite : immunisé 24 heures.", Claw: `Sauf mort-vivant : ${PARALYSIE}` });
ajouter("ombre", "shadow", ["ombre", "ombres", "f"], "ruine souterrain", "mort-malin", 6, {
  "Sunlight Weakness": "En plein soleil : désavantage à tous ses d20.", "Draining Swipe": "La Force de la cible baisse de 1d4 ; à 0, elle meurt. Un humanoïde tué ainsi se relève en ombre 1d4 heures plus tard.", "Shadow Stealth": "Se cache, en lumière faible ou dans le noir.",
});
const MAX = "Le maximum de PV de la cible baisse d'autant.";
ajouter("spectre", "specter", ["spectre", "spectres"], "ruine souterrain", "mort-malin", 4, { "Life Drain": MAX });
ajouter("necrophage", "wight", ["nécrophage", "nécrophages"], "ruine souterrain", "mort-malin", 1, {
  Multiattack: "Deux attaques, à l'épée ou à l'arc. Un drain de vie peut en remplacer une.",
  "Life Drain": `Sauvegarde de Constitution DD 13, une créature à 1,50 m. Échec : 6 (1d8 + 2) dégâts nécrotiques. ${MAX} Un humanoïde tué ainsi se relève en zombie à ses ordres 24 heures plus tard (12 au plus).`,
});
ajouter("ame-en-peine", "wraith", ["âme en peine", "âmes en peine", "f"], "ruine souterrain", "mort-malin", 1, { "Life Drain": MAX, "Create Specter": "Un humanoïde mort depuis 1 minute au plus, à 3 m : son esprit se lève en spectre, à ses ordres (7 au plus)." });
ajouter("momie", "mummy", ["momie", "momies", "f"], "ruine souterrain", "mort-lent", 2, {
  Multiattack: "Deux poings putrides et un regard d'effroi.",
  "Rotting Fist": "La cible est maudite : elle ne regagne plus de PV, et son maximum baisse de 10 (3d6) toutes les 24 heures. Tuée ainsi, elle tombe en poussière.",
  "Dreadful Glare": "Sauvegarde de Sagesse DD 11, une créature à 18 m. Échec : effrayée jusqu'à la fin du prochain tour de la momie. Réussite : immunisée 24 heures.",
});
ajouter("feu-follet", "will-o-wisp", ["feu follet", "feux follets"], "marais ruine", "mort-malin", 3, {
  Ephemeral: "Ne peut rien porter.", Illumination: "Lumière vive à 6 m, faible 6 m plus loin.", "Consume Life": "Sauvegarde de Constitution DD 10, une créature vivante à 0 PV à 1,50 m. Échec : elle meurt, et il regagne 10 (3d6) PV.", Vanish: "Lui et sa lueur deviennent invisibles (concentration), jusqu'à son prochain jet d'attaque ou souffle volé.",
});
ajouter("mains", "swarm-of-crawling-claws", ["nuée de mains rampantes", "nuées de mains rampantes", "f"], "ruine souterrain", "mort-lent", 2, { "Swarm of Grasping Hands": "11 (2d8 + 2) si la nuée est à la moitié de ses PV ou moins. La cible de taille M ou moins tombe à terre." });
ajouter("vampirien", "vampire-spawn", ["rejeton de vampire", "rejetons de vampire"], "ruine bourg souterrain", "affame", 2, {
  "Vampire Weakness": "Seuil, eau courante, pieu et soleil (ci-dessous).", Forbiddance: "N'entre pas dans une maison sans y être invité.", "Running Water": "20 dégâts d'acide s'il finit son tour dans l'eau courante.",
  "Stake to the Heart": "Une arme perforante plantée dans le cœur quand il est neutralisé le détruit.", Sunlight: "20 dégâts radiants s'il commence son tour au soleil, et désavantage aux attaques et aux tests.",
  Multiattack: "Deux griffes et une morsure.", Claw: "La cible de taille M ou moins est agrippée (évasion DD 13).",
  Bite: "Sauvegarde de Constitution DD 14, une créature à 1,50 m consentante, agrippée, entravée ou neutralisée. Échec : 5 (1d4 + 3) dégâts perforants et 10 (3d6) nécrotiques ; son maximum de PV baisse des dégâts nécrotiques, et le vampire regagne autant.",
  "Deathless Agility": "Fonce ou se désengage.",
});

ajouter("armure", "animated-armor", ["armure animée", "armures animées", "f"], "ruine", "garde", 4, { Multiattack: "Deux coups." });
ajouter("epee-volante", "animated-flying-sword", ["épée volante", "épées volantes", "f"], "ruine", "garde", 6);
ajouter("tapis", "animated-rug-of-smothering", ["tapis étouffeur", "tapis étouffeurs"], "ruine", "garde", 1, { Smother: "Au lieu des dégâts, la cible de taille M ou moins peut être agrippée (évasion DD 13) : aveuglée, entravée, elle suffoque et subit 10 (2d6 + 3) dégâts au début de ses tours. Le tapis ne subit que la moitié des dégâts, elle subit le reste." });
ajouter("gargouille", "gargoyle", ["gargouille", "gargouilles", "f"], "ruine montagne", "garde", 4, { Flyby: "Pas d'attaque d'opportunité quand elle s'éloigne en volant.", Multiattack: "Deux griffes." });
ajouter("golem-chair", "flesh-golem", ["golem de chair", "golems de chair"], "ruine", "garde", 1, { "Aversion to Fire": "Brûlé, il a le désavantage aux attaques et aux tests jusqu'à la fin de son prochain tour.", Berserk: `${COMMUNS.Berserk!} Son créateur peut le calmer : Charisme (Persuasion) DD 15.`, "Lightning Absorption": "La foudre lui rend autant de PV qu'elle devait en ôter.", Multiattack: "Deux coups." });
ajouter("golem-argile", "clay-golem", ["golem d'argile", "golems d'argile"], "ruine", "garde", 1, { "Acid Absorption": "L'acide lui rend autant de PV qu'il devait en ôter.", Multiattack: "Deux coups, trois après une Hâte.", Slam: "Le maximum de PV de la cible baisse des dégâts d'acide.", Hasten: "Fonce et se désengage." });
ajouter("golem-pierre", "stone-golem", ["golem de pierre", "golems de pierre"], "ruine", "garde", 1, { Multiattack: "Deux attaques, au coup ou au trait de force.", Slow: "Lance le sort Lenteur (DD 17)." });
ajouter("gardien", "shield-guardian", ["gardien protecteur", "gardiens protecteurs"], "ruine", "garde", 1, {
  Bound: "Obéit au porteur de son amulette et le retrouve partout. À 18 m ou moins, il prend la moitié des dégâts du porteur.", Regeneration: "10 PV au début de son tour s'il a au moins 1 PV.", "Spell Storing": "Le porteur peut y ranger un sort de niveau 4 ou moins, que le gardien lancera une fois.", Multiattack: "Deux poings.", Protection: "Une attaque touche le porteur à 1,50 m : +5 à la CA du porteur jusqu'au prochain tour du gardien.",
});

ajouter("rat-geant", "giant-rat", ["rat géant", "rats géants"], "bourg souterrain ruine marais", "vermine", 10);
ajouter("nuee-rats", "swarm-of-rats", ["nuée de rats", "nuées de rats", "f"], "bourg souterrain ruine", "vermine", 4, { Bites: "2 (1d4) si la nuée est à la moitié de ses PV ou moins." });
ajouter("chauve-souris", "giant-bat", ["chauve-souris géante", "chauves-souris géantes", "f"], "foret montagne souterrain ruine", "vermine", 6);
ajouter("nuee-chauves", "swarm-of-bats", ["nuée de chauves-souris", "nuées de chauves-souris", "f"], "montagne souterrain ruine", "vermine", 4, { Bites: "2 (1d4) si la nuée est à la moitié de ses PV ou moins." });
ajouter("mille-pattes", "giant-centipede", ["mille-pattes géant", "mille-pattes géants"], "souterrain ruine foret", "vermine", 5, { Bite: "La cible est empoisonnée jusqu'au début du prochain tour du mille-pattes." });
ajouter("nuee-insectes", "swarm-of-insects", ["nuée d'insectes", "nuées d'insectes", "f"], "foret marais souterrain ruine", "vermine", 3, { Bites: "3 (1d4 + 1) si la nuée est à la moitié de ses PV ou moins.", "Spider Climb": "Si elle grimpe, elle grimpe partout, plafonds compris." });
ajouter("strige", "stirge", ["strige", "striges", "f"], "marais foret souterrain", "vermine", 10, { Proboscis: "Elle s'accroche : 5 (2d4) dégâts nécrotiques au début de ses tours. Une action la détache." });
ajouter("araignee-loup", "giant-wolf-spider", ["araignée-loup géante", "araignées-loups géantes", "f"], "foret lande souterrain", "predateur", 4);
ajouter("araignee", "giant-spider", ["araignée géante", "araignées géantes", "f"], "foret souterrain ruine", "predateur", 4, { Web: "Sauvegarde de Dextérité DD 13, une créature visible à 18 m. Échec : entravée jusqu'à la destruction de la toile (CA 10, 5 PV, craint le feu)." });
ajouter("loup", "wolf", ["loup", "loups"], "route foret lande montagne", "predateur", 8, { Bite: `${TERRE} si elle est de taille M ou moins.` });
ajouter("loup-sanguinaire", "dire-wolf", ["loup sanguinaire", "loups sanguinaires"], "route foret lande montagne", "predateur", 4, { Bite: `${TERRE} si elle est de taille G ou moins.` });
ajouter("worg", "worg", ["worg", "worgs"], "route foret lande montagne", "predateur", 5, { Bite: "Avantage à la prochaine attaque contre la cible, avant le prochain tour du worg." });
ajouter("ours-noir", "black-bear", ["ours noir", "ours noirs"], "foret montagne", "predateur", 2, { Multiattack: "Deux lacérations." });
ajouter("ours-brun", "brown-bear", ["ours brun", "ours bruns"], "foret montagne souterrain", "predateur", 2, { Multiattack: "Une morsure et une griffe.", Claw: `${TERRE} si elle est de taille G ou moins.` });
ajouter("sanglier", "boar", ["sanglier", "sangliers"], "foret lande", "predateur", 4, { Gore: "Après 6 m ou plus en ligne droite, contre une cible de taille M ou moins : 3 (1d6) dégâts de plus, et à terre." });
ajouter("sanglier-geant", "giant-boar", ["sanglier géant", "sangliers géants"], "foret lande", "predateur", 2, { Gore: "Après 6 m ou plus en ligne droite, contre une cible de taille G ou moins : 7 (2d6) dégâts de plus, et à terre." });
ajouter("hibours", "owlbear", ["ours-hibou", "ours-hiboux"], "foret souterrain", "predateur", 2, { Multiattack: "Deux lacérations." });
ajouter("grand-singe", "giant-ape", ["singe géant", "singes géants"], "foret montagne", "predateur", 2, {
  Multiattack: "Deux coups de poing.", "Boulder Toss": "Un point à 27 m, sphère de 1,50 m de rayon : sauvegarde de Dextérité DD 17. Échec : 24 (7d6) dégâts contondants, et à terre si la cible est de taille G ou moins. Réussite : la moitié.",
  Leap: "Saute jusqu'à 9 m pour 3 m de déplacement.",
});
ajouter("crocodile-geant", "giant-crocodile", ["crocodile géant", "crocodiles géants"], "marais", "predateur", 3, {
  Multiattack: "Une morsure et un coup de queue.", Bite: "La cible de taille G ou moins est agrippée (évasion DD 15) et entravée ; la queue ne peut pas la viser tant qu'elle l'est.", Tail: `${TERRE} si elle est de taille G ou moins.`,
});
ajouter("sylvanien", "treant", ["arbre éveillé", "arbres éveillés"], "foret", "veilleur", 2, {
  "Siege Monster": "Dégâts doublés contre les objets et les bâtiments.", Multiattack: "Deux coups.",
  "Animate Trees": "Anime jusqu'à deux arbres à 18 m : mêmes valeurs que lui, Intelligence et Charisme 1, sans parole ni cette action. Ils lui obéissent 1 jour, à 36 m de lui au plus.",
});
ajouter("chimere", "chimera", ["chimère", "chimères", "f"], "montagne lande ruine", "predateur", 1, {
  Multiattack: "Un coup de bélier, une morsure et une griffe. Le souffle de feu peut remplacer la griffe.", Bite: "18 (4d6 + 4) dégâts si elle avait l'avantage.", Ram: `${TERRE} si elle est de taille M ou moins.`,
  "Fire Breath": "Sauvegarde de Dextérité DD 15, cône de 4,50 m. Échec : 31 (7d8) dégâts de feu ; réussite : la moitié.",
});
ajouter("meduse", "medusa", ["méduse", "méduses", "f"], "ruine souterrain", "mort-malin", 1, {
  Multiattack: "Deux griffes et la chevelure, ou trois rayons.",
  "Petrifying Gaze": "Sauvegarde de Constitution DD 13, cône de 9 m (la méduse aussi si elle voit son reflet). Premier échec : entravé, et nouvelle sauvegarde à la fin de son tour. Second échec : pétrifié.",
});
ajouter("gorgone", "gorgon", ["taureau de fer", "taureaux de fer"], "lande ruine", "garde", 2, {
  Gore: "Après 6 m ou plus en ligne droite, contre une cible de taille G ou moins : à terre.", Trample: "Sauvegarde de Dextérité DD 16, une créature à terre à 1,50 m. Échec : 16 (2d10 + 5) dégâts contondants ; réussite : la moitié.",
  "Petrifying Breath": "Sauvegarde de Constitution DD 15, cône de 9 m. Premier échec : entravé, et nouvelle sauvegarde à la fin de son tour. Second échec : pétrifié.",
});
ajouter("xorn", "xorn", ["xorn", "xorns"], "souterrain montagne", "embusque", 2, {
  "Earth Glide": "Se déplace dans la terre et la roche brutes sans laisser de trace.", "Treasure Sense": "Sait où se trouvent métaux précieux et gemmes, à 18 m.", Multiattack: "Une morsure et trois griffes.", Charge: "Avance de sa vitesse droit sur un ennemi qu'il perçoit.",
});
ajouter("drider", "drider", ["drider", "driders"], "souterrain foret", "predateur", 1, {
  Multiattack: "Trois attaques, à la patte ou au jet de poison.", "Magic of the Spider Queen": "Lance Ténèbres, Lueurs féeriques ou Toile (DD 14).",
});
ajouter("crapaud", "giant-toad", ["crapaud géant", "crapauds géants"], "marais souterrain", "predateur", 3, {
  "Standing Leap": "Bondit à 6 m de long et 3 m de haut, sans élan.", Bite: "La cible de taille M ou moins est agrippée (évasion DD 12).",
  Swallow: "Avale une cible agrippée de taille M ou moins : aveuglée, entravée, 10 (3d6) dégâts d'acide à la fin des tours du crapaud. Une seule à la fois ; elle sort si le crapaud meurt.",
});
ajouter("crocodile", "crocodile", ["crocodile", "crocodiles"], "marais", "predateur", 3, { Bite: "La cible de taille M ou moins est agrippée (évasion DD 12), et entravée tant qu'elle l'est." });
ajouter("scorpion", "giant-scorpion", ["scorpion géant", "scorpions géants"], "lande souterrain ruine", "predateur", 2, { Multiattack: "Deux griffes et un dard.", Claw: "La cible de taille G ou moins est agrippée (évasion DD 13)." });
ajouter("ankheg", "ankheg", ["ankheg", "ankhegs"], "lande foret", "predateur", 2, { Tunneler: "Creuse la roche à la moitié de sa vitesse et laisse un tunnel de 3 m de large.", Bite: "La cible de taille G ou moins est agrippée (évasion DD 13).", "Acid Spray": "Sauvegarde de Dextérité DD 12, ligne de 9 m sur 1,50 m. Échec : 14 (4d6) dégâts d'acide ; réussite : la moitié." });
ajouter("basilic", "basilisk", ["basilic", "basilics"], "montagne souterrain ruine", "predateur", 1, { "Petrifying Gaze": "Sauvegarde de Constitution DD 12, cône de 9 m (le basilic aussi s'il voit son reflet). Premier échec : entravé, et nouvelle sauvegarde à la fin de son tour. Second échec : pétrifié." });
ajouter("bulette", "bulette", ["bulette", "bulettes", "f"], "lande montagne", "predateur", 1, { Multiattack: "Deux morsures.", "Deadly Leap": "Saute jusqu'à 4,50 m sur des créatures de taille G ou moins : sauvegarde de Dextérité DD 15. Échec : 19 (3d12) dégâts contondants et à terre ; réussite : la moitié, repoussée de 1,50 m.", Leap: "Saute jusqu'à 9 m pour 3 m de déplacement." });
ajouter("phase", "phase-spider", ["araignée éclipsante", "araignées éclipsantes", "f"], "foret souterrain ruine", "predateur", 2, { "Ethereal Sight": "Voit à 18 m dans le plan éthéré, et inversement.", Multiattack: "Deux morsures.", Bite: "Une cible tombée à 0 PV est stable, mais empoisonnée et paralysée 1 heure.", "Ethereal Jaunt": "Passe dans le plan éthéré, ou en revient." });
ajouter("ettercap", "ettercap", ["ettercap", "ettercaps"], "foret souterrain", "predateur", 2, {
  Multiattack: "Une morsure et une griffe.", Bite: "La cible est empoisonnée jusqu'au prochain tour de l'ettercap.", "Web Strand": "Sauvegarde de Dextérité DD 12, une créature de taille G ou moins à 9 m. Échec : entravée jusqu'à la destruction du fil (CA 10, 5 PV, craint le feu).", Reel: "Tire vers lui, de 7,50 m au plus, une créature prise dans son fil.",
});
ajouter("grick", "grick", ["grick", "gricks"], "souterrain", "embusque", 2, { Multiattack: "Une attaque de bec et une de tentacules.", Tentacles: "La cible de taille M ou moins est agrippée (évasion DD 12)." });
ajouter("harpie", "harpy", ["harpie", "harpies", "f"], "montagne lande ruine", "predateur", 4, {
  "Luring Song": "Concentration. Humanoïdes et géants à 90 m : sauvegarde de Sagesse DD 11. Échec : charmé, neutralisé, il marche vers elle par le plus court ; nouvelle sauvegarde à la fin de ses tours et avant un danger. Réussite : immunisé 24 heures.",
});
ajouter("mimique", "mimic", ["mimique", "mimiques", "f"], "ruine souterrain bourg", "embusque", 1, {
  Adhesive: "Qui la touche reste collé : agrippé (évasion DD 13, avec désavantage).", Bite: "12 (2d8 + 3) dégâts perforants au lieu de 7 si la cible est agrippée.", Pseudopod: "La cible de taille G ou moins est agrippée (évasion DD 13, avec désavantage).", "Shape-Shift": "Prend l'aspect d'un objet de taille P ou M, ou reprend sa forme.",
});
ajouter("otyugh", "otyugh", ["otyugh", "otyughs"], "souterrain marais", "embusque", 1, {
  Multiattack: "Une morsure et deux tentacules.", Bite: "La cible est empoisonnée. À la fin de chaque repos long, sauvegarde de Constitution DD 15. Échec : son maximum de PV baisse de 5 (1d10). Réussite : le poison passe.",
  Tentacle: "La cible de taille M ou moins est agrippée (évasion DD 13).", "Tentacle Slam": "Chaque créature qu'il agrippe : sauvegarde de Constitution DD 14. Échec : 16 (3d8 + 3) dégâts contondants, étourdie jusqu'à son prochain tour. Réussite : la moitié des dégâts.",
});
ajouter("roper", "roper", ["enlaceur", "enlaceurs"], "souterrain", "embusque", 1, { Multiattack: "Deux tentacules, une traction, puis deux morsures.", Tentacle: "Pas de dégâts : la cible est agrippée (évasion DD 14) et empoisonnée tant qu'elle l'est. Le tentacule se coupe (CA 20, 10 PV) et repousse.", Reel: "Tire vers lui, de 9 m au plus, chaque créature agrippée." });
ajouter("rouilleur", "rust-monster", ["monstre rouilleur", "monstres rouilleurs"], "souterrain ruine", "predateur", 2, {
  "Iron Scent": "Sent le fer à 9 m.", Multiattack: "Une morsure et deux fois les antennes.", Antennae: "Un objet de métal non magique porté à 1,50 m : sauvegarde de Dextérité DD 11. Échec : −1 à la CA (armure) ou aux attaques (arme). Détruit à CA 10, ou à −5. Le sort Réparation annule le malus.",
  "Destroy Metal": "Ronge un cube de 30 cm d'un objet de métal que personne ne tient.", "Reflexive Antennae": "Touché : il utilise ses antennes.",
});
ajouter("manticore", "manticore", ["manticore", "manticores", "f"], "route montagne lande", "dragon", 1, { Multiattack: "Trois attaques, en lacération ou à la pointe de queue." });
ajouter("vouivre", "wyvern", ["vouivre", "vouivres", "f"], "route montagne lande", "predateur", 1, { Multiattack: "Une morsure et un dard.", Sting: "La cible est empoisonnée jusqu'au prochain tour de la vouivre." });
ajouter("hydre", "hydra", ["hydre", "hydres", "f"], "marais souterrain", "predateur", 1, {
  "Multiple Heads": "Cinq têtes. 25 dégâts ou plus en un tour en tuent une ; sans tête, elle meurt. À la fin de son tour, deux têtes repoussent par tête perdue (et 20 PV), sauf si elle a subi du feu.", "Reactive Heads": "Une réaction de plus par tête au-delà de la première, pour les attaques d'opportunité.", Multiattack: "Autant de morsures que de têtes.",
});
ajouter("manteleur", "cloaker", ["manteleur", "manteleurs"], "souterrain", "embusque", 1, {
  "Light Sensitivity": "En lumière vive : désavantage aux jets d'attaque.", Multiattack: "Un enveloppement et deux coups de queue.",
  Attach: "S'accroche à une cible de taille G ou moins : elle est aveuglée, et subit la moitié des dégâts faits au manteleur. Force (Athlétisme) DD 14, en une action, pour le détacher.",
  Moan: "Chaque créature à 18 m : sauvegarde de Sagesse DD 13. Échec : effrayée jusqu'à la fin de son prochain tour. Réussite : immunisée 24 heures.", Phantasms: "Lance Image miroir ; le sort cesse en lumière vive.",
});
ajouter("sombre-mante", "darkmantle", ["mante obscure", "mantes obscures", "f"], "souterrain", "embusque", 5, {
  Crush: "Elle s'accroche. Avec l'avantage, contre une cible de taille M ou moins : elle lui couvre la tête (aveuglée, suffoque). Force (Athlétisme) DD 13, en une action, pour la détacher.", "Darkness Aura": "Ténèbres magiques à 4,50 m autour d'elle (concentration, 10 minutes). La vision dans le noir n'y voit rien.",
});

ajouter("cube", "gelatinous-cube", ["cube gélatineux", "cubes gélatineux"], "souterrain ruine", "gelee", 1, {
  "Ooze Cube": "Occupe tout son espace. Y entrer, c'est se faire engloutir, avec désavantage. En sortir quelqu'un : Force (Athlétisme) DD 12, et 10 (3d6) dégâts d'acide.", Transparent: "Immobile, il faut Sagesse (Perception) DD 15 pour le voir.",
  Engulf: "Avance sur les créatures de taille G ou moins : sauvegarde de Dextérité DD 12. Échec : 10 (3d6) dégâts d'acide, engloutie (entravée, suffoque, mêmes dégâts à chaque tour du cube ; Athlétisme DD 12 pour sortir). Réussite : la moitié.",
});
const CORRODE = "L'armure non magique de la cible perd 1 en CA (détruite à CA 10). Le sort Réparation la remet.";
ajouter("vase-grise", "gray-ooze", ["vase grise", "vases grises", "f"], "souterrain ruine", "gelee", 3, { "Corrosive Form": "Les munitions non magiques sont détruites ; une arme non magique qui la blesse prend −1 aux attaques (détruite à −5). Ronge 5 cm de bois ou de métal par round.", Pseudopod: CORRODE });
ajouter("gelee-ocre", "ochre-jelly", ["gelée ocre", "gelées ocre", "f"], "souterrain ruine", "gelee", 1);
ajouter("poudding", "black-pudding", ["pouding noir", "poudings noirs"], "souterrain ruine", "gelee", 1, { "Corrosive Form": "Qui le frappe au corps à corps subit 4 (1d8) dégâts d'acide. Munitions détruites, et −1 aux attaques de l'arme non magique qui le blesse (détruite à −5).", "Dissolving Pseudopod": CORRODE });
ajouter("champignon", "violet-fungus", ["moisissure violette", "moisissures violettes", "f"], "souterrain", "gelee", 5, { Multiattack: "Deux touchers putrides." });

ajouter("diablotin", "imp", ["diablotin", "diablotins"], "ruine bourg", "fielon", 2, { Invisibility: "Devient invisible (sort Invisibilité).", "Shape-Shift": "Prend l'aspect d'un rat, d'un corbeau ou d'une araignée." });
ajouter("dretch", "dretch", ["dretch", "dretchs"], "ruine souterrain", "fielon", 6, { "Fetid Cloud": "Chaque créature à 3 m : sauvegarde de Constitution DD 11. Échec : empoisonnée jusqu'à la fin de son prochain tour, avec une action ou une action bonus, pas les deux, et sans réaction." });
ajouter("molosse", "hell-hound", ["molosse infernal", "molosses infernaux"], "ruine souterrain", "predateur", 3, { Multiattack: "Deux morsures.", "Fire Breath": "Sauvegarde de Dextérité DD 12, cône de 4,50 m. Échec : 17 (5d6) dégâts de feu ; réussite : la moitié." });
ajouter("diable-barbu", "bearded-devil", ["diable barbu", "diables barbus"], "ruine souterrain", "fielon", 2, { Multiattack: "Une barbe et une coutille.", Beard: "La cible est empoisonnée jusqu'au prochain tour du diable, et ne regagne pas de PV.", "Infernal Glaive": "Sauvegarde de Constitution DD 12. Échec : plaie infernale, 5 (1d10) PV perdus au début de ses tours, 1 minute, ou jusqu'à un soin ou un test de Médecine DD 12." });
ajouter("diable-barbele", "barbed-devil", ["diable barbelé", "diables barbelés"], "ruine souterrain", "fielon", 1, { "Barbed Hide": "5 (1d10) dégâts perforants, au début de ses tours, à qui l'agrippe ou est agrippé.", "Diabolical Restoration": "Tué hors des Enfers, il y renaît aussitôt.", Multiattack: "Des griffes et une queue, ou deux jets de flammes.", Claws: "La cible de taille G ou moins est agrippée (évasion DD 13).", "Hurl Flame": "Met le feu aux objets que personne ne porte." });
ajouter("diable-chaines", "chain-devil", ["diable à chaînes", "diables à chaînes"], "ruine souterrain", "fielon", 1, {
  "Diabolical Restoration": "Tué hors des Enfers, il renaît aussitôt aux Enfers.", Multiattack: "Deux chaînes, puis une chaîne infernale.", Chain: "La cible de taille G ou moins est agrippée (évasion DD 14) et entravée. Deux chaînes, une cible chacune.",
  "Conjure Infernal Chain": "Sauvegarde de Dextérité DD 15, une créature visible à 18 m. Échec : 9 (2d4 + 4) dégâts de feu, entravée jusqu'à la fin du prochain tour du diable, et tirée de 9 m vers lui si elle est de taille G ou moins.",
  "Unnerving Gaze": "Une créature commence son tour à 9 m et le voit : sauvegarde de Sagesse DD 15. Échec : effrayée jusqu'à la fin de son tour. Réussite : immunisée 24 heures.",
});
ajouter("vrock", "vrock", ["vrock", "vrocks"], "ruine souterrain", "fielon", 1, {
  "Demonic Restoration": "Tué hors des Abysses, il y renaît aussitôt.", Multiattack: "Deux déchirures.", Spores: "Chaque créature à 6 m : sauvegarde de Constitution DD 15. Échec : empoisonnée, 5 (1d10) dégâts au début de ses tours ; nouvelle sauvegarde à la fin de chacun. Eau bénite : l'effet cesse.",
  "Stunning Screech": "Chaque créature à 6 m, sauf démons : sauvegarde de Constitution DD 15. Échec : 10 (3d6) dégâts de tonnerre, étourdie jusqu'à la fin du prochain tour du vrock.",
});
ajouter("guenaude", "green-hag", ["guenaude verte", "guenaudes vertes", "f"], "foret marais", "mort-malin", 1, {
  "Coven Magic": "À 9 m de deux autres guenaudes : un sort de cercle par repos long (augure, scrutation…), DD 11.", Mimicry: "Imite cris et voix. Sagesse (Perspicacité) DD 14 pour s'en rendre compte.", Multiattack: "Deux griffes.",
  Spellcasting: "DD 12, +4 pour toucher. À volonté : lumières dansantes, déguisement, invisibilité, illusion mineure, rayon empoisonné.",
});

const souffle = (sauv: string, dd: number, zone: string, moy: number, des: string, type: string) => `Sauvegarde de ${sauv} DD ${dd}, ${zone}. Échec : ${moy} (${des}) dégâts ${type} ; réussite : la moitié.`;
ajouter("dragonnet-noir", "black-dragon-wyrmling", ["dragonnet noir", "dragonnets noirs"], "marais souterrain ruine", "dragon", 1, { Multiattack: "Deux lacérations.", "Acid Breath": souffle("Dextérité", 11, "ligne de 4,50 m", 22, "5d8", "d'acide") });
ajouter("dragonnet-blanc", "white-dragon-wyrmling", ["dragonnet blanc", "dragonnets blancs"], "montagne souterrain", "dragon", 1, { Multiattack: "Deux lacérations.", "Cold Breath": souffle("Constitution", 12, "cône de 4,50 m", 22, "5d8", "de froid") });
ajouter("dragonnet-rouge", "red-dragon-wyrmling", ["dragonnet rouge", "dragonnets rouges"], "montagne souterrain", "dragon", 1, { Multiattack: "Deux lacérations.", "Fire Breath": souffle("Dextérité", 13, "cône de 4,50 m", 24, "7d6", "de feu") });
ajouter("dragon-blanc", "young-white-dragon", ["jeune dragon blanc", "jeunes dragons blancs"], "montagne souterrain", "dragon", 1, { Multiattack: "Trois lacérations.", "Cold Breath": souffle("Constitution", 15, "cône de 9 m", 40, "9d8", "de froid") });
ajouter("dragon-noir", "young-black-dragon", ["jeune dragon noir", "jeunes dragons noirs"], "marais souterrain ruine", "dragon", 1, { Multiattack: "Trois lacérations.", "Acid Breath": souffle("Dextérité", 14, "ligne de 9 m", 49, "14d6", "d'acide") });
ajouter("dragon-rouge", "young-red-dragon", ["jeune dragon rouge", "jeunes dragons rouges"], "montagne souterrain", "dragon", 1, { Multiattack: "Trois lacérations.", "Fire Breath": souffle("Dextérité", 17, "cône de 9 m", 56, "16d6", "de feu") });
ajouter("elementaire-terre", "earth-elemental", ["élémentaire de terre", "élémentaires de terre"], "montagne souterrain", "garde", 1, { "Earth Glide": "Se déplace dans la terre et la roche brutes sans laisser de trace.", "Siege Monster": "Dégâts doublés contre les objets et les bâtiments.", Multiattack: "Deux attaques, au coup ou au jet de pierre.", "Rock Launch": `${TERRE} si elle est de taille G ou moins.` });
ajouter("magmin", "magmin", ["magmin", "magmins"], "souterrain", "vermine", 6, { "Death Burst": "Explose en mourant, à 3 m : sauvegarde de Dextérité DD 11. Échec : 7 (2d6) dégâts de feu ; réussite : la moitié.", Touch: "Met le feu à la cible, ou à un objet que personne ne porte.", "Ignited Illumination": "S'allume ou s'éteint. Allumé : lumière vive à 3 m, faible 3 m plus loin." });

export const CREATURES: readonly Creature[] = C;
export const CREATURE: Record<string, Creature> = Object.fromEntries(C.map((c) => [c.id, c]));

const TYPES: Record<string, string> = {
  aberration: "Aberration", beast: "Bête", construct: "Créature artificielle", dragon: "Dragon", elemental: "Élémentaire", fey: "Fée", fiend: "Fiélon", giant: "Géant", humanoid: "Humanoïde", monstrosity: "Monstruosité",
  ooze: "Vase", plant: "Plante", undead: "Mort-vivant", "swarm of tiny beasts": "Nuée de bêtes", "swarm of tiny undead": "Nuée de morts-vivants",
};
const des = (t: string) => t.replace(/[+-]/, (s) => ` ${s === "-" ? "−" : "+"} `);

/** Texte français d'une capacité, sans son nom. */
export function texteCapacite(c: Creature, k: Capacite): string {
  const suite = c.textes[k.nom] ?? COMMUNS[k.nom];
  if (!k.att) {
    if (!suite) throw new Error(`Texte manquant : ${c.id} / ${k.nom}`);
    return suite;
  }
  const { genre, toucher, allonge, portee, degats } = k.att;
  const p = portee ? `portée ${portee.map(metres).join("/")} m` : "";
  const ou = genre === "corps" ? `allonge ${metres(allonge!)} m` : genre === "distance" ? p : `allonge ${metres(allonge!)} m ou ${p}`;
  const quoi = { corps: "Au corps à corps", distance: "À distance", deux: "Au corps à corps ou à distance" }[genre];
  const d = degats.map(([m, x, t]) => `${m}${x ? ` (${des(x)})` : ""} dégât${m > 1 ? "s" : ""} ${m > 1 ? t : t.replace(/s$/, "")}`).join(", plus ");
  return `${quoi} : ${signe(toucher)}, ${ou}. Touché${d ? ` : ${d}` : ""}.${suite ? ` ${suite}` : ""}`;
}

/** Bloc de stats complet, au même format que les PNJ. */
export function blocCreature(id: string): BlocStats {
  const c = CREATURE[id];
  if (!c) throw new Error(`Créature inconnue : ${id}`);
  if (c.src.startsWith("profil:")) return construireBloc({ profil: c.id, peuple: "humain", genre: "m", alignement: "neutre" });
  const v = VALEURS[c.src]!;
  const [, nombre, faces, bonus] = /^(\d+)d(\d+)([+-]\d+)?$/.exec(v.des)!;
  const caracs = Object.fromEntries(CARACS.map((k, i) => [k, v.caracs[i]!])) as BlocStats["caracs"];
  const lignes = (cat: Capacite["cat"]) => v.capacites.filter((k) => k.cat === cat).map((k) => ({ nom: `${NOMS[k.nom]}${k.usage ? ` (${k.usage})` : ""}`, texte: texteCapacite(c, k) }));
  const { marche = 0, escalade, ...autres } = v.vitesse;
  const vitesses = Object.entries(autres).map(([k, n]) => `${k} ${metres(n)} m${k === "vol" && v.plane ? " (stationnaire)" : ""}`);
  return {
    version: 2,
    profil: c.nom,
    nature: `${TYPES[v.type]} de taille ${v.taille}, ${v.alignement}`,
    ca: { valeur: v.ca },
    initiative: v.initiative,
    pv: { moyenne: v.pv, des: { nombre: Number(nombre), faces: Number(faces), bonus: Number(bonus ?? 0) } },
    vitesse: marche,
    ...(escalade ? { escalade } : {}),
    ...(vitesses.length ? { vitesses } : {}),
    caracs,
    sauvegardes: Object.fromEntries(CARACS.map((k) => [k, v.sauvegardes[k] ?? modificateur(caracs[k])])) as BlocStats["sauvegardes"],
    maitrise: v.maitrise,
    competences: Object.entries(v.competences).map(([nom, b]) => ({ nom, bonus: b })),
    equipement: v.equipement,
    immunites: [...v.immunites.map((x) => `dégâts ${x}`), ...v.etats],
    ...(v.resistances.length ? { resistances: v.resistances } : {}),
    ...(v.vulnerabilites.length ? { vulnerabilites: v.vulnerabilites } : {}),
    sens: v.sens,
    perceptionPassive: v.passive,
    langues: v.langues,
    fp: v.fp,
    px: v.px,
    traits: lignes("t"),
    actions: lignes("a"),
    actionsBonus: lignes("b"),
    reactions: lignes("r"),
  };
}

const NOMBRES = ["", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize"];
/** « trois kobolds », « une goule ». */
export function compter(id: string, n: number): string {
  const c = CREATURE[id]!;
  if (n === 1) return `${c.genre === "f" ? "une" : "un"} ${c.nom}`;
  return `${NOMBRES[n] ?? n} ${c.pluriel}`;
}
