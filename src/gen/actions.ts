// Écriture des donjons, rencontres, trésors et lieux dans le carnet. Les générateurs restent purs, la base est touchée ici.
import { creerPageVide, reecrirePage, remplirCase, type Redacteur, type Redaction } from "../core/monde";
import type { BaseCarnet } from "../core/stockage";
import type { CaseVide, Entite, TypeEntite } from "../core/types";
import type { ContenuMonde } from "../core/vue";
import type { ContraintesDonjon } from "./donjon/generer";
import { ecrireDonjon } from "./donjon/rediger";
import { ecrireLieu, type ContraintesLieu } from "./lieu/generer";
import { remplirCasePnj } from "./pnj/actions";
import { ContrainteImpossible } from "./pnj/erreurs";
import type { Regle } from "./regles";
import { ecrireRencontre, type ContraintesRencontre } from "./rencontre/generer";
import { ecrireTresor, type ContraintesTresor } from "./tresor/generer";

export interface Reglages {
  donjon: ContraintesDonjon;
  rencontre: ContraintesRencontre;
  objet: ContraintesTresor;
  lieu: ContraintesLieu;
}
export type TypeGenere = keyof Reglages;
export const TYPES_GENERES: readonly TypeEntite[] = ["donjon", "rencontre", "objet", "lieu"] satisfies TypeGenere[];
export const estGenere = (t: TypeEntite): t is TypeGenere => TYPES_GENERES.includes(t);

export interface Demande<T extends TypeGenere = TypeGenere> {
  type: T;
  page?: string;
  contraintes?: Reglages[T];
  variante?: number;
}

/** La page que donneraient ces réglages, sans rien écrire. */
export function rediger(type: TypeGenere, x: { contenu: ContenuMonde; graine: string; page?: string; cas?: CaseVide; contraintes?: object }): Redaction & { regles: Regle[] } {
  const page = x.cas?.surEntite ?? x.page;
  switch (type) {
    case "donjon":
      return ecrireDonjon({ contenu: x.contenu, graine: x.graine, page, contraintes: x.contraintes });
    case "rencontre":
      return ecrireRencontre(x);
    case "objet":
      return ecrireTresor(x);
    case "lieu":
      return ecrireLieu(x);
  }
}

const redacteur = (type: TypeGenere, o: { page?: string; contraintes?: object } = {}): Redacteur => ({ contenu, graine, cas }) => rediger(type, { contenu, graine, cas, ...o });

export const creerPage = (db: BaseCarnet, mondeId: string, d: Demande): Promise<Entite> =>
  creerPageVide(db, mondeId, d.type, "", d.page ? { a: d.page, nature: "attache", libelle: "" } : undefined, { variante: d.variante, rediger: redacteur(d.type, { page: d.page, contraintes: d.contraintes }) });

/** « Créer ici » : la case choisit son générateur. Une faction ou une carte reste une page vide. */
export function remplir(db: BaseCarnet, c: Pick<CaseVide, "id" | "type" | "role">): Promise<Entite | undefined> {
  if (c.type === "pnj") {
    const metier = /^metier:(.+)$/.exec(c.role ?? "")?.[1];
    // Le métier annoncé d'abord ; si la place est prise, quelqu'un d'autre du lieu.
    return metier ? remplirCasePnj(db, c.id, { metier }).catch((e: unknown) => (e instanceof ContrainteImpossible ? remplirCasePnj(db, c.id) : Promise.reject(e as Error))) : remplirCasePnj(db, c.id);
  }
  return remplirCase(db, c.id, estGenere(c.type) ? redacteur(c.type) : undefined);
}

/** Liens et cases posés par chaque élément : seuls ceux-là changent avec lui. */
const SOURCES: Record<string, string[]> = { provenance: ["provenance"], creatures: ["creatures", "attaches"], occupants: ["occupants", "attaches"], genre: ["genre"] };

/** Page déjà née d'une case de cette page. */
const suiteDe = (contenu: ContenuMonde, e: Entite, regle: string): Entite | undefined =>
  contenu.entites.find((x) => x.graine.startsWith(`${e.graine}/`) && x.graine.endsWith(`-${regle}`));

