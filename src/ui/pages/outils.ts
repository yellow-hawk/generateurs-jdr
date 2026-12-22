import type { Entite } from "../../core/types";

/** Texte sans les renvois en ligne : « [[id|Odile]] » devient « Odile ». */
export function texteBrut(t: string): string {
  return t.replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1");
}

/** Première phrase du résumé, pour les listes. */
export function accroche(e: Entite): string {
  const r = e.donnees.resume ? texteBrut(e.donnees.resume) : "";
  return r.split(/(?<=\.)\s/)[0]?.replace(/\.$/, "") ?? "";
}

/** « Humaine, 46 ans » devient « humaine, 46 ans » (les noms propres suivants restent intacts). */
export function minusculeInitiale(t: string): string {
  return t.charAt(0).toLowerCase() + t.slice(1);
}
