import { CARACS, modificateur, signe, type BlocStats } from "../../core/pnj";
import { ecrireDes, metres } from "../../gen/stats/bloc";

/** Bloc de stats au format 2024 : coup de pinceau en haut, puis les lignes du SRD. Version MJ seulement (core/vue.ts le retire). */
export function FicheStats5e({ stats: s }: { stats: BlocStats }) {
  return (
    <section className="stats" aria-label="Stats 5e">
      <div className="s-tete">
        <div className="ligne">
          <b>{s.nature}</b>
          <span className="profil">profil : {s.profil.toLowerCase()}</span>
        </div>
        <div className="ligne">
          <span>
            <b>CA</b> {s.ca.valeur}
            {s.ca.detail && ` (${s.ca.detail})`}
          </span>
          <span>
            <b>Initiative</b> {signe(s.initiative)} ({10 + s.initiative})
          </span>
          <span>
            <b>PV</b> {s.pv.moyenne} ({ecrireDes(s.pv.des)})
          </span>
          <span>
            <b>Vitesse</b> {metres(s.vitesse)} m{s.escalade ? `, escalade ${metres(s.escalade)} m` : ""}
            {s.vitesses?.map((v) => `, ${v}`)}
          </span>
        </div>
        <table className="caracs">
          <thead>
            <tr>
              {CARACS.map((c) => (
                <th key={c} scope="col">
                  {c.toUpperCase()}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              {CARACS.map((c) => (
                <td key={c}>
                  <b>{s.caracs[c]}</b> ({signe(modificateur(s.caracs[c]))})
                </td>
              ))}
            </tr>
            <tr>
              {CARACS.map((c) => (
                <td key={c} className={s.sauvegardes[c] !== modificateur(s.caracs[c]) ? "maitrisee" : undefined}>
                  sauv. {signe(s.sauvegardes[c])}
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
      <div className="s-details">
        {s.competences.length > 0 && (
          <p>
            <b>Compétences</b> {s.competences.map((c) => `${c.nom} ${signe(c.bonus)}`).join(", ")}
          </p>
        )}
        {s.equipement.length > 0 && (
          <p>
            <b>Équipement</b> {s.equipement.join(", ")}
          </p>
        )}
        {s.vulnerabilites && (
          <p>
            <b>Vulnérabilités</b> dégâts {s.vulnerabilites.join(", ")}
          </p>
        )}
        {s.resistances && (
          <p>
            <b>Résistances</b> dégâts {s.resistances.join(", ")}
          </p>
        )}
        {s.immunites.length > 0 && (
          <p>
            <b>Immunités</b> {s.immunites.join(", ")}
          </p>
        )}
        <div className="ligne">
          <span>
            <b>Sens</b> {[...s.sens, `Perception passive ${s.perceptionPassive}`].join(", ")}
          </span>
          <span>
            <b>Langues</b> {s.langues.join(", ")}
          </span>
          <span>
            <b>FP</b> {s.fp} ({s.px.toLocaleString("fr-FR")} PX ; BM {signe(s.maitrise)})
          </span>
        </div>
      </div>
      <div className="s-traits">
        <Bloc titre="Traits" lignes={s.traits} />
      </div>
      {/* Sur un écran bas, le CSS remonte les actions juste sous les caractéristiques. */}
      <div className="s-actions">
        <Bloc titre="Actions" lignes={s.actions} />
        <Bloc titre="Actions bonus" lignes={s.actionsBonus} />
        <Bloc titre="Réactions" lignes={s.reactions} />
      </div>
    </section>
  );
}

function Bloc({ titre, lignes }: { titre: string; lignes: { nom: string; texte: string }[] }) {
  if (!lignes.length) return null;
  return (
    <div className="bloc">
      <h3>{titre}</h3>
      {lignes.map((l) => (
        <p key={l.nom}>
          <b>{l.nom}.</b> {l.texte}
        </p>
      ))}
    </div>
  );
}