/** « Autre » : tire à nouveau un seul élément. Le reste de la page garde sa graine. */
export function autre(db: BaseCarnet, id: string, element: string): Promise<Entite> {
  return reecrirePage(db, id, SOURCES[element] ?? [], (contenu, e) => {
    const d = e.donnees;
    const plus = (t: Record<string, number>) => ({ ...t, [element]: (t[element] ?? 0) + 1 });
    const sans = { ...contenu, entites: contenu.entites.filter((x) => x.id !== e.id) };
    if (d.donjon) return ecrireDonjon({ contenu: sans, graine: e.graine, avant: { donjon: d.donjon, nom: e.nom, donnees: d }, tirages: plus(d.donjon.tirages) });
    if (d.rencontre) {
      if (element === "creatures") {
        const suite = suiteDe(contenu, e, "butin");
        if (suite) throw new ContrainteImpossible("element-verrouille", "element", `Ce qu'ils portent est déjà écrit (${suite.nom}). Annulez-le d'abord (Ctrl+Z).`);
      }
      return ecrireRencontre({ contenu: sans, graine: e.graine, avant: d.rencontre, tirages: plus(d.rencontre.tirages) });
    }
    if (d.tresor) return ecrireTresor({ contenu: sans, graine: e.graine, avant: d.tresor, tirages: plus(d.tresor.tirages) });
    if (d.lieu) return ecrireLieu({ contenu: sans, graine: e.graine, avant: d.lieu, tirages: plus(d.lieu.tirages) });
    throw new Error(`Rien à tirer à nouveau sur cette page : ${e.nom}`);
  });
}

/** Donne un plan à un donjon écrit à la main ou créé vide. Son texte et ses liens restent. */
export const equiper = (db: BaseCarnet, id: string, contraintes?: ContraintesDonjon): Promise<Entite> =>
  reecrirePage(db, id, ["attaches", "occupants"], (contenu, e) =>
    ecrireDonjon({ contenu: { ...contenu, entites: contenu.entites.filter((x) => x.id !== e.id) }, graine: e.graine, contraintes, avant: { nom: e.nom, donnees: e.donnees } }),
  );

/** Le groupe a vu cette salle (ou finalement non). Un passage secret qui y mène seul est trouvé avec elle. */
export const explorer = (db: BaseCarnet, id: string, salle: string): Promise<Entite> =>
  modifierDonjon(db, id, (d) => {
    const vue = d.explorees.includes(salle);
    d.explorees = vue ? d.explorees.filter((x) => x !== salle) : [...d.explorees, salle];
    if (!vue && d.salles.find((s) => s.id === salle)?.secrete) for (const p of d.passages) if (p.secret && p.vers === salle) p.secret.trouve = true;
  });

/** Un passage secret est trouvé (ou caché à nouveau). */
export const trouver = (db: BaseCarnet, id: string, passage: string): Promise<Entite> =>
  modifierDonjon(db, id, (d) => {
    const s = d.passages.find((p) => p.id === passage)?.secret ?? d.acces.find((a) => a.id === passage)?.secret;
    if (s) s.trouve = !s.trouve;
  });

const modifierDonjon = (db: BaseCarnet, id: string, changer: (d: NonNullable<Entite["donnees"]["donjon"]>) => void): Promise<Entite> =>
  reecrirePage(db, id, [], (_, e) => {
    const donjon = structuredClone(e.donnees.donjon);
    if (!donjon) throw new Error(`Pas de plan sur cette page : ${e.nom}`);
    changer(donjon);
    return { nom: e.nom, donnees: { ...e.donnees, donjon }, liens: [], cases: [] };
  });

/** Le groupe est passé par ce lieu, ou finalement non : le relevé d'exploration le montre. */
export const visiter = (db: BaseCarnet, id: string): Promise<Entite> =>
  reecrirePage(db, id, [], (contenu, e) => {
    const { visite, ...reste } = e.donnees;
    const rang = 1 + contenu.entites.reduce((m, x) => Math.max(m, x.donnees.visite ?? 0), 0);
    return { nom: e.nom, donnees: visite === undefined ? { ...e.donnees, visite: rang } : reste, liens: [], cases: [] };
  });
