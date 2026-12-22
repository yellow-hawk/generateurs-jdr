// Profils de PNJ du SRD 5.1 (règles 2014), traduits et passés en mètres. Une seule version du SRD dans toute l'application.
// Attribution CC-BY-4.0 : voir CREDITS.md. Les valeurs sont comparées par les tests à reference-srd51.json.
import type { Carac } from "../../core/pnj";

export const VERSION_SRD = "SRD 5.1";

export interface Attaque {
  nom: string;
  genre: "corps" | "distance" | "deux";
  toucher: number;
  /** Portée en mètres (distance ou lancer). */
  portee?: [number, number];
  des: [number, number];
  bonus: number;
  degats: "contondants" | "perforants" | "tranchants";
  /** Dégâts à deux mains. */
  deuxMains?: [number, number];
}

export interface Profil {
  id: string;
  m: string;
  f: string;
  ca: number;
  /** Armure portée ; absente : CA sans armure. */
  armure?: string;
  /** Faces toujours 8 : créature de taille M. */
  pv: { nombre: number; bonus: number; moyenne: number };
  vitesse: number;
  /** for, dex, con, int, sag, cha. */
  caracs: [number, number, number, number, number, number];
  maitrise: number;
  sauvegardes?: Partial<Record<Carac, number>>;
  competences?: Record<string, number>;
  /** Perception passive du bloc. */
  passive: number;
  /** Nombre de langues. */
  langues: number;
  langueFixe?: string;
  fp: string;
  px: number;
  /** Alignements exclus par le bloc. */
  exclut?: "loyal" | "bon";
  traits?: { nom: string; texte: string }[];
  multi?: string;
  attaques: Attaque[];
  actions?: { nom: string; texte: string }[];
  reactions?: { nom: string; texte: string }[];
}

const gourdin: Attaque = { nom: "Gourdin", genre: "corps", toucher: 2, des: [1, 4], bonus: 0, degats: "contondants" };
const parade = (bonus: number) => ({
  nom: "Parade",
  texte: `Ajoute ${bonus} à sa CA contre une attaque de corps à corps qui le toucherait. Il doit voir l'attaquant et tenir une arme de corps à corps.`,
});
const meute = {
  nom: "Tactique de groupe",
  texte: "Avantage au jet d'attaque contre une créature si au moins un de ses alliés, en état d'agir, est à 1,50 m ou moins d'elle.",
};
const sournoise = {
  nom: "Attaque sournoise (1/tour)",
  texte:
    "7 (2d6) dégâts supplémentaires quand il touche avec une arme en ayant l'avantage, ou si la cible est à 1,50 m ou moins d'un allié en état d'agir et qu'il n'a pas de désavantage.",
};

