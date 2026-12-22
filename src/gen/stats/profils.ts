// Profils de PNJ du SRD 5.2.1 (règles 2024), traduits et passés en mètres. Une seule version du SRD dans toute l'application.
// Attribution CC-BY-4.0 : voir CREDITS.md. Les valeurs sont comparées par les tests à reference-srd521.json.
import type { Carac } from "../../core/pnj";

export const VERSION_SRD = "SRD 5.2.1";

export interface Degats {
  /** [nombre, faces] ; absent : dégâts fixes. */
  des?: [number, number];
  bonus: number;
  type: "contondants" | "perforants" | "tranchants" | "de poison" | "radiants" | "nécrotiques" | "de force";
}

export interface Attaque {
  nom: string;
  genre: "corps" | "distance" | "deux";
  toucher: number;
  /** Portée en mètres : une seule, ou normale et longue. */
  portee?: number[];
  degats: Degats[];
}

export interface Ligne {
  nom: string;
  texte: string;
}

export interface Profil {
  id: string;
  m: string;
  f: string;
  ca: number;
  /** Précision sur la CA. */
  noteCa?: string;
  initiative: number;
  /** Faces toujours 8 : le bloc vaut pour les tailles M et P. */
  pv: { nombre: number; bonus: number; moyenne: number };
  /** Vitesse au sol, puis d'escalade. */
  vitesse: number;
  escalade?: number;
  /** for, dex, con, int, sag, cha. */
  caracs: [number, number, number, number, number, number];
  maitrise: number;
  /** Sauvegardes maîtrisées ; les autres valent le modificateur. */
  sauvegardes?: Partial<Record<Carac, number>>;
  competences?: Record<string, number>;
  equipement: string[];
  immunites?: string[];
  passive: number;
  langues: string[];
  /** Nombre d'autres langues au choix. */
  autresLangues?: number;
  fp: string;
  px: number;
  traits?: Ligne[];
  multi?: string;
  attaques: Attaque[];
  actions?: Ligne[];
  bonus?: Ligne[];
  reactions?: Ligne[];
}

const c = "commun";
const argot = "argot des voleurs";
const parade: Ligne = {
  nom: "Parade",
  texte: "Déclencheur : une attaque au corps à corps le touche alors qu'il tient une arme. Réponse : +2 à la CA contre cette attaque, qui peut ainsi le rater.",
};
const deuxAuChoix = (a: string, b: string) => `Deux attaques, ${a} ou ${b}, dans l'ordre voulu.`;

