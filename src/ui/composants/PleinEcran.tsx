import { useEffect } from "react";
import { CarteSvg } from "../cartes/CarteSvg";
import { avecPapillon, type Dessin } from "../cartes/toile";

/** La carte seule, version joueurs, sans aucun élément d'interface. Échap ou M pour sortir (géré par App). */
export function PleinEcran({ dessiner, titre, fermer }: { dessiner: () => Dessin; titre: string; fermer: () => void }) {
  useEffect(() => {
    // Plein écran du navigateur quand il l'accepte ; sinon la carte remplit la fenêtre.
    void document.documentElement.requestFullscreen?.().catch(() => undefined);
    // En plein écran, Échap est pris par le navigateur : on suit sa sortie.
    let entre = false;
    const suivre = () => {
      if (document.fullscreenElement) entre = true;
      else if (entre) fermer();
    };
    document.addEventListener("fullscreenchange", suivre);
    return () => {
      document.removeEventListener("fullscreenchange", suivre);
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, [fermer]);
  return (
    <div className="plein-ecran">
      <CarteSvg dessin={avecPapillon(dessiner())} titre={titre} boutons={false} />
    </div>
  );
}
