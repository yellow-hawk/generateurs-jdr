import type { CSSProperties, MouseEvent, ReactNode } from "react";
import type { Entite, Texte } from "../../core/types";
import { fragmentReserve, texteFragment, versFragments } from "../../core/vue";
import { routeVersHash, useCarnet } from "../contexte";

/** Lien vers une page du carnet : coup de pinceau du pigment du type sous le mot. */
export function LienCarnet({ entite, children, secret }: { entite: Entite; children?: ReactNode; secret?: boolean }) {
  const { aller } = useCarnet();
  const cible = { ecran: "page", id: entite.id } as const;
  const clic = (e: MouseEvent) => {
    e.preventDefault();
    aller(cible);
  };
  return (
    <a className={`l ${secret ? "secret" : entite.type}`} href={routeVersHash(cible)} onClick={clic}>
      {children ?? entite.nom}
    </a>
  );
}

const RENVOI_EN_LIGNE = /\[\[([^\]|]+)\|([^\]]+)\]\]/g;

/** Paragraphe : les morceaux réservés au MJ sont à la garance (en version joueurs, ils n'arrivent pas jusqu'ici). */
export function TexteRiche({ texte }: { texte: Texte }) {
  return (
    <>
      {versFragments(texte).map((f, i) =>
        fragmentReserve(f) ? (
          <span key={i} className="frag-mj">
            <AvecRenvois texte={texteFragment(f)} />
          </span>
        ) : (
          <AvecRenvois key={i} texte={texteFragment(f)} />
        ),
      )}
    </>
  );
}

/** Renvois en ligne : « [[odile-varenne|Odile]] » devient un lien vers la page. */
function AvecRenvois({ texte }: { texte: string }) {
  const { entites } = useCarnet();
  const morceaux: ReactNode[] = [];
  let dernier = 0;
  for (const m of texte.matchAll(RENVOI_EN_LIGNE)) {
    const [tout, id, libelle] = m;
    morceaux.push(texte.slice(dernier, m.index));
    const e = entites.get(id!);
    morceaux.push(
      e ? (
        <LienCarnet key={m.index} entite={e}>
          {libelle}
        </LienCarnet>
      ) : (
        libelle
      ),
    );
    dernier = m.index + tout.length;
  }
  morceaux.push(texte.slice(dernier));
  return <>{morceaux}</>;
}

/** Emplacement du portrait (lot D5) : un rond de papier lavé du pigment, avec les initiales. */
export function Vignette({ entite, taille = 46 }: { entite: Entite; taille?: number }) {
  const initiales = entite.nom
    .split(/[\s-]+/)
    .filter((m) => /^[A-ZÀ-Ý]/.test(m))
    .slice(0, 2)
    .map((m) => m[0])
    .join("");
  return (
    <span className={`vign ${entite.type}`} style={{ "--taille": `${taille}px` } as CSSProperties} aria-hidden="true">
      {initiales}
    </span>
  );
}
