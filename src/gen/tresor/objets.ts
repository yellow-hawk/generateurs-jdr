// Objets magiques du SRD 5.2.1 (une sélection), noms et effets résumés en français par le projet. CC-BY-4.0, voir CREDITS.md.
// Prix : valeur par rareté, la moitié pour ce qui se consomme (sauf la potion de soins, 50 po).

export const RARETES = ["commun", "peu-commun", "rare"] as const;
export type Rarete = (typeof RARETES)[number];
export const LIBELLE_RARETE: Record<Rarete, string> = { commun: "commun", "peu-commun": "peu commun", rare: "rare" };
const VALEUR: Record<Rarete, number> = { commun: 100, "peu-commun": 400, rare: 4000 };

/** Milieu d'où il vient le plus volontiers : il sert à rendre la provenance crédible. */
export type Style = "nain" | "noble" | "temple" | "marchand" | "soldat" | "brigand" | "mage" | "sauvage" | "mine";

export interface ObjetMagique {
  id: string;
  /** Nom dans la source. */
  src: string;
  nom: string;
  rarete: Rarete;
  /** Demande un lien (« harmonisation »). */
  lien: boolean;
  /** Se consomme : moitié prix. */
  usage: boolean;
  effet: string;
  styles: Style[];
  prix: number;
}
const L: ObjetMagique[] = [];
const o = (src: string, nom: string, rarete: Rarete, styles: string, effet: string, plus: { lien?: boolean; usage?: boolean; prix?: number; id?: string } = {}) =>
  L.push({ id: plus.id ?? src, src, nom, rarete, lien: !!plus.lien, usage: !!plus.usage, effet, styles: styles.split(" ") as Style[], prix: plus.prix ?? VALEUR[rarete] / (plus.usage ? 2 : 1) });
const U = { usage: true };
const H = { lien: true };
const PC = "peu-commun";

