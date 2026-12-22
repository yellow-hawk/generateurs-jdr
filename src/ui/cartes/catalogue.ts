// Les cartes qu'on peut ouvrir : un relevé et une carte de guilde pour la région, un plan par donjon.
// Tout est calculé sur le carnet complet, puis réduit à la vue demandée avant d'être dessiné.
import type { Entite } from "../../core/types";
import { filtrerPourVue, type ContenuMonde, type Vue } from "../../core/vue";
import { planVu } from "../../core/donjon";
import { carteGuilde, editeur, notesDeMarge } from "../../gen/carte/guilde";
import { regionDe } from "../../gen/carte/region";
import { occupantsDe } from "../../gen/donjon/rediger";
import { de } from "../../gen/francais";
import { PEUPLEMENT } from "../../gen/rencontre/peuplements";
import { dessinerGuilde } from "./guilde";
import { dessinerPlan } from "./plan";
import { dessinerReleve } from "./releve";
import type { Dessin } from "./toile";

export interface CarteDispo {
  id: string;
  sorte: "releve" | "guilde" | "plan";
  titre: string;
  detail: string;
  /** Page du carnet qui en parle. */
  page?: string;
  /** Donjon représenté. */
  donjon?: string;
  /** Absent : le donjon n'a pas encore de plan, ou les joueurs n'en ont rien vu. */
  dessiner?: (bas?: boolean) => Dessin;
  /** Ce que la version joueurs ne montre pas (MJ seulement). */
  caches: [titre: string, texte: string][];
}

/** Un dessin par taille d'écran. */
const parTaille = (f: (bas: boolean) => Dessin): ((bas?: boolean) => Dessin) => {
  const r: Partial<Record<"bas" | "haut", Dessin>> = {};
  return (bas = false) => (r[bas ? "bas" : "haut"] ??= f(bas));
};
/** Sur un écran bas, les cartes s'affichent aux quatre cinquièmes : les écritures grossissent d'autant. */
const GROS = 1.18;
const memo = <T>(f: () => T): (() => T) => {
  let r: { v: T } | undefined;
  return () => (r ??= { v: f() }).v;
};

