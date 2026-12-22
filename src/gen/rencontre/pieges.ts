// Pièges. Mécanique (déclencheur, DD, dégâts par palier de niveau) : pièges d'exemple du SRD 5.2.1.
// Habillage, bâtisseurs et raison d'être : choix du projet.
import type { Alea } from "../../core/alea";
import type { Piege, TypeDonjon } from "../../core/donjon";

interface Modele {
  id: string;
  nom: string;
  /** Bâtisseurs ou occupants qui le poseraient, par type de lieu. */
  types: TypeDonjon[];
  /** « bati » : posé à la construction ; « occupant » : entretenu par des occupants habiles ; « usure » : personne ne l'a voulu. */
  origine: "bati" | "occupant" | "usure";
  declencheur: string;
  indice: string;
  desamorcer: string;
  /** Effet aux niveaux 1 à 4, puis 5 à 10. */
  effet: [string, string];
  pourquoi: string;
}

const MOITIE = "la moitié si réussi";
const PIEGES: Modele[] = [
  {
    id: "toit", nom: "Plafond qui s'effondre", types: ["tombeau", "mine", "fort"], origine: "bati", declencheur: "un fil tendu au ras du sol retient l'étai",
    indice: "Sagesse (Perception) DD 11 : le fil, et des gravats frais dessous", desamorcer: "couper le fil en tenant l'étai, ou l'enjamber",
    effet: [`Dextérité DD 13, 11 (2d10) dégâts contondants, ${MOITIE}`, `Dextérité DD 15, 22 (4d10) dégâts contondants, ${MOITIE}`], pourquoi: "Posé pour boucher le passage derrière les voleurs, quitte à perdre la salle",
  },
  {
    id: "etai", nom: "Étai pourri", types: ["mine", "repaire"], origine: "usure", declencheur: "heurter l'étai, ou faire grand bruit",
    indice: "Sagesse (Perception) DD 11 : le bois est noir et suinte, de la terre coule en filet", desamorcer: "caler l'étai avec une poutre, ou passer un par un sans bruit",
    effet: [`Dextérité DD 13, 11 (2d10) dégâts contondants, ${MOITIE}`, `Dextérité DD 15, 22 (4d10) dégâts contondants, ${MOITIE}`], pourquoi: "Personne ne l'a voulu : le bois a pourri depuis que plus personne n'entretient",
  },
  {
    id: "stalactites", nom: "Stalactites fendues", types: ["grotte"], origine: "usure", declencheur: "un grand bruit, ou un choc contre la paroi",
    indice: "Sagesse (Perception) DD 11 : des pointes brisées au sol, toutes du même côté", desamorcer: "passer en silence, contre la paroi, ou les faire tomber de loin",
    effet: [`Dextérité DD 13, 11 (2d10) dégâts contondants, ${MOITIE}`, `Dextérité DD 15, 22 (4d10) dégâts contondants, ${MOITIE}`], pourquoi: "Personne ne l'a voulu : la voûte s'est fendue avec le gel",
  },
  {
    id: "filet", nom: "Filet et clochettes", types: ["repaire", "fort", "grotte", "mine"], origine: "occupant", declencheur: "un fil tendu au ras du sol",
    indice: "Sagesse (Perception) DD 11 : le fil, et des mailles pliées au plafond", desamorcer: "couper le fil, ou l'enjamber",
    effet: ["Dextérité DD 10 ou entravé ; Force (Athlétisme) DD 10 pour en sortir. Les clochettes alertent la salle suivante", "Dextérité DD 12 ou entravé ; Force (Athlétisme) DD 12 pour en sortir. Les clochettes alertent la salle suivante"], pourquoi: "Les occupants l'enjambent sans y penser : il sert à prévenir, pas à tuer",
  },
  {
    id: "statue", nom: "Statue qui crache le feu", types: ["temple", "tombeau"], origine: "bati", declencheur: "une dalle s'enfonce sous le poids",
    indice: "Sagesse (Perception) DD 15 : la dalle ; DD 10 : le glyphe noirci sur la statue", desamorcer: "effacer le glyphe, ou coincer la dalle avec un pieu de fer",
    effet: [`cône de 4,50 m, Dextérité DD 15, 11 (2d10) dégâts de feu, ${MOITIE}`, `cône de 9 m, Dextérité DD 15, 22 (4d10) dégâts de feu, ${MOITIE}`], pourquoi: "La flamme devait reconnaître les prêtres : eux posaient le pied à côté de la dalle",
  },
  {
    id: "fosse", nom: "Fosse cachée", types: ["repaire", "grotte", "fort", "mine"], origine: "occupant", declencheur: "marcher sur le couvercle",
    indice: "Intelligence (Investigation) DD 15 : le sol sonne creux, la terre est tassée en carré", desamorcer: "bloquer le couvercle avec un pieu de fer, ou longer le mur",
    effet: ["chute de 3 m, 3 (1d6) dégâts contondants", "chute de 9 m, 10 (3d6) dégâts contondants"], pourquoi: "Un passage étroit reste libre contre le mur de gauche : c'est par là qu'ils passent",
  },
  {
    id: "pieux", nom: "Fosse à pieux", types: ["tombeau", "fort", "temple"], origine: "bati", declencheur: "marcher sur le couvercle",
    indice: "Intelligence (Investigation) DD 15 : un joint trop droit entre les dalles", desamorcer: "bloquer le couvercle avec un pieu de fer",
    effet: ["chute de 3 m, 3 (1d6) dégâts contondants et 9 (2d8) perforants", "chute de 9 m, 10 (3d6) dégâts contondants et 13 (3d8) perforants"], pourquoi: "Creusée en dernier par les bâtisseurs, en reculant vers la sortie",
  },
  {
    id: "flechettes", nom: "Fléchettes empoisonnées", types: ["tombeau", "temple", "repaire"], origine: "bati", declencheur: "une dalle s'enfonce sous le poids",
    indice: "Sagesse (Perception) DD 15 : de petits trous dans le mur, ou la dalle", desamorcer: "boucher les trous, ou coincer la dalle avec un pieu de fer",
    effet: [`1d3 fléchettes, Dextérité DD 13 pour chacune, 3 (1d6) dégâts de poison`, `1d3 fléchettes, Dextérité DD 13 pour chacune, 7 (2d6) dégâts de poison`], pourquoi: "Le ressort sert trois fois ; il a déjà servi une fois, une fléchette est plantée dans le mur d'en face",
  },
  {
    id: "aiguille", nom: "Aiguille empoisonnée", types: ["repaire", "temple", "tombeau", "fort"], origine: "occupant", declencheur: "forcer la serrure du coffre sans sa clé",
    indice: "Sagesse (Perception) DD 15 : un trou minuscule sous la serrure", desamorcer: "Dextérité (Escamotage) DD 15 ; un échec déclenche l'aiguille",
    effet: [`Constitution DD 11, 5 (1d10) dégâts de poison et empoisonné 1 heure ; réussi : la moitié`, `Constitution DD 13, 11 (2d10) dégâts de poison et empoisonné 1 heure ; réussi : la moitié`], pourquoi: "Le chef se méfie des siens plus que des intrus",
  },
];

export interface DemandePiege {
  type: TypeDonjon;
  niveau: number;
  /** Les occupants savent-ils poser et entretenir un piège ? */
  habiles: boolean;
  /** La salle garde-t-elle un coffre ? */
  coffre: boolean;
  /** Personne n'y est entré depuis les bâtisseurs. */
  scellee?: boolean;
  /** Pièges déjà posés dans ce donjon. */
  pris: ReadonlySet<string>;
}

/** Un piège que ce lieu et ces occupants expliquent, ou undefined. */
export function tirerPiege(alea: Alea, d: DemandePiege): (Piege & { id: string }) | undefined {
  const l = PIEGES.filter((p) => p.types.includes(d.type) && !d.pris.has(p.id) && (p.origine !== "occupant" || (d.habiles && !d.scellee)) && !(d.scellee && p.id === "flechettes") && (p.id !== "aiguille" || d.coffre));
  if (!l.length) return undefined;
  const p = alea.choisir(l);
  return { id: p.id, nom: p.nom, declencheur: p.declencheur, indice: p.indice, desamorcer: p.desamorcer, effet: p.effet[d.niveau >= 5 ? 1 : 0], pourquoi: p.pourquoi };
}
export const TOUS_PIEGES = PIEGES;