o("potions-of-healing", "Potion de soins", "commun", "temple marchand soldat brigand", "Rend 2d4 + 2 PV", { usage: true, prix: 50, id: "potion-soins" });
o("potion-of-climbing", "Potion d'escalade", "commun", "brigand marchand mine", "1 heure : vitesse d'escalade égale à la vitesse, avantage pour grimper", U);
o("potions-of-healing", "Potion de grands soins", PC, "temple marchand soldat", "Rend 4d4 + 4 PV", { usage: true, id: "potion-grands-soins" });
o("potion-of-animal-friendship", "Potion d'amitié animale", PC, "sauvage marchand", "Lance Amitié avec les animaux au niveau 3 (DD 13)", U);
o("potion-of-growth", "Potion de croissance", PC, "mage marchand", "10 minutes : agrandi, comme par le sort", U);
o("potion-of-resistance", "Potion de résistance", PC, "marchand soldat temple mage", "1 heure : résistance à un type de dégâts, au choix du MJ", U);
o("potion-of-water-breathing", "Potion de respiration aquatique", PC, "marchand brigand", "24 heures : respire sous l'eau", U);
o("potion-of-poison", "Potion de poison", PC, "brigand noble", "Ressemble à une potion de soins : 4d6 dégâts de poison, Constitution DD 13 ou empoisonné 1 heure", U);
o("oil-of-slipperiness", "Huile glissante", PC, "brigand mage", "8 heures : Liberté de mouvement. Ou versée au sol, un carré de 3 m glissant", U);
o("dust-of-disappearance", "Poudre de disparition", PC, "brigand mage", "Tous, à 3 m : invisibles 2d4 minutes", U);
o("dust-of-dryness", "Poudre sèche", PC, "mage mine", "Une pincée change un cube d'eau de 4,50 m en une bille", U);
o("bag-of-holding", "Sac sans fond", PC, "marchand brigand mage", "Contient 250 kg, et pèse toujours 2,5 kg");
o("boots-of-elvenkind", "Bottes elfiques", PC, "brigand noble", "Pas silencieux, avantage en Discrétion");
o("boots-of-striding-and-springing", "Bottes de marche et de saut", PC, "soldat brigand", "Vitesse de 9 m au moins, et un saut de 9 m par tour", H);
o("boots-of-the-winterlands", "Bottes du Grand Nord", PC, "sauvage soldat", "Résistance au froid ; glace et neige ne ralentissent plus", H);
o("bracers-of-archery", "Brassards d'archer", PC, "soldat sauvage", "Maîtrise des arcs, +2 aux dégâts avec eux", H);
o("brooch-of-shielding", "Broche de protection", PC, "noble mage", "Résistance à la force, immunité au Projectile magique", H);
o("cloak-of-elvenkind", "Cape elfique", PC, "brigand noble", "Désavantage pour vous voir, avantage en Discrétion", H);
o("cloak-of-protection", "Cape de protection", PC, "noble soldat temple", "+1 à la CA et aux sauvegardes", H);
o("decanter-of-endless-water", "Carafe intarissable", PC, "temple marchand mine", "Verse de l'eau douce ou salée à volonté, d'un filet à un jet");
o("eversmoking-bottle", "Bouteille fumigène", PC, "brigand mage", "Ouverte, une fumée épaisse remplit 18 m autour d'elle");
o("eyes-of-the-eagle", "Yeux de l'aigle", PC, "soldat noble", "Avantage en Perception avec la vue, détails visibles de très loin");
o("gauntlets-of-ogre-power", "Gantelets d'ogre", PC, "soldat nain", "Force de 19", H);
o("gloves-of-swimming-and-climbing", "Gants de nage et d'escalade", PC, "brigand mine", "Vitesses de nage et d'escalade, +5 en Athlétisme pour nager ou grimper", H);
o("goggles-of-night", "Lunettes de nuit", PC, "brigand mine", "Vision dans le noir à 18 m");
o("hat-of-disguise", "Chapeau de déguisement", PC, "brigand noble", "Lance Déguisement à volonté", H);
o("headband-of-intellect", "Bandeau d'intelligence", PC, "mage noble", "Intelligence de 19", H);
o("helm-of-comprehending-languages", "Heaume de compréhension", PC, "marchand mage", "Lance Compréhension des langues à volonté");
o("immovable-rod", "Bâton immuable", PC, "mage mine nain", "Un bouton le fige en l'air ; il porte 4 tonnes");
o("javelin-of-lightning", "Javeline de foudre", PC, "soldat temple", "Se change en éclair une fois par jour, sur 36 m");
o("lantern-of-revealing", "Lanterne de révélation", PC, "temple mine brigand", "Sa lumière vive (9 m) montre ce qui est invisible");
o("necklace-of-adaptation", "Collier d'adaptation", PC, "mine mage", "Respire partout, avantage contre le poison", H);
o("pearl-of-power", "Perle de pouvoir", PC, "mage temple", "Une fois par jour : rend un emplacement de sort de niveau 3 ou moins", H);
o("periapt-of-health", "Médaillon de santé", PC, "temple noble", "Une fois par jour : 2d4 + 2 PV ; avantage contre le poison", H);
o("periapt-of-wound-closure", "Médaillon cicatrisant", PC, "temple soldat", "Un jet contre la mort de 9 ou moins devient 10 ; dés de vie doublés", H);
o("ring-of-jumping", "Anneau de saut", PC, "brigand noble", "Lance Saut sur soi à volonté", H);
o("ring-of-swimming", "Anneau de nage", PC, "marchand brigand", "Vitesse de nage de 12 m");
o("ring-of-warmth", "Anneau de chaleur", PC, "sauvage nain", "Réduit les dégâts de froid de 2d8", H);
o("ring-of-water-walking", "Anneau de marche sur l'eau", PC, "temple marchand", "Lance Marche sur l'eau, sur soi");
o("rope-of-climbing", "Corde d'escalade", PC, "brigand mine", "18 m, porte 1,5 tonne, grimpe et se noue sur ordre");
o("shield-1", "Bouclier +1", PC, "soldat noble nain", "+1 à la CA, en plus du bouclier");
o("slippers-of-spider-climbing", "Chaussons d'araignée", PC, "brigand mage", "Marche sur les murs et les plafonds, mains libres", H);
o("stone-of-good-luck-(luckstone)", "Pierre porte-bonheur", PC, "sauvage marchand", "+1 aux tests de caractéristique et aux sauvegardes", { ...H, id: "pierre-chance" });
o("wand-of-magic-detection", "Baguette de détection", PC, "mage temple", "3 charges : Détection de la magie");
o("wand-of-magic-missiles", "Baguette de projectiles magiques", PC, "mage", "7 charges : Projectile magique, un niveau de plus par charge ajoutée");
o("wand-of-secrets", "Baguette des secrets", PC, "mage brigand", "3 charges : montre le piège ou la porte secrète le plus proche, à 18 m");
o("weapon-1", "Arme +1", PC, "soldat nain noble brigand", "+1 à l'attaque et aux dégâts");
o("weapon-of-warning", "Arme d'alerte", PC, "soldat", "Vous et vos alliés à 9 m : réveillés au combat, avantage à l'initiative", H);
o("adamantine-armor", "Armure d'adamantium", PC, "nain soldat", "Un coup critique contre vous devient un coup normal");
o("mithral-armor", "Armure de mithral", PC, "nain noble", "Se porte sous les habits, sans désavantage en Discrétion");

