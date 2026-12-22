// Carnets enregistrés avant le passage aux règles 2024 : leurs blocs (SRD 5.1) sont réécrits au format et aux valeurs 5.2.1,
// et les demi-orcs deviennent des orcs. Sert à l'ouverture de la base et à l'import d'un fichier.
import { PEUPLES, type BlocStats, type IdPeuple } from "../../core/pnj";
import { METIERS } from "../pnj/metiers";
import { construireBloc } from "./bloc";
import { PROFILS } from "./profils";

type Objet = Record<string, unknown>;
const estObjet = (v: unknown): v is Objet => typeof v === "object" && v !== null && !Array.isArray(v);

/** Noms des profils tels que l'ancienne version les écrivait. */
const ANCIENS_NOMS: Record<string, string> = {
  malfrat: "malfrat", malfrate: "malfrat", vétéran: "veteran", vétérane: "veteran", acolyte: "acolyte",
};

function profilDepuisNom(nom: string): string | undefined {
  const n = nom.toLowerCase();
  return ANCIENS_NOMS[n] ?? Object.values(PROFILS).find((p) => p.m.toLowerCase() === n || p.f.toLowerCase() === n)?.id;
}

/** Bloc refait depuis le profil ; undefined si on ne le reconnaît pas (l'ancien est alors retiré plutôt que mal affiché). */
function refaire(stats: Objet, pnj: Objet | undefined): BlocStats | undefined {
  const nature = String(stats.nature ?? "").replace("demi-orc", "orc");
  const profil = typeof pnj?.profil === "string" && PROFILS[pnj.profil] ? pnj.profil : profilDepuisNom(String(stats.profil ?? ""));
  if (!profil) return undefined;
  const lu = /\(([^)]+)\)/.exec(nature)?.[1] ?? "humain";
  const peuple = ((pnj?.peuple as string | undefined) ?? PEUPLES.find((p) => lu.startsWith(p.slice(0, 3)))) as IdPeuple | undefined;
  const genre = pnj?.genre === "f" || pnj?.genre === "m" ? pnj.genre : /e$/.test(lu) && !["elfe", "gnome"].includes(lu) ? "f" : "m";
  const m = METIERS[String(pnj?.metier)];
  return construireBloc({ profil, peuple: PEUPLES.includes(peuple as IdPeuple) ? (peuple as IdPeuple) : "humain", genre, alignement: nature.split("), ")[1] ?? "neutre", arme: m?.arme, formation: m?.formation });
}

/** Met à jour les données d'une page. Rend l'objet reçu s'il n'y a rien à changer. */
export function moderniser(donnees: unknown): unknown {
  if (!estObjet(donnees)) return donnees;
  const ancienBloc = estObjet(donnees.stats) && donnees.stats.version !== 2;
  const pnj = estObjet(donnees.pnj) ? donnees.pnj : undefined;
  const demiOrc = pnj?.peuple === "demi-orc" || (estObjet(donnees.apparence) && donnees.apparence.peuple === "demi-orc");
  if (!ancienBloc && !demiOrc) return donnees;
  const femme = pnj?.genre === "f";
  const d = (demiOrc ? JSON.parse(JSON.stringify(donnees).replaceAll("Demi-orc,", femme ? "Orque," : "Orc,").replaceAll('"demi-orc"', '"orc"')) : { ...donnees }) as Objet;
  if (estObjet(d.stats)) {
    const bloc = refaire(d.stats, estObjet(d.pnj) ? d.pnj : undefined);
    if (bloc) d.stats = JSON.parse(JSON.stringify(bloc));
    else delete d.stats;
  }
  return d;
}
