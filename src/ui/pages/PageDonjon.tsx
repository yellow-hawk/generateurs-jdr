// Page d'un donjon : le plan à gauche, la salle courante à droite, puis l'histoire et les renvois plus bas.
// En partie, une seule salle compte : elle est entourée sur le plan, et tout ce qu'il faut est en haut de la page de droite.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { Donjon, PlanVu, Salle } from "../../core/donjon";
import { planVu } from "../../core/donjon";
import type { Entite } from "../../core/types";
import { occupantsDe } from "../../gen/donjon/rediger";
import { LIBELLE_DIFFICULTE } from "../../gen/rencontre/budget";
import { ecrireObjet, OBJET } from "../../gen/tresor/objets";
import { useGeneres } from "../atelier";
import { CarteSvg } from "../cartes/CarteSvg";
import { dessinerPlan } from "../cartes/plan";
import { Carnet } from "../composants/Carnet";
import { Garde } from "../composants/Garde";
import { Creatures } from "../composants/FicheCreature";
import { TexteRiche } from "../composants/Liens";
import { useCarnet } from "../contexte";
import { useEcranBas } from "../ecran";

/** Dernière salle affichée, par donjon : on la retrouve en revenant sur la page. */
const MEMOIRE = new Map<string, string>();
const point = (t: string) => (/[.!?»]$/.test(t) ? t : `${t}.`);

export function PageDonjon({ entite, renvois, fil }: { entite: Entite; renvois: ReactNode; fil: ReactNode }) {
  const { vue, montrer } = useCarnet();
  const d = vue === "mj" ? entite.donnees.donjon : undefined;
  const plan = useMemo(() => (d ? planVu(d, "mj", occupantsDe) : entite.donnees.plan!), [d, entite.donnees.plan]);
  const ordre = d ? d.salles.map((s) => s.id) : plan.salles.map((s) => s.id);
  const cle = `${entite.id}/${vue}`;
  const [choisie, setChoisie] = useState(MEMOIRE.get(cle));
  const courante = choisie && ordre.includes(choisie) ? choisie : ordre[0]!;
  const choisir = (id: string) => {
    MEMOIRE.set(cle, id);
    setChoisie(id);
    setVolet("salle");
    // Une nouvelle salle se lit depuis le haut.
    document.querySelector(".page.d .contenu")?.scrollTo({ top: 0 });
  };
  const [volet, setVolet] = useState<"salle" | "histoire" | "renvois">("salle");
  const rang = ordre.indexOf(courante);
  const bouger = (n: number) => choisir(ordre[(rang + n + ordre.length) % ordre.length]!);
  useEffect(() => setChoisie(MEMOIRE.get(cle)), [cle]);
  // Flèches : salle précédente, salle suivante.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).closest("input, select, textarea")) return;
      if (e.key === "ArrowRight") bouger(1);
      else if (e.key === "ArrowLeft") bouger(-1);
    };
    document.addEventListener("keydown", surTouche);
    return () => document.removeEventListener("keydown", surTouche);
  });
  const bas = useEcranBas();
  const s = d?.salles.find((x) => x.id === courante);
  const vueJoueurs = plan.salles.find((x) => x.id === courante);

  const texte = entite.donnees.texte?.map((t, i) => (
    <p key={i}>
      <TexteRiche texte={t} />
    </p>
  ));

  const gauche = (
    <>
      {fil}
      <div className="carte-entete">
        <h1 className="lave donjon titre-donjon">{entite.nom}</h1>
      </div>
      {entite.donnees.resume && (
        <div className="sous serre">
          <TexteRiche texte={entite.donnees.resume} />
        </div>
      )}
      <div className="carte-zone">
        <Garde cle={plan} vue={vue} quoi="carte">
          <PlanCourant graine={entite.graine} plan={plan} mj={vue === "mj"} courante={courante} h={bas ? 470 : 600} titre={`Plan : ${entite.nom}`} onSalle={choisir} cle={entite.id} />
        </Garde>
      </div>
      <p className="astuce serre">
        Clic sur une salle, ou <kbd>←</kbd> <kbd>→</kbd>. Molette : zoom.{" "}
        <button type="button" className="autre" onClick={() => montrer()}>
          Montrer aux joueurs <kbd>M</kbd>
        </button>
      </p>
    </>
  );

  const droite = (
    <>
      <div className="salle-barre">
        <button type="button" className="aller" onClick={() => bouger(-1)} aria-label="Salle précédente">
          ←
        </button>
        <span>
          Salle {rang + 1} sur {ordre.length}
        </span>
        <button type="button" className="aller" onClick={() => bouger(1)} aria-label="Salle suivante">
          →
        </button>
        <div className="choix ancres" role="group" aria-label="Page de droite">
          {(["salle", ...(d ? (["histoire"] as const) : []), "renvois"] as const).map((x) => (
            <button key={x} type="button" aria-pressed={volet === x} onClick={() => setVolet(x)}>
              {{ salle: "Salle", histoire: "Histoire", renvois: "Renvois" }[x]}
            </button>
          ))}
        </div>
      </div>
      {/* Les trois volets sont écrits, un seul est montré : on change sans rien recalculer. */}
      <section aria-live="polite" hidden={volet !== "salle"}>
        {s && d ? <SalleMj d={d} s={s} entite={entite} choisir={choisir} /> : (
          <>
            <h2 className="salle-nom">{vueJoueurs?.nom}</h2>
            {vueJoueurs?.lecture && <p className="a-lire">{vueJoueurs.lecture}</p>}
            {texte}
          </>
        )}
      </section>
      {d && (
        <section hidden={volet !== "histoire"}>
          {texte}
          <Histoire d={d} entite={entite} choisir={choisir} />
        </section>
      )}
      <section hidden={volet !== "renvois"}>
        {renvois}
      </section>
    </>
  );
  return <Carnet gauche={gauche} droite={droite} folios={[entite.folio, entite.folio + 1]} titres={[entite.nom, "Salle courante"]} />;
}