o("potion-of-invisibility", "Potion d'invisibilité", "rare", "brigand mage", "1 heure : invisible, jusqu'à une attaque ou un sort", U);
o("armor-1", "Armure +1", "rare", "soldat nain noble", "+1 à la CA");
o("amulet-of-health", "Amulette de santé", "rare", "temple noble", "Constitution de 19", H);
o("belt-of-dwarvenkind", "Ceinture naine", "rare", "nain", "Parle nain, Constitution +2 (20 au plus), avantage pour convaincre les nains", H);
o("boots-of-speed", "Bottes de vitesse", "rare", "brigand noble", "10 minutes par jour : vitesse doublée, désavantage aux attaques d'opportunité contre vous", H);
o("bracers-of-defense", "Brassards de défense", "rare", "mage temple", "+2 à la CA, sans armure ni bouclier", H);
o("cloak-of-the-bat", "Cape de la chauve-souris", "rare", "brigand sauvage", "Avantage en Discrétion ; vole à 12 m dans l'ombre", H);
o("dagger-of-venom", "Dague venimeuse", "rare", "brigand", "+1. Une fois par jour, poison : Constitution DD 15 ou 2d10 dégâts et empoisonné 1 minute");
o("flame-tongue", "Langue de feu", "rare", "soldat nain noble", "Sur un mot, la lame brûle : 2d6 dégâts de feu de plus", H);
o("mace-of-disruption", "Masse de destruction", "rare", "temple", "2d6 dégâts radiants de plus aux morts-vivants et fiélons ; les affaiblis peuvent être détruits (Sagesse DD 15)", H);
o("ring-of-protection", "Anneau de protection", "rare", "noble temple mage", "+1 à la CA et aux sauvegardes", H);
o("ring-of-evasion", "Anneau d'esquive", "rare", "brigand noble", "3 charges : une sauvegarde de Dextérité ratée devient réussie", H);
o("ring-of-feather-falling", "Anneau de chute ralentie", "rare", "mage noble", "Aucun dégât de chute", H);
o("sun-blade", "Lame du soleil", "rare", "temple", "Une poignée d'où sort une épée de lumière : +2, dégâts radiants, plus forts contre les morts-vivants", H);
o("sword-of-wounding", "Épée sanglante", "rare", "soldat noble", "2d6 dégâts nécrotiques de plus ; Constitution DD 15, ou pas de soins pendant 1 heure", H);
o("wand-of-fear", "Baguette de peur", "rare", "mage", "7 charges : Injonction ou Peur (DD 15)", H);
o("wand-of-fireballs", "Baguette de boules de feu", "rare", "mage", "7 charges : Boule de feu (DD 15)", H);
o("weapon-2", "Arme +2", "rare", "soldat nain noble", "+2 à l'attaque et aux dégâts");
o("chime-of-opening", "Carillon d'ouverture", "rare", "brigand mage", "10 coups : ouvre une serrure, comme le sort Déblocage");
o("gem-of-seeing", "Gemme de vision", "rare", "mage noble", "3 charges : vision véritable à 36 m, 10 minutes", H);
o("handy-haversack", "Havresac pratique", "rare", "marchand mage", "Contient 450 kg en trois poches, et pèse toujours 2,5 kg");
o("necklace-of-fireballs", "Collier de boules de feu", "rare", "mage noble", "1d6 + 3 perles à jeter à 18 m : Boule de feu (DD 15)", U);

export const OBJETS: readonly ObjetMagique[] = L;
export const OBJET: Record<string, ObjetMagique> = Object.fromEntries(L.map((x) => [x.id, x]));

/** Raretés qu'un groupe de ce niveau peut trouver : rien de rare avant le niveau 5. Choix du projet. */
export const raretesPermises = (niveau: number): Rarete[] => (niveau >= 5 ? ["commun", "peu-commun", "rare"] : ["commun", "peu-commun"]);

export const ecrireObjet = (x: ObjetMagique): string => `${x.nom} (${LIBELLE_RARETE[x.rarete]}${x.lien ? ", demande un lien" : ""}, ${x.prix.toLocaleString("fr-FR")} po). ${x.effet}`;