export const PROFILS: Record<string, Profil> = Object.fromEntries(
  (
    [
      {
        id: "roturier", m: "Roturier", f: "Roturière", ca: 10, pv: { nombre: 1, bonus: 0, moyenne: 4 }, vitesse: 9,
        caracs: [10, 10, 10, 10, 10, 10], maitrise: 2, passive: 10, langues: 1, fp: "0", px: 10, attaques: [gourdin],
      },
      {
        id: "garde", m: "Garde", f: "Garde", ca: 16, armure: "chemise de mailles, bouclier", pv: { nombre: 2, bonus: 2, moyenne: 11 }, vitesse: 9,
        caracs: [13, 12, 12, 10, 11, 10], maitrise: 2, competences: { Perception: 2 }, passive: 12, langues: 1, fp: "1/8", px: 25,
        attaques: [{ nom: "Lance", genre: "deux", toucher: 3, portee: [6, 18], des: [1, 6], bonus: 1, degats: "perforants", deuxMains: [1, 8] }],
      },
      {
        id: "bandit", m: "Bandit", f: "Bandite", ca: 12, armure: "armure de cuir", pv: { nombre: 2, bonus: 2, moyenne: 11 }, vitesse: 9,
        caracs: [11, 12, 12, 10, 10, 10], maitrise: 2, passive: 10, langues: 1, fp: "1/8", px: 25, exclut: "loyal",
        attaques: [
          { nom: "Cimeterre", genre: "corps", toucher: 3, des: [1, 6], bonus: 1, degats: "tranchants" },
          { nom: "Arbalète légère", genre: "distance", toucher: 3, portee: [24, 96], des: [1, 8], bonus: 1, degats: "perforants" },
        ],
      },
      {
        id: "capitaine", m: "Capitaine bandit", f: "Capitaine bandite", ca: 15, armure: "armure de cuir clouté", pv: { nombre: 10, bonus: 20, moyenne: 65 }, vitesse: 9,
        caracs: [15, 16, 14, 14, 11, 14], maitrise: 2, sauvegardes: { for: 4, dex: 5, sag: 2 }, competences: { Athlétisme: 4, Tromperie: 4 },
        passive: 10, langues: 2, fp: "2", px: 450, exclut: "loyal",
        multi: "Trois attaques au corps à corps, deux au cimeterre et une à la dague ; ou deux attaques à distance à la dague.",
        attaques: [
          { nom: "Cimeterre", genre: "corps", toucher: 5, des: [1, 6], bonus: 3, degats: "tranchants" },
          { nom: "Dague", genre: "deux", toucher: 5, portee: [6, 18], des: [1, 4], bonus: 3, degats: "perforants" },
        ],
        reactions: [parade(2)],
      },
      {
        id: "malfrat", m: "Malfrat", f: "Malfrate", ca: 11, armure: "armure de cuir", pv: { nombre: 5, bonus: 10, moyenne: 32 }, vitesse: 9,
        caracs: [15, 11, 14, 10, 10, 11], maitrise: 2, competences: { Intimidation: 2 }, passive: 10, langues: 1, fp: "1/2", px: 100, exclut: "bon",
        traits: [meute], multi: "Deux attaques au corps à corps.",
        attaques: [
          { nom: "Masse d'armes", genre: "corps", toucher: 4, des: [1, 6], bonus: 2, degats: "contondants" },
          { nom: "Arbalète lourde", genre: "distance", toucher: 2, portee: [30, 120], des: [1, 10], bonus: 0, degats: "perforants" },
        ],
      },
      {
        id: "espion", m: "Espion", f: "Espionne", ca: 12, pv: { nombre: 6, bonus: 0, moyenne: 27 }, vitesse: 9,
        caracs: [10, 15, 10, 12, 14, 16], maitrise: 2,
        competences: { Discrétion: 4, Escamotage: 4, Investigation: 5, Perception: 6, Perspicacité: 4, Persuasion: 5, Tromperie: 5 },
        passive: 16, langues: 2, fp: "1", px: 200,
        traits: [{ nom: "Ruse", texte: "À chacun de ses tours, peut foncer, se désengager ou se cacher par une action bonus." }, sournoise],
        multi: "Deux attaques au corps à corps.",
        attaques: [
          { nom: "Épée courte", genre: "corps", toucher: 4, des: [1, 6], bonus: 2, degats: "perforants" },
          { nom: "Arbalète de poing", genre: "distance", toucher: 4, portee: [9, 36], des: [1, 6], bonus: 2, degats: "perforants" },
        ],
      },
      {
        id: "eclaireur", m: "Éclaireur", f: "Éclaireuse", ca: 13, armure: "armure de cuir", pv: { nombre: 3, bonus: 3, moyenne: 16 }, vitesse: 9,
        caracs: [11, 14, 12, 11, 13, 11], maitrise: 2, competences: { Discrétion: 6, Nature: 4, Perception: 5, Survie: 5 },
        passive: 15, langues: 1, fp: "1/2", px: 100,
        traits: [{ nom: "Ouïe et vue fines", texte: "Avantage aux jets de Sagesse (Perception) qui reposent sur l'ouïe ou la vue." }],
        multi: "Deux attaques au corps à corps ou deux attaques à distance.",
        attaques: [
          { nom: "Épée courte", genre: "corps", toucher: 4, des: [1, 6], bonus: 2, degats: "perforants" },
          { nom: "Arc long", genre: "distance", toucher: 4, portee: [45, 180], des: [1, 8], bonus: 2, degats: "perforants" },
        ],
      },
      {
        id: "veteran", m: "Vétéran", f: "Vétérane", ca: 17, armure: "clibanion", pv: { nombre: 9, bonus: 18, moyenne: 58 }, vitesse: 9,
        caracs: [16, 13, 14, 10, 11, 10], maitrise: 2, competences: { Athlétisme: 5, Perception: 2 }, passive: 12, langues: 1, fp: "3", px: 700,
        multi: "Deux attaques à l'épée longue, plus une à l'épée courte s'il l'a en main.",
        attaques: [
          { nom: "Épée longue", genre: "corps", toucher: 5, des: [1, 8], bonus: 3, degats: "tranchants", deuxMains: [1, 10] },
          { nom: "Épée courte", genre: "corps", toucher: 5, des: [1, 6], bonus: 3, degats: "perforants" },
          { nom: "Arbalète lourde", genre: "distance", toucher: 3, portee: [30, 120], des: [1, 10], bonus: 1, degats: "perforants" },
        ],
      },
      {
        id: "noble", m: "Noble", f: "Noble", ca: 15, armure: "cuirasse", pv: { nombre: 2, bonus: 0, moyenne: 9 }, vitesse: 9,
        caracs: [11, 12, 11, 12, 14, 16], maitrise: 2, competences: { Perspicacité: 4, Persuasion: 5, Tromperie: 5 }, passive: 12, langues: 2, fp: "1/8", px: 25,
        attaques: [{ nom: "Rapière", genre: "corps", toucher: 3, des: [1, 8], bonus: 1, degats: "perforants" }],
        reactions: [parade(2)],
      },
      {
        id: "acolyte", m: "Acolyte", f: "Acolyte", ca: 10, pv: { nombre: 2, bonus: 0, moyenne: 9 }, vitesse: 9,
        caracs: [10, 10, 10, 10, 14, 11], maitrise: 2, competences: { Médecine: 4, Religion: 2 }, passive: 12, langues: 1, fp: "1/4", px: 50,
        traits: [{
          nom: "Incantation",
          texte: "Lanceur de sorts de niveau 1 (Sagesse, DD 12, +4 pour toucher). À volonté : flamme sacrée, lumière, thaumaturgie. Niveau 1 (3 emplacements) : bénédiction, sanctuaire, soins.",
        }],
        attaques: [gourdin],
      },
      {
        id: "pretre", m: "Prêtre", f: "Prêtresse", ca: 13, armure: "chemise de mailles", pv: { nombre: 5, bonus: 5, moyenne: 27 }, vitesse: 7.5,
        caracs: [10, 10, 12, 13, 16, 13], maitrise: 2, competences: { Médecine: 7, Persuasion: 3, Religion: 4 }, passive: 13, langues: 2, fp: "2", px: 450,
        traits: [
          { nom: "Éminence divine", texte: "Par une action bonus, dépense un emplacement de sort : ses attaques de corps à corps infligent 10 (3d6) dégâts radiants de plus jusqu'à la fin du tour, et 1d6 de plus par niveau d'emplacement au-dessus du 1er." },
          { nom: "Incantation", texte: "Lanceur de sorts de niveau 5 (Sagesse, DD 13, +5 pour toucher). À volonté : flamme sacrée, lumière, thaumaturgie. Niveau 1 (4) : éclair guidé, sanctuaire, soins. Niveau 2 (3) : arme spirituelle, restauration partielle. Niveau 3 (2) : dissipation de la magie, esprits gardiens." },
        ],
        attaques: [{ nom: "Masse d'armes", genre: "corps", toucher: 2, des: [1, 6], bonus: 0, degats: "contondants" }],
      },
      {
        id: "druide", m: "Druide", f: "Druidesse", ca: 11, pv: { nombre: 5, bonus: 5, moyenne: 27 }, vitesse: 9,
        caracs: [10, 12, 13, 12, 15, 11], maitrise: 2, competences: { Médecine: 4, Nature: 3, Perception: 4 }, passive: 14, langues: 2, langueFixe: "druidique", fp: "2", px: 450,
        traits: [{ nom: "Incantation", texte: "Lanceur de sorts de niveau 4 (Sagesse, DD 12, +4 pour toucher). À volonté : druidisme, gourdin magique, produire une flamme. Niveau 1 (4) : communication avec les animaux, enchevêtrement, grande foulée, vague tonnante. Niveau 2 (3) : messager animal, peau d'écorce (CA 16)." }],
        attaques: [{ nom: "Bâton", genre: "corps", toucher: 2, des: [1, 6], bonus: 0, degats: "contondants", deuxMains: [1, 8] }],
        actions: [{ nom: "Bâton sous gourdin magique", texte: "+4 au toucher, 6 (1d8 + 2) dégâts contondants." }],
      },
      {
        id: "chevalier", m: "Chevalier", f: "Chevalière", ca: 18, armure: "harnois", pv: { nombre: 8, bonus: 16, moyenne: 52 }, vitesse: 9,
        caracs: [16, 11, 14, 11, 11, 15], maitrise: 2, sauvegardes: { con: 4, sag: 2 }, passive: 10, langues: 1, fp: "3", px: 700,
        traits: [{ nom: "Bravoure", texte: "Avantage aux jets de sauvegarde contre l'état effrayé." }],
        multi: "Deux attaques au corps à corps.",
        attaques: [
          { nom: "Épée à deux mains", genre: "corps", toucher: 5, des: [2, 6], bonus: 3, degats: "tranchants" },
          { nom: "Arbalète lourde", genre: "distance", toucher: 2, portee: [30, 120], des: [1, 10], bonus: 0, degats: "perforants" },
        ],
        actions: [{ nom: "Commandement (recharge après un repos)", texte: "Pendant 1 minute, quand un allié à 9 m ou moins qu'il voit et qui l'entend fait un jet d'attaque ou de sauvegarde, cet allié ajoute 1d4 au résultat." }],
        reactions: [parade(2)],
      },
      {
        id: "cultiste", m: "Cultiste", f: "Cultiste", ca: 12, armure: "armure de cuir", pv: { nombre: 2, bonus: 0, moyenne: 9 }, vitesse: 9,
        caracs: [11, 12, 10, 10, 11, 10], maitrise: 2, competences: { Religion: 2, Tromperie: 2 }, passive: 10, langues: 1, fp: "1/8", px: 25, exclut: "bon",
        traits: [{ nom: "Sombre dévotion", texte: "Avantage aux jets de sauvegarde contre les états charmé et effrayé." }],
        attaques: [{ nom: "Cimeterre", genre: "corps", toucher: 3, des: [1, 6], bonus: 1, degats: "tranchants" }],
      },
      {
        id: "mage", m: "Mage", f: "Mage", ca: 12, pv: { nombre: 9, bonus: 0, moyenne: 40 }, vitesse: 9,
        caracs: [9, 14, 11, 17, 12, 11], maitrise: 3, sauvegardes: { int: 6, sag: 4 }, competences: { Arcanes: 6, Histoire: 6 }, passive: 11, langues: 4, fp: "6", px: 2300,
        traits: [{ nom: "Incantation", texte: "Lanceur de sorts de niveau 9 (Intelligence, DD 14, +6 pour toucher). À volonté : lumière, main du mage, prestidigitation, trait de feu. Niveau 1 (4) : armure du mage (CA 15), bouclier, détection de la magie, projectile magique. Niveau 2 (3) : pas brumeux, suggestion. Niveau 3 (3) : boule de feu, contresort, vol. Niveau 4 (3) : invisibilité supérieure, tempête de grêle. Niveau 5 (1) : cône de froid." }],
        attaques: [{ nom: "Dague", genre: "deux", toucher: 5, portee: [6, 18], des: [1, 4], bonus: 2, degats: "perforants" }],
      },
    ] satisfies Profil[]
  ).map((p) => [p.id, p as Profil]),
);