function PlanCourant({ graine, plan, mj, courante, h, ...reste }: { graine: string; plan: PlanVu; mj: boolean; courante: string; h: number; titre: string; onSalle: (id: string) => void; cle: string }) {
  const dessin = useMemo(() => dessinerPlan(graine, plan, mj, { courante, h }), [graine, plan, mj, courante, h]);
  return <CarteSvg dessin={dessin} {...reste} />;
}

function Danger({ n }: { n: number }) {
  return (
    <span className="danger" title={`Danger ${n} sur 5`}>
      <span className="etiq">Danger {n}</span>
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={i <= n ? "goutte plein" : "goutte"} aria-hidden="true" />
      ))}
    </span>
  );
}

function Rubrique({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="rubrique">
      <h3>{titre}</h3>
      <div>{children}</div>
    </div>
  );
}

function SalleMj({ d, s, entite, choisir }: { d: Donjon; s: Salle; entite: Entite; choisir: (id: string) => void }) {
  const atelier = useGeneres();
  const nom = (id: string) => {
    const x = d.salles.find((q) => q.id === id)!;
    return `${x.numero}. ${x.nom}`;
  };
  const vue = d.explorees.includes(s.id);
  // Les passages ordinaires d'abord : ils tiennent à plusieurs par ligne.
  const sorties = d.passages.filter((p) => p.de === s.id || p.vers === s.id).sort((a, b) => Number(!!a.secret) - Number(!!b.secret));
  return (
    <>
      <div className="salle-tete">
        <h2 className="salle-nom">
          {s.numero}. {s.nom}
        </h2>
        <Danger n={s.danger} />
      </div>
      <p className="a-lire">{s.lecture}</p>
      <div className="salle-actions">
        <button type="button" className="creer lieu" aria-pressed={vue} onClick={() => atelier?.explorer(entite.id, s.id)}>
          {vue ? "Explorée : la cacher aux joueurs" : "Marquer explorée"}
        </button>
        <button type="button" className="autre" title="Tirer un autre contenu pour cette salle" onClick={() => atelier?.autre(entite.id, s.id)}>
          Autre contenu
        </button>
      </div>
      {s.combat && (
        <Rubrique titre="Occupants">
          <Creatures groupes={s.combat.groupes} />
          <p>
            {point(s.combat.activite)} <span className="discret">Rencontre {LIBELLE_DIFFICULTE[s.combat.difficulte]}, {s.combat.px.toLocaleString("fr-FR")} PX sur {s.combat.budget.toLocaleString("fr-FR")}.</span>
          </p>
          <p>
            <b>Sans combat.</b> {point(s.combat.issue)}
          </p>
        </Rubrique>
      )}
      {s.piege && (
        <Rubrique titre="Piège">
          <p>
            <b>{s.piege.nom}.</b> Se déclenche ainsi : {point(s.piege.declencheur)} <b>Effet.</b> {point(s.piege.effet)}
          </p>
          <p>
            <b>Indice.</b> {point(s.piege.indice)} <b>Désamorcer.</b> {point(s.piege.desamorcer)} <span className="discret">{point(s.piege.pourquoi)}</span>
          </p>
        </Rubrique>
      )}
      {s.butin && (
        <Rubrique titre="Trésor">
          <ul className="simple">
            {s.butin.lignes.map((l) => (
              <li key={l}>{l}</li>
            ))}
            {s.butin.magie.map((id) => (
              <li key={id}>{ecrireObjet(OBJET[id]!)}</li>
            ))}
          </ul>
          <p className="discret">{point(s.butin.provenance)}</p>
        </Rubrique>
      )}
      {s.notes.length > 0 && (
        <Rubrique titre="À savoir">
          <ul className="simple">
            {s.notes.map((n) => (
              <li key={n}>{point(n)}</li>
            ))}
          </ul>
        </Rubrique>
      )}
      <Rubrique titre="Pourquoi">
        <p>{point(s.raison)}</p>
        {s.traces.map((t) => (
          <p key={t} className="discret">
            {point(t)}
          </p>
        ))}
      </Rubrique>
      <Rubrique titre="Sorties">
        <ul className="simple sorties">
          {sorties.map((p) => {
            const autre = p.de === s.id ? p.vers : p.de;
            return (
              <li key={p.id}>
                <button type="button" className="aller" onClick={() => choisir(autre)}>
                  {nom(autre)}
                </button>
                {p.porte?.verrou && <span className="frag-mj">verrouillée, DD {p.porte.verrou.dd}</span>}
                {p.secret && (
                  <>
                    <span className="frag-mj">passage caché, DD {p.secret.dd}</span>
                    <button type="button" className="autre" aria-pressed={!!p.secret.trouve} onClick={() => atelier?.trouver(entite.id, p.id)}>
                      {p.secret.trouve ? "Trouvé" : "Marquer trouvé"}
                    </button>
                  </>
                )}
              </li>
            );
          })}
          {d.acces
            .filter((x) => x.salle === s.id)
            .map((x) => (
              <li key={x.id}>
                Dehors : {x.nom.toLowerCase()}
                {x.secret && (
                  <button type="button" className="autre" aria-pressed={!!x.secret.trouve} onClick={() => atelier?.trouver(entite.id, x.id)}>
                    {x.secret.trouve ? "Trouvé" : "Marquer trouvé"}
                  </button>
                )}
              </li>
            ))}
        </ul>
      </Rubrique>
    </>
  );
}

