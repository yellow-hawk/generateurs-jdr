// Une contrainte impossible n'est jamais ignorée en silence : erreur typée, avec des contraintes proches qui marchent.
import type { Attitude, IdPeuple } from "../../core/pnj";

export interface Contraintes {
  metier?: string;
  peuple?: IdPeuple;
  attitude?: Attitude;
  /** Âge réel, en années de ce peuple. */
  age?: number;
  genre?: "f" | "m";
}

export type CodeRefus =
  | "metier-inconnu"
  | "metier-impossible-ici"
  | "metier-deja-pris"
  | "peuple-inconnu"
  | "attitude-inconnue"
  | "age-impossible-peuple"
  | "age-impossible-metier"
  | "contraintes-incompatibles"
  | "occupants-impossibles-ici"
  | "occupants-hors-niveau"
  | "creature-inconnue"
  | "rarete-hors-niveau"
  | "genre-impossible-ici"
  | "element-verrouille"
  | "element-epuise";

/** Une correction prête à l'emploi : à fusionner avec les contraintes de départ. `C` : les réglages du générateur. */
export interface Alternative<C = Contraintes> {
  libelle: string;
  contraintes: C;
  /** Lieu à prendre à la place de celui demandé. */
  lieu?: string;
}

export class ContrainteImpossible<C = Contraintes> extends Error {
  override readonly name = "ContrainteImpossible";
  constructor(
    readonly code: CodeRefus,
    /** Contrainte en cause. */
    readonly contrainte: string,
    message: string,
    readonly alternatives: Alternative<C>[] = [],
  ) {
    super(message);
  }
}
