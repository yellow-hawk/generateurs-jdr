import { useState } from "react";
import type { Groupe } from "../../core/donjon";
import { capitale } from "../../gen/commun";
import { blocCreature, compter, CREATURE } from "../../gen/rencontre/bestiaire";
import { FicheStats5e } from "./FicheStats5e";

/** Les créatures d'un combat : une ligne chacune, bloc de stats à l'ouverture. */
export function Creatures({ groupes, ouvert }: { groupes: Groupe[]; ouvert?: boolean }) {
  return (
    <div className="creatures">
      {groupes.map((g) => (
        <FicheCreature key={g.id} g={g} ouvert={ouvert} />
      ))}
    </div>
  );
}

function FicheCreature({ g, ouvert = false }: { g: Groupe; ouvert?: boolean }) {
  const [deplie, setDeplie] = useState(ouvert);
  const c = CREATURE[g.id]!;
  const b = blocCreature(g.id);
  return (
    <div className="creature">
      <button type="button" className="creature-tete" aria-expanded={deplie} onClick={() => setDeplie(!deplie)}>
        <span className="signe" aria-hidden="true">
          {deplie ? "−" : "+"}
        </span>
        <b>{capitale(compter(g.id, g.n))}</b>
        <span>
          CA {b.ca.valeur}, PV {b.pv.moyenne}, FP {c.fpTexte}
        </span>
      </button>
      {deplie && <FicheStats5e stats={b} />}
    </div>
  );
}
