// Générateur pseudo-aléatoire à graine.
// Même graine = même suite de nombres, sur toutes les machines.

/** Hache une chaîne en entier 32 bits (cyrb53 replié sur 32 bits). */
export function hacher(texte: string): number {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < texte.length; i++) {
    const c = texte.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h1 ^ h2) >>> 0;
}

/** mulberry32 : renvoie une fonction qui donne un nombre dans [0, 1). */
export function mulberry32(graine: number): () => number {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Outils de tirage construits sur une graine texte. */
export interface Alea {
  graine: string;
  /** Nombre dans [0, 1). */
  suivant(): number;
  /** Entier dans [min, max], bornes comprises. */
  entier(min: number, max: number): number;
  /** Réel dans [min, max). */
  entre(min: number, max: number): number;
  /** Un élément au hasard (le tableau ne doit pas être vide). */
  choisir<T>(liste: readonly T[]): T;
  /** Lance des dés : de(3, 6) = 3d6. */
  des(nombre: number, faces: number): number;
  /** Nouveau générateur indépendant, dérivé de celui-ci par un nom. */
  derive(nom: string): Alea;
}

export function creerAlea(graine: string): Alea {
  const rnd = mulberry32(hacher(graine));
  const alea: Alea = {
    graine,
    suivant: rnd,
    entier: (min, max) => min + Math.floor(rnd() * (max - min + 1)),
    entre: (min, max) => min + rnd() * (max - min),
    choisir: (liste) => {
      if (liste.length === 0) throw new Error("choisir : liste vide");
      return liste[Math.floor(rnd() * liste.length)] as (typeof liste)[number];
    },
    des: (nombre, faces) => {
      let total = 0;
      for (let i = 0; i < nombre; i++) total += 1 + Math.floor(rnd() * faces);
      return total;
    },
    derive: (nom) => creerAlea(sousGraine(graine, nom)),
  };
  return alea;
}

/**
 * Sous-graine d'une entité : ne dépend que de la graine du monde et du chemin
 * (« pnj/odile-varenne »), pas de l'ordre de création. Ajouter une page ne change
 * donc pas le contenu des autres.
 */
export function sousGraine(graineParent: string, chemin: string): string {
  return `${graineParent}/${chemin}`;
}