function Histoire({ d, entite, choisir }: { d: Donjon; entite: Entite; choisir: (id: string) => void }) {
  const atelier = useGeneres();
  const autre = (element: string, libelle: string) => (
    <button type="button" className="autre" onClick={() => atelier?.autre(entite.id, element)}>
      {libelle}
    </button>
  );
  const ROLE = { principal: "Occupants", gardien: "Gardiens du fond", voisin: "Voisins" };
  return (
    <>
      <dl className="faits">
        {d.eres.map((e) => (
          <div key={e.titre}>
            <dt>{e.titre}</dt>
            <dd>{point(e.texte)}</dd>
          </div>
        ))}
        {d.occupants.map((o) => (
          <div key={o.role + o.peuplement}>
            <dt>{ROLE[o.role]}</dt>
            <dd>
              {o.nom.charAt(0).toUpperCase() + o.nom.slice(1)}, salles{" "}
              {o.salles.map((id, i) => (
                <span key={id}>
                  {i > 0 && ", "}
                  <button type="button" className="lien-salle" onClick={() => choisir(id)}>
                    {d.salles.find((s) => s.id === id)!.numero}
                  </button>
                </span>
              ))}
              . {point(o.pourquoi.charAt(0).toUpperCase() + o.pourquoi.slice(1))} {point(o.ecologie)}
            </dd>
          </div>
        ))}
      </dl>
      <div className="actions">
        {autre("nom", "Autre nom")}
        {autre("occupants", "Autres occupants")}
        {autre("histoire", "Autre histoire")}
        {autre("plan", "Autre plan")}
      </div>
      <p className="discret espace">
        Prévu pour {d.personnages} personnages de niveau {d.niveau}. <kbd>Ctrl</kbd> <kbd>Z</kbd> annule le dernier geste.
      </p>
    </>
  );
}