export function cartesDe(contenu: ContenuMonde, vue: Vue): CarteDispo[] {
  const mj = vue === "mj";
  const vu = filtrerPourVue(contenu, vue);
  const { graine } = contenu.monde;
  // Pages « carte » du carnet : leur lien dit ce qu'elles représentent.
  const pages = vu.entites.filter((e) => e.type === "carte").sort((x, y) => x.folio - y.folio);
  const types = new Map(contenu.entites.map((e) => [e.id, e]));
  const lien = (e: Entite, nature: string) => vu.liens.find((l) => l.de === e.id && l.nature === nature);
  const pageGuilde = pages.find((p) => lien(p, "vendue-par"));
  const planDe = (id: string) => pages.find((p) => lien(p, "represente")?.vers === id);
  const pageReleve = pages.find((p) => p !== pageGuilde && types.get(lien(p, "represente")?.vers ?? "")?.type !== "donjon");
  const notes = (e?: Entite): [string, string][] => (mj && Array.isArray(e?.donnees.cache) ? (e.donnees.cache as [string, string][]) : []);

  const region = memo(() => regionDe(contenu));
  const guilde = memo(() => carteGuilde(contenu, vue));
  const nomGuilde = editeur(contenu);
  const occupes = mj ? contenu.entites.filter((e) => e.donnees.donjon) : [];
  const occ = (e: Entite) => PEUPLEMENT[e.donnees.donjon!.occupants.find((o) => o.role === "principal")!.peuplement]!;

  const out: CarteDispo[] = [
    {
      id: pageReleve?.id ?? "releve", sorte: "releve", titre: pageReleve?.nom ?? "Relevé d'exploration", ...(pageReleve ? { page: pageReleve.id } : {}),
      detail: "Dessiné à la plume au fil de la marche. Ratures, notes de marge, zones jamais vues laissées au crayon.",
      dessiner: parTaille((bas) => {
        const r = region();
        return dessinerReleve({ k: bas ? GROS : 1, graine, region: r, notes: notesDeMarge(contenu, r), mj, secrets: occupes.filter((e) => !e.mjSeul).map((e) => ({ lieu: e.id, texte: occ(e).court })) });
      }),
      caches: mj
        ? [
            ...region().points.filter((p) => p.reserve).map((p): [string, string] => [p.nom, "les joueurs n'en ont pas entendu parler"]),
            ...region().galeries.map((g): [string, string] => ["Galerie cachée", g.texte.charAt(0).toLowerCase() + g.texte.slice(1)]),
            ...occupes.map((e): [string, string] => [e.nom, `occupants : ${occ(e).nom}`]), ...notes(pageReleve),
          ]
        : [],
    },
    {
      id: pageGuilde?.id ?? "guilde", sorte: "guilde", titre: pageGuilde?.nom ?? (nomGuilde ? `Carte ${de(nomGuilde)}` : "Carte des Arpenteurs"), ...(pageGuilde ? { page: pageGuilde.id } : {}),
      detail: `Gravée, coloriée à la main, ${/\d+ p[ao]/.exec(guilde().vente)?.[0] ?? "vendue"} au comptoir.${mj ? " Elle ment là où ça arrange la guilde." : ""}`,
      dessiner: parTaille((bas) => dessinerGuilde(graine, guilde(), bas ? GROS : 1)),
      caches: [...(guilde().erreurs ?? []).map((e): [string, string] => [e.titre, `${e.verite}. ${e.motif.charAt(0).toUpperCase()}${e.motif.slice(1)}. ${e.dd}`]), ...notes(pageGuilde)],
    },
  ];
  for (const e of vu.entites.filter((x) => x.type === "donjon").sort((x, y) => x.folio - y.folio)) {
    const p = planDe(e.id);
    const d = mj ? e.donnees.donjon : undefined;
    const plan = d ? planVu(d, "mj", occupantsDe) : e.donnees.plan;
    if (!plan && !p) continue;
    const titreCarte = p?.nom ?? `Plan ${de(e)}`;
    out.push({
      id: p?.id ?? `plan-${e.id}`, sorte: "plan", titre: titreCarte, donjon: e.id, ...(p ? { page: p.id } : {}),
      detail: d ? `${d.salles.length} salles, de l'entrée vers le fond, ${d.explorees.length} explorée${d.explorees.length > 1 ? "s" : ""}. Plus de couches de lavis, plus de danger.` : plan ? "Relevé au pas, salle après salle." : "Pas encore de plan.",
      ...(plan && plan.salles.length ? { dessiner: parTaille((bas) => dessinerPlan(e.graine, plan, mj, { titre: e.nom, h: bas ? 600 : 720 })) } : {}),
      caches: d
        ? [
            ...d.passages.filter((x) => x.secret).map((x): [string, string] => [`Passage caché${x.secret!.trouve ? " (trouvé)" : ""}`, `${nomSalle(d, x.de)} vers ${nomSalle(d, x.vers)}, Intelligence (Investigation) DD ${x.secret!.dd}`]),
            ...d.acces.filter((x) => x.secret).map((x): [string, string] => [x.nom, `débouche dans ${nomSalle(d, x.salle)}`]),
            ...d.salles.filter((s) => s.piege).map((s): [string, string] => [s.piege!.nom, nomSalle(d, s.id)]),
            ...notes(p),
          ]
        : notes(p),
    });
  }
  return out;
}

const nomSalle = (d: { salles: { id: string; numero: number; nom: string }[] }, id: string): string => {
  const s = d.salles.find((x) => x.id === id)!;
  return `${s.numero}. ${s.nom}`;
};
