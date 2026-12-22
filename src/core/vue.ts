// Ce que chaque version du carnet a le droit de voir.
// Seul endroit où les secrets sont filtrés : l'interface ne reçoit que le résultat,
// donc rien de réservé au MJ n'atteint la page en version joueurs.
import { planVu } from "./donjon";
import type { Apparence, Detail } from "./pnj";
import type { CaseVide, DonneesEntite, Entite, Fragment, Lien, Monde, Texte } from "./types";

export type Vue = "joueurs" | "mj";

export interface ContenuMonde {
  monde: Monde;
  entites: Entite[];
  liens: Lien[];
  cases: CaseVide[];
}

/** Réserve durable : une page née d'ici l'est aussi. */
export function reserveTransmise(e: Entite): boolean {
  return e.mjSeul === true || e.type === "amelioration";
}

/**
 * Une page entière est réservée au MJ si elle est marquée, si c'est une amélioration (notes de séance),
 * ou si c'est un donjon généré où le groupe n'est pas encore entré, et dont il n'a jamais entendu parler.
 */
export function pageReservee(e: Entite): boolean {
  return reserveTransmise(e) || (!!e.donnees.donjon && !e.donnees.donjon.connu && e.donnees.donjon.explorees.length === 0);
}

export function versFragments(t: Texte): Fragment[] {
  return Array.isArray(t) ? t : [t];
}

export function texteFragment(f: Fragment): string {
  return typeof f === "string" ? f : f.texte;
}

export function fragmentReserve(f: Fragment): boolean {
  return typeof f !== "string" && f.mjSeul === true;
}

/** Apparence vue par les joueurs : détails visibles seulement, sans leur cause ni leur source. */
function apparencePublique(a: Apparence): Apparence {
  const montrer = (l: Detail[]) => l.filter((x) => x.visible === "joueurs").map((x): Detail => ({ texte: x.texte, visible: "joueurs" }));
  const { peuple, genre, age, ageHumain, carrure, cheveux, tenue, mine, visage } = a;
  return { peuple, genre, age, ageHumain, carrure, cheveux, tenue, marques: montrer(a.marques), objets: montrer(a.objets), ...(mine ? { mine } : {}), ...(visage ? { visage } : {}) };
}

/** Contenu visible dans la version demandée. */
export function filtrerPourVue(c: ContenuMonde, vue: Vue): ContenuMonde {
  if (vue === "mj") return c;

  const reservees = new Set(c.entites.filter(pageReservee).map((e) => e.id));
  // Un fragment qui cite une page réservée est réservé lui aussi, même sans marque.
  const citeReservee = (t: string) => [...t.matchAll(/\[\[([^\]|]+)\|/g)].some((m) => reservees.has(m[1]!));
  const filtrerTexte = (t: Texte): Fragment[] =>
    versFragments(t).filter((f) => !fragmentReserve(f) && !citeReservee(texteFragment(f)));

  // Liste blanche : un champ inconnu (ajouté par un générateur) reste chez le MJ tant qu'il n'est pas repris ici.
  const filtrerDonnees = (d: DonneesEntite): DonneesEntite => {
    const out: DonneesEntite = {};
    if (d.vide) out.vide = true;
    if (d.resume) {
      const r = filtrerTexte(d.resume);
      if (r.length) out.resume = r;
    }
    if (d.texte) out.texte = d.texte.map(filtrerTexte).filter((p) => p.length > 0);
    if (d.faits) out.faits = d.faits.filter((f) => !f.mjSeul && !citeReservee(f.valeur)).map(({ libelle, valeur }) => ({ libelle, valeur }));
    if (d.donjon?.explorees.length) {
      // Un plan abîmé ne doit pas empêcher d'ouvrir le carnet : les joueurs voient la page sans plan.
      try {
        out.plan = planVu(d.donjon, "joueurs");
      } catch {
        delete out.plan;
      }
    }
    if (d.apparence) out.apparence = apparencePublique(d.apparence);
    return out;
  };

  const recents = c.monde.recents.filter((id) => !reservees.has(id));
  const visible = (id: string | undefined) => (id && !reservees.has(id) ? id : undefined);
  return {
    monde: {
      ...c.monde,
      recents,
      lieuDuGroupe: visible(c.monde.lieuDuGroupe),
      pageOuverte: visible(c.monde.pageOuverte) ?? recents[0],
    },
    entites: c.entites.filter((e) => !reservees.has(e.id)).map((e) => ({ ...e, donnees: filtrerDonnees(e.donnees) })),
    liens: c.liens.filter((l) => !l.mjSeul && !reservees.has(l.de) && !reservees.has(l.vers)),
    cases: c.cases.filter((x) => !x.mjSeul && !reservees.has(x.surEntite)),
  };
}
