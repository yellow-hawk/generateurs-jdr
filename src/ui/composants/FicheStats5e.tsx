import { CARACS, modificateur, signe, type BlocStats } from "../../core/pnj";
import { ecrireDes, metres } from "../../gen/stats/bloc";

const liste = (l: { nom: string; bonus: number }[]) => l.map((c) => `${c.nom} ${signe(c.bonus)}`).join(", ");

/** Bloc de stats 5e : coup de pinceau en haut, puis les lignes du SRD. Version MJ seulement (core/vue.ts le retire). */
export function FicheStats5e({ stats: s }: { stats: BlocStats }) {
  return (
    <section className="stats" aria-label="Stats 5e">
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
          <b>PV</b> {s.pv.moyenne} ({ecrireDes(s.pv.des)})
        </span>
        <span>
          <b>Vitesse</b> {metres(s.vitesse)} m
        </span>
      </div>
      <dl className="caracs">
        {CARACS.map((c) => (
          <div key={c}>
            <dt>{c.toUpperCase()}</dt>
            <dd>
              {s.caracs[c]} ({signe(modificateur(s.caracs[c]))})
            </dd>
          </div>
        ))}
      </dl>
      <div className="s-details">
      {s.sauvegardes.length > 0 && (
        <p>
          <b>Sauvegardes</b> {liste(s.sauvegardes)}
        </p>
      )}
      {s.competences.length > 0 && (
        <p>
          <b>Compétences</b> {liste(s.competences)}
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
          <b>FP</b> {s.fp} ({s.px.toLocaleString("fr-FR")} PX)
        </span>
      </div>
      </div>
      <div className="s-traits">
        <Bloc lignes={s.traits} />
      </div>
      {/* Sur un écran bas, le CSS remonte les actions juste sous les caractéristiques. */}
      <div className="s-actions">
        <Bloc titre="Actions" lignes={s.actions} />
        <Bloc titre="Réactions" lignes={s.reactions} />
      </div>
    </section>
  );
}

function Bloc({ titre, lignes }: { titre?: string; lignes: { nom: string; texte: string }[] }) {
  if (!lignes.length) return null;
  return (
    <>
      {titre && <h3>{titre}</h3>}
      {lignes.map((l) => (
        <p key={l.nom}>
          <b>{l.nom}.</b> {l.texte}
        </p>
      ))}
    </>
  );
}
