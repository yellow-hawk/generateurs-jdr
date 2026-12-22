// Une page ou une carte qui échoue ne doit jamais rendre l'application blanche en pleine partie.
import { Component, type ReactNode } from "react";
import type { Vue } from "../../core/vue";

interface Props {
  /** Change : on réessaie (autre page, autre vue, carnet modifié). */
  cle: unknown;
  /** Les joueurs lisent un message qui ne nomme rien. */
  vue: Vue;
  quoi: "page" | "carte";
  children: ReactNode;
  /** Sous le message. */
  sortie?: ReactNode;
}

export class Garde extends Component<Props, { cle: unknown; erreur?: Error }> {
  override state: { cle: unknown; erreur?: Error } = { cle: this.props.cle };

  static getDerivedStateFromError(erreur: unknown) {
    return { erreur: erreur instanceof Error ? erreur : new Error(String(erreur)) };
  }
  static getDerivedStateFromProps(p: Props, s: { cle: unknown; erreur?: Error }) {
    return p.cle === s.cle ? null : { cle: p.cle, erreur: undefined };
  }

  override render() {
    const { erreur } = this.state;
    const { vue, quoi, children, sortie } = this.props;
    if (!erreur) return children;
    return (
      <div className="panne" role="alert">
        <p>{quoi === "carte" ? "Cette carte n'est pas disponible pour l'instant." : "Cette page n'est pas disponible pour l'instant."}</p>
        {vue === "mj" && (
          <p className="discret">
            Le carnet n'est pas touché. Ctrl+Z annule le dernier geste. Détail : {erreur.message}
          </p>
        )}
        {sortie}
      </div>
    );
  }
}