const LISTE: Profil[] = [
  {
    id: "roturier", m: "Roturier", f: "Roturière", ca: 10, initiative: 0, pv: { nombre: 1, bonus: 0, moyenne: 4 }, vitesse: 9,
    caracs: [10, 10, 10, 10, 10, 10], maitrise: 2, equipement: ["gourdin"], passive: 10, langues: [c], fp: "0", px: 10,
    // Trait « Formation » : la compétence est au choix du MJ, le générateur la prend dans le métier (voir bloc.ts).
    attaques: [{ nom: "Gourdin", genre: "corps", toucher: 2, degats: [{ des: [1, 4], bonus: 0, type: "contondants" }] }],
  },
  {
    id: "garde", m: "Garde", f: "Garde", ca: 16, initiative: 1, pv: { nombre: 2, bonus: 2, moyenne: 11 }, vitesse: 9,
    caracs: [13, 12, 12, 10, 11, 10], maitrise: 2, competences: { Perception: 2 }, equipement: ["bouclier", "chemise de mailles", "lance"], passive: 12, langues: [c], fp: "1/8", px: 25,
    attaques: [{ nom: "Lance", genre: "deux", toucher: 3, portee: [6, 18], degats: [{ des: [1, 6], bonus: 1, type: "perforants" }] }],
  },
  {
    id: "bandit", m: "Bandit", f: "Bandite", ca: 12, initiative: 1, pv: { nombre: 2, bonus: 2, moyenne: 11 }, vitesse: 9,
    caracs: [11, 12, 12, 10, 10, 10], maitrise: 2, equipement: ["arbalète légère", "armure de cuir", "cimeterre"], passive: 10, langues: [c, argot], fp: "1/8", px: 25,
    attaques: [
      { nom: "Cimeterre", genre: "corps", toucher: 3, degats: [{ des: [1, 6], bonus: 1, type: "tranchants" }] },
      { nom: "Arbalète légère", genre: "distance", toucher: 3, portee: [24, 96], degats: [{ des: [1, 8], bonus: 1, type: "perforants" }] },
    ],
  },
  {
    id: "capitaine", m: "Capitaine bandit", f: "Capitaine bandite", ca: 15, initiative: 3, pv: { nombre: 8, bonus: 16, moyenne: 52 }, vitesse: 9,
    caracs: [15, 16, 14, 14, 11, 14], maitrise: 2, sauvegardes: { for: 4, dex: 5, sag: 2 }, competences: { Athlétisme: 4, Tromperie: 4 },
    equipement: ["armure de cuir clouté", "cimeterre", "pistolet"], passive: 10, langues: [c, argot], fp: "2", px: 450, multi: deuxAuChoix("cimeterre", "pistolet"),
    attaques: [
      { nom: "Cimeterre", genre: "corps", toucher: 5, degats: [{ des: [1, 6], bonus: 3, type: "tranchants" }] },
      { nom: "Pistolet", genre: "distance", toucher: 5, portee: [9, 27], degats: [{ des: [1, 10], bonus: 3, type: "perforants" }] },
    ],
    reactions: [parade],
  },
  {
    id: "malfrat", m: "Dur à cuire", f: "Dure à cuire", ca: 12, initiative: 1, pv: { nombre: 5, bonus: 10, moyenne: 32 }, vitesse: 9,
    caracs: [15, 12, 14, 10, 10, 11], maitrise: 2, equipement: ["arbalète lourde", "armure de cuir", "masse d'armes"], passive: 10, langues: [c], fp: "1/2", px: 100,
    traits: [{ nom: "Tactique de groupe", texte: "Avantage au jet d'attaque contre une créature si un de ses alliés est à 1,50 m ou moins d'elle et n'est pas neutralisé." }],
    attaques: [
      { nom: "Masse d'armes", genre: "corps", toucher: 4, degats: [{ des: [1, 6], bonus: 2, type: "contondants" }] },
      { nom: "Arbalète lourde", genre: "distance", toucher: 3, portee: [30, 120], degats: [{ des: [1, 10], bonus: 1, type: "perforants" }] },
    ],
  },
  {
    id: "espion", m: "Espion", f: "Espionne", ca: 12, initiative: 4, pv: { nombre: 6, bonus: 0, moyenne: 27 }, vitesse: 9, escalade: 9,
    caracs: [10, 15, 10, 12, 14, 16], maitrise: 2, competences: { Discrétion: 6, Escamotage: 4, Investigation: 5, Perception: 6, Perspicacité: 4, Tromperie: 5 },
    equipement: ["arbalète de poing", "épée courte", "outils de voleur"], passive: 16, langues: [c], autresLangues: 1, fp: "1", px: 200,
    attaques: [
      { nom: "Épée courte", genre: "corps", toucher: 4, degats: [{ des: [1, 6], bonus: 2, type: "perforants" }, { des: [2, 6], bonus: 0, type: "de poison" }] },
      { nom: "Arbalète de poing", genre: "distance", toucher: 4, portee: [9, 36], degats: [{ des: [1, 6], bonus: 2, type: "perforants" }, { des: [2, 6], bonus: 0, type: "de poison" }] },
    ],
    bonus: [{ nom: "Ruse", texte: "Fonce, se désengage ou se cache." }],
  },
  {
    id: "eclaireur", m: "Éclaireur", f: "Éclaireuse", ca: 13, initiative: 2, pv: { nombre: 3, bonus: 3, moyenne: 16 }, vitesse: 9,
    caracs: [11, 14, 12, 11, 13, 11], maitrise: 2, competences: { Discrétion: 6, Nature: 4, Perception: 5, Survie: 5 },
    equipement: ["arc long", "armure de cuir", "épée courte"], passive: 15, langues: [c], autresLangues: 1, fp: "1/2", px: 100, multi: deuxAuChoix("épée courte", "arc long"),
    attaques: [
      { nom: "Épée courte", genre: "corps", toucher: 4, degats: [{ des: [1, 6], bonus: 2, type: "perforants" }] },
      { nom: "Arc long", genre: "distance", toucher: 4, portee: [45, 180], degats: [{ des: [1, 8], bonus: 2, type: "perforants" }] },
    ],
  },
  {
    id: "veteran", m: "Guerrier vétéran", f: "Guerrière vétérane", ca: 17, initiative: 3, pv: { nombre: 10, bonus: 20, moyenne: 65 }, vitesse: 9,
    caracs: [16, 13, 14, 10, 11, 10], maitrise: 2, competences: { Athlétisme: 5, Perception: 2 },
    equipement: ["arbalète lourde", "clibanion", "épée à deux mains"], passive: 12, langues: [c], autresLangues: 1, fp: "3", px: 700,
    multi: "Deux attaques à l'épée à deux mains, ou deux à l'arbalète lourde.",
    attaques: [
      { nom: "Épée à deux mains", genre: "corps", toucher: 5, degats: [{ des: [2, 6], bonus: 3, type: "tranchants" }] },
      { nom: "Arbalète lourde", genre: "distance", toucher: 3, portee: [30, 120], degats: [{ des: [2, 10], bonus: 1, type: "perforants" }] },
    ],
    reactions: [parade],
  },
  {
    id: "noble", m: "Noble", f: "Noble", ca: 15, initiative: 1, pv: { nombre: 2, bonus: 0, moyenne: 9 }, vitesse: 9,
    caracs: [11, 12, 11, 12, 14, 16], maitrise: 2, competences: { Perspicacité: 4, Persuasion: 5, Tromperie: 5 },
    equipement: ["cuirasse", "rapière"], passive: 12, langues: [c], autresLangues: 2, fp: "1/8", px: 25,
    attaques: [{ nom: "Rapière", genre: "corps", toucher: 3, degats: [{ des: [1, 8], bonus: 1, type: "perforants" }] }],
    reactions: [parade],
  },
  {
    id: "acolyte", m: "Prêtre acolyte", f: "Prêtresse acolyte", ca: 13, initiative: 0, pv: { nombre: 2, bonus: 2, moyenne: 11 }, vitesse: 9,
    caracs: [14, 10, 12, 10, 14, 11], maitrise: 2, competences: { Médecine: 4, Religion: 2 },
    equipement: ["chemise de mailles", "masse d'armes", "symbole sacré"], passive: 12, langues: [c], fp: "1/4", px: 50,
    attaques: [
      { nom: "Masse d'armes", genre: "corps", toucher: 4, degats: [{ des: [1, 6], bonus: 2, type: "contondants" }, { des: [1, 4], bonus: 0, type: "radiants" }] },
      { nom: "Flamme radieuse", genre: "distance", toucher: 4, portee: [18], degats: [{ des: [2, 6], bonus: 0, type: "radiants" }] },
    ],
    actions: [{ nom: "Incantation (Sagesse)", texte: "À volonté : lumière, thaumaturgie." }],
    bonus: [{ nom: "Aide divine (1/jour)", texte: "Lance bénédiction, mot de guérison ou sanctuaire, avec la même caractéristique." }],
  },
  {
    id: "pretre", m: "Prêtre", f: "Prêtresse", ca: 13, initiative: 0, pv: { nombre: 7, bonus: 7, moyenne: 38 }, vitesse: 9,
    caracs: [16, 10, 12, 13, 16, 13], maitrise: 2, competences: { Médecine: 7, Perception: 5, Religion: 5 },
    equipement: ["chemise de mailles", "masse d'armes", "symbole sacré"], passive: 15, langues: [c], autresLangues: 1, fp: "2", px: 450, multi: deuxAuChoix("masse d'armes", "flamme radieuse"),
    attaques: [
      { nom: "Masse d'armes", genre: "corps", toucher: 5, degats: [{ des: [1, 6], bonus: 3, type: "contondants" }, { des: [2, 4], bonus: 0, type: "radiants" }] },
      { nom: "Flamme radieuse", genre: "distance", toucher: 5, portee: [18], degats: [{ des: [2, 10], bonus: 0, type: "radiants" }] },
    ],
    actions: [{ nom: "Incantation (Sagesse, DD 13)", texte: "À volonté : lumière, thaumaturgie. 1/jour : esprits gardiens." }],
    bonus: [{ nom: "Aide divine (3/jour)", texte: "Lance bénédiction, dissipation de la magie, mot de guérison ou restauration partielle, avec la même caractéristique." }],
  },
  {
    id: "druide", m: "Druide", f: "Druidesse", ca: 13, initiative: 1, pv: { nombre: 8, bonus: 8, moyenne: 44 }, vitesse: 9,
    caracs: [10, 12, 13, 12, 16, 11], maitrise: 2, competences: { Médecine: 5, Nature: 3, Perception: 5 },
    equipement: ["armure de cuir clouté"], passive: 15, langues: [c, "druidique", "sylvestre"], fp: "2", px: 450, multi: deuxAuChoix("bâton de liane", "feu follet verdoyant"),
    attaques: [
      { nom: "Bâton de liane", genre: "corps", toucher: 5, degats: [{ des: [1, 8], bonus: 3, type: "contondants" }, { des: [1, 4], bonus: 0, type: "de poison" }] },
      { nom: "Feu follet verdoyant", genre: "distance", toucher: 5, portee: [27], degats: [{ des: [3, 6], bonus: 0, type: "radiants" }] },
    ],
    actions: [{ nom: "Incantation (Sagesse, DD 13)", texte: "À volonté : communication avec les animaux, druidisme. 2/jour chacun : enchevêtrement, vague tonnante. 1/jour chacun : grande foulée, messager animal, rayon de lune." }],
  },
  {
    id: "chevalier", m: "Chevalier", f: "Chevalière", ca: 18, initiative: 0, pv: { nombre: 8, bonus: 16, moyenne: 52 }, vitesse: 9,
    caracs: [16, 11, 14, 11, 11, 15], maitrise: 2, sauvegardes: { con: 4, sag: 2 }, equipement: ["arbalète lourde", "épée à deux mains", "harnois"], immunites: ["effrayé"],
    passive: 10, langues: [c], autresLangues: 1, fp: "3", px: 700, multi: deuxAuChoix("épée à deux mains", "arbalète lourde"),
    attaques: [
      { nom: "Épée à deux mains", genre: "corps", toucher: 5, degats: [{ des: [2, 6], bonus: 3, type: "tranchants" }, { des: [1, 8], bonus: 0, type: "radiants" }] },
      { nom: "Arbalète lourde", genre: "distance", toucher: 2, portee: [30, 120], degats: [{ des: [2, 10], bonus: 0, type: "perforants" }, { des: [1, 8], bonus: 0, type: "radiants" }] },
    ],
    reactions: [parade],
  },
  {
    id: "cultiste", m: "Cultiste", f: "Cultiste", ca: 12, initiative: 1, pv: { nombre: 2, bonus: 0, moyenne: 9 }, vitesse: 9,
    caracs: [11, 12, 10, 10, 11, 10], maitrise: 2, sauvegardes: { sag: 2 }, competences: { Religion: 2, Tromperie: 2 },
    equipement: ["armure de cuir", "serpe"], passive: 10, langues: [c], fp: "1/8", px: 25,
    attaques: [{ nom: "Serpe rituelle", genre: "corps", toucher: 3, degats: [{ des: [1, 4], bonus: 1, type: "tranchants" }, { bonus: 1, type: "nécrotiques" }] }],
  },
  {
    id: "mage", m: "Mage", f: "Mage", ca: 15, noteCa: "armure du mage comprise", initiative: 2, pv: { nombre: 18, bonus: 0, moyenne: 81 }, vitesse: 9,
    caracs: [9, 14, 11, 17, 12, 11], maitrise: 3, sauvegardes: { int: 6, sag: 4 }, competences: { Arcanes: 6, Histoire: 6, Perception: 4 },
    equipement: ["baguette"], passive: 14, langues: [c], autresLangues: 3, fp: "6", px: 2300, multi: "Trois attaques de décharge arcanique.",
    attaques: [{ nom: "Décharge arcanique", genre: "deux", toucher: 6, portee: [36], degats: [{ des: [3, 8], bonus: 3, type: "de force" }] }],
    actions: [{ nom: "Incantation (Intelligence, DD 14)", texte: "À volonté : armure du mage, détection de la magie, lumière, main du mage, prestidigitation. 2/jour chacun : boule de feu (niveau 4), invisibilité. 1/jour chacun : cône de froid, vol." }],
    bonus: [{ nom: "Pas brumeux", texte: "Lance pas brumeux, avec la même caractéristique." }],
    reactions: [{ nom: "Magie protectrice", texte: "Lance bouclier ou contresort en réponse à leur déclencheur, avec la même caractéristique." }],
  },
];

export const PROFILS: Record<string, Profil> = Object.fromEntries(LISTE.map((p) => [p.id, p]));
