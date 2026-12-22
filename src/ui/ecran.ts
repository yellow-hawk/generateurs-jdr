import { useSyncExternalStore } from "react";

const REQUETE = "(max-height: 820px)";
const media = () => (typeof matchMedia === "function" ? matchMedia(REQUETE) : undefined);

/** Écran d'ordinateur portable : peu de hauteur, donc des cartes plus petites. */
export const useEcranBas = (): boolean =>
  useSyncExternalStore(
    (suivre) => {
      const m = media();
      m?.addEventListener("change", suivre);
      return () => m?.removeEventListener("change", suivre);
    },
    () => media()?.matches ?? false,
    () => false,
  );
