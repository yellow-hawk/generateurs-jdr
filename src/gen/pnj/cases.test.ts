// Chaque case vide que les tables peuvent ouvrir est remplie 50 fois : la page créée ne doit jamais la contredire.
import { describe, expect, it } from "vitest";
import { construireExemple } from "../../core/exemple";
import type { CaseVide, Entite } from "../../core/types";
import type { ContenuMonde } from "../../core/vue";
import { attenteDe, regleDeCase, SUITES } from "./attentes";
import { ContrainteImpossible } from "./erreurs";
import { METIERS } from "./metiers";
import { ranger } from "./pnj.test";
import { genererPnj, regenererPnj, type PnjEcrit } from "./rediger";
import { SECRETS } from "./passes";

/** L'exemple, plus un second bourg et ce qui manque pour que chaque métier existe quelque part. */
function monde(): ContenuMonde {
  const c: ContenuMonde = construireExemple();
  const lieu = (id: string, nom: string, resume: string, dans?: string) => {
    c.entites.push({ id, mondeId: c.monde.id, type: "lieu", nom, donnees: { resume }, creeSeance: 1, graine: `t/${id}`, folio: c.monde.prochainFolio });
    c.monde.prochainFolio += 2;
    if (dans) c.liens.push({ id: `t-${id}`, mondeId: c.monde.id, de: id, vers: dans, nature: "se-trouve-a", libelle: "au bourg" });
  };
  lieu("port", "Hautemare", "Bourg au bord de la rivière, avec un péage, des landes, un quai et une vieille mine.");
  lieu("auberge", "Auberge du Pont", "Auberge sans patron.", "port");
  lieu("taverne", "La Rame", "Taverne du quai.", "port");
  lieu("temple", "Temple de la Cendre", "Temple de pierre grise.", "port");
  lieu("chateau", "Château de Brume", "Château au-dessus des bois.");
  lieu("tour", "Tour de Verre", "Tour isolée.");
  return c;
}
const PAGES = ["port", "gue-sombre", "les-ecorces", "charbonniere-combe", "bois-vieille-coupe", "auberge", "temple", "chateau", "tour", "compagnie-charbon"];

interface Situation {
  contenu: ContenuMonde;
  autre: Entite;
  parent: PnjEcrit;
  cas: CaseVide;
}
/** Une situation par case possible : un PNJ généré qui l'ouvre. */
function situations(): Map<string, Situation> {
  const vues = new Map<string, Situation>();
  const essayer = (graine: string, page: string, metier?: string) => {
    const contenu = monde();
    let parent: PnjEcrit;
    try {
      parent = genererPnj({ contenu, graine, page, contraintes: metier ? { metier } : undefined });
    } catch (e) {
      if (e instanceof ContrainteImpossible) return;
      throw e;
    }
    const autre = ranger(contenu, parent, "autre", graine);
    for (const cas of contenu.cases) {
      if (cas.surEntite !== "autre" || cas.type !== "pnj") continue;
      const regle = regleDeCase(cas, parent.choix)!;
      if (!vues.has(regle)) vues.set(regle, { contenu, autre, parent, cas });
    }
  };
  for (const m of Object.values(METIERS)) for (const page of PAGES) for (let i = 0; i < 8 && (m.cases ?? []).some((c) => !vues.has(`metier:${m.id}:${c.role}`)); i++) essayer(`s/${m.id}/${page}/${i}`, page, m.id);
  const secrets = Object.values(SECRETS).filter((s) => s.attend?.type === "pnj");
  for (let i = 0; i < 12000 && secrets.some((s) => !vues.has(`secret:${s.id}`)); i++) essayer(`t/${i}`, PAGES[i % PAGES.length]!);
  return vues;
}

const eq = (p: PnjEcrit) => p.donnees.apparence!.ageHumain;
const SEDENTAIRE = "lignee";
/** Attendus écrits à la main d'après les libellés, sans relire les tables. */
const ATTENDUS: Record<string, (p: PnjEcrit, x: PnjEcrit) => unknown> = {
  "secret:contrebande-vendus": (p) => p.choix.genre === "m" && !["lignee", "guet", "temple", "comptes"].includes(p.choix.passe.id) && p.choix.secret.id !== "bagne-evade",
  "secret:fievre-malade": (p, x) => p.choix.statut === "cache" && p.choix.lieu === x.choix.lieu && p.choix.motivation.id.startsWith("c-") && p.choix.relations.length === 0,
  "secret:seigneur-enfant": (p, x) => eq(p) <= 25 && eq(x) - eq(p) >= 16 && !["rue", "temple", "famine", "exil", "ruine"].includes(p.choix.passe.id),
  "secret:deuil-seconde": (p, x) => eq(x) - eq(p) >= 12,
  "secret:soldat-ordre": (p, x) => eq(x) - eq(p) >= 9,
  "secret:famine-terre": (p, x) => p.choix.genre === "m" && eq(p) - eq(x) >= 16 && p.choix.peuple === x.choix.peuple && p.choix.famille === x.choix.famille,
  "secret:copiste-prison": (p, x) => p.choix.statut === "retenu" && p.choix.lieu === x.choix.secret.cible && ["ecrivain", "mage", "notaire"].includes(p.choix.metier) && eq(p) >= 49,
  "secret:exil-banni": (p, x) => p.choix.peuple === x.choix.peuple,
  "secret:exil-guetteur": (p, x) => p.choix.peuple === x.choix.peuple && p.choix.genre === "m",
  "secret:naufrage-barre": (p) => p.choix.genre === "f",
  "secret:guet-innocent": (p) => p.choix.genre === "f" && eq(p) <= 46,
  "secret:routes-remede": (p) => p.choix.genre === "m" && eq(p) >= 25,
  "secret:renvoi-modeles": (p, x) => p.choix.metier === x.choix.metier && eq(p) - eq(x) >= 10,
  "secret:temple-noble": (p, x) => p.choix.peuple === x.choix.peuple && eq(p) > eq(x),
  "secret:lignee-adopte": (p, x) => eq(p) - eq(x) >= 12,
  "secret:deux-peuples-mere": (p, x) => eq(p) - eq(x) >= 12,
  "secret:chasse-louve": (p) => ["berger", "fermier"].includes(p.choix.metier),
  "secret:deuil-vide": (p) => p.choix.metier === "fossoyeur",
  "secret:disciple-serment": (p) => !p.choix.faction,
  "secret:lignee-tribut": (p, x) => p.choix.faction === x.choix.secret.cible,
  "secret:comptes-espion": (p, x) => p.choix.faction === x.choix.secret.cible,
  "metier:ermite:habitue": (p) => p.choix.metier !== "ermite",
  "metier:musicien:rival": (p, x) => p.choix.metier === "musicien" && !p.cases.some((c) => c.libelle === x.cases.find((y) => y.role === "rival")!.libelle),
};
for (const frere of ["incendie-frere", "ruine-des", "famine-frere"])
  ATTENDUS[`secret:${frere}`] = (p, x) => p.choix.genre === "m" && Math.abs(eq(p) - eq(x)) <= 11 && p.choix.peuple === x.choix.peuple && p.choix.famille === x.choix.famille && !["temple", "rue", "lignee", "exil"].includes(p.choix.passe.id);

const vues = situations();
const TOUTES = [
  ...Object.values(SECRETS).filter((s) => s.attend?.type === "pnj").map((s) => `secret:${s.id}`),
  ...Object.values(METIERS).flatMap((m) => (m.cases ?? []).map((c) => `metier:${m.id}:${c.role}`)),
];

describe("cases vides remplies, 50 fois chacune", () => {
  it("toutes les cases possibles sont couvertes, et chaque secret a sa suite écrite", () => {
    expect(TOUTES.filter((r) => !vues.has(r))).toEqual([]);
    expect(Object.values(SECRETS).filter((s) => s.attend?.type === "pnj" && !SUITES[s.id]?.histoire).map((s) => s.id)).toEqual([]);
    expect(Object.keys(ATTENDUS).filter((r) => !TOUTES.includes(r))).toEqual([]);
  });

  it.each(TOUTES)("%s", (regle) => {
    const { contenu, autre, parent, cas } = vues.get(regle)!;
    const a = attenteDe(regle, cas.role);
    const fautes: string[] = [];
    for (let n = 0; n < 50; n++) {
      const p = genererPnj({ contenu, graine: `case/${regle}/${n}`, cas });
      const x = p.choix;
      const lien = p.liens.find((l) => l.vers === autre.id && l.source === "role");
      const fait = p.donnees.faits!.find((f) => f.libelle.startsWith("Pourquoi"));
      const dit = (t: string) => fautes.push(`${p.nom} (${x.metier}, ${x.peuple}, ${eq(p)}) : ${t}`);
      // Ce que la case annonçait reste écrit, sur la page et des deux côtés du lien.
      if (!fait?.valeur.includes(cas.libelle) || !fait.valeur.includes(cas.raison)) dit("annonce perdue sur la page");
      if (!lien?.detail?.includes(cas.libelle) || !lien.detail.includes(cas.raison)) dit("annonce perdue sur le lien");
      if (cas.mjSeul && (!fait?.mjSeul || !lien?.mjSeul)) dit("annonce visible des joueurs");
      // Et rien ne la contredit.
      if (a.metiers && !a.metiers.includes(x.metier)) dit("métier");
      if (a.genre && x.genre !== a.genre) dit("genre");
      if (a.passes ? !a.passes.includes(x.passe.id) : a.saufPasses?.includes(x.passe.id)) dit(`passé ${x.passe.id}`);
      if (a.saufSecrets?.includes(x.secret.id)) dit(`secret ${x.secret.id}`);
      if (a.peuple && x.peuple !== (a.peuple === "meme" ? parent.choix.peuple : a.peuple)) dit("peuple");
      if (a.ecart && (eq(p) - eq(parent) < a.ecart[0] - 2 || eq(p) - eq(parent) > a.ecart[1] + 2)) dit(`écart d'âge avec ${eq(parent)}`);
      if (regle.startsWith("secret:") && x.passe.id === SEDENTAIRE && ["victime", "enfant", "parent", "poursuivant", "pere"].includes(x.role!)) dit("n'a jamais bougé");
      if (ATTENDUS[regle] && !ATTENDUS[regle](p, parent)) dit("contredit son libellé");
      if (!x.poste && !x.statut) dit("ni poste ni statut");
    }
    expect(fautes.slice(0, 5)).toEqual([]);
  });

  it("nouveaux tirages compris : passé, secret et motivation restent dans le cadre de la case", () => {
    const fautes: string[] = [];
    for (const [regle, { contenu, cas }] of vues) {
      const c = structuredClone(contenu);
      const p = genererPnj({ contenu: c, graine: `re/${regle}`, cas });
      let e = ranger(c, p, "neuf", `re/${regle}`, cas.mjSeul);
      const a = attenteDe(regle, cas.role);
      for (const element of ["passe", "secret", "motivation", "nom"] as const) {
        try {
          const q = regenererPnj(c, e, element);
          e = { ...e, nom: q.nom, donnees: q.donnees };
          const x = q.choix;
          if (a.passes ? !a.passes.includes(x.passe.id) : a.saufPasses?.includes(x.passe.id)) fautes.push(`${regle} : passé ${x.passe.id}`);
          if (a.saufSecrets?.includes(x.secret.id)) fautes.push(`${regle} : secret ${x.secret.id}`);
          if (!q.donnees.faits!.some((f) => f.valeur.includes(cas.libelle))) fautes.push(`${regle} : annonce perdue`);
          if (a.famille && x.famille !== p.choix.famille) fautes.push(`${regle} : nom de famille`);
        } catch (x) {
          if (!(x instanceof ContrainteImpossible)) throw x;
        }
      }
    }
    expect(fautes).toEqual([]);
  });

  it("cases du monde d'exemple : annonce gardée, pour un habitant comme pour un rôle", () => {
    const contenu = construireExemple();
    for (const cas of contenu.cases.filter((c) => c.type === "pnj"))
      for (let n = 0; n < 50; n++) {
        const p = genererPnj({ contenu, graine: `ex/${cas.id}/${n}`, cas });
        const f = p.donnees.faits!.find((x) => x.libelle.startsWith("Pourquoi"))!;
        expect(f.valeur).toContain(cas.libelle);
        expect(!!f.mjSeul).toBe(!!cas.mjSeul);
        expect(p.liens.some((l) => l.vers === cas.surEntite && l.detail?.includes(cas.libelle)), `${cas.id} ${n}`).toBe(true);
        if (cas.id === "c1") expect(["gue-sombre", "auberge-bac", "la-gaffe"]).toContain(p.choix.poste);
      }
  });
});

describe("paires interdites", () => {
  it("jamais sur 1 000 PNJ, nouveaux tirages compris", () => {
    const fautes: string[] = [];
    const verifier = (p: PnjEcrit) => {
      const { metier, passe, secret, motivation, role } = p.choix;
      const interdits: [boolean, string][] = [
        [role === "apprenti" && ["lignee", "renvoi"].includes(passe.id), "apprenti installé ou déjà renvoyé"],
        [["colporteur", "messager", "guide"].includes(metier) && passe.id === "lignee", "itinérant qui n'a jamais bougé"],
        [motivation.id === "l-tombe" && (["lignee", "rue"].includes(passe.id) || ["temple-noble", "deux-peuples-mere"].includes(secret.id)), "tombe d'une mère qu'il connaît ou n'a pas"],
        [["garde", "percepteur"].includes(metier) && ["bagne", "contrebande"].includes(passe.id), "forçat ou contrebandier sous l'uniforme"],
        [["notaire", "mage", "prevot"].includes(metier) && ["bagne", "rue", "chasse", "routes"].includes(passe.id), "charge sans formation"],
        [secret.id === "renvoi-lettres" && !["artisanat", "ecrit"].includes(METIERS[metier]!.famille), "maîtrise sans métier à maîtrise"],
        [secret.id === "temple-voeux" && METIERS[metier]!.famille === "eau", "actes sacrés d'un batelier"],
        [passe.id === "ruine" && secret.id === "ruine-nom" && motivation.id === "l-charge", "faux nom et charge officielle"],
      ];
      for (const [faux, quoi] of interdits) if (faux) fautes.push(`${p.nom} : ${quoi}`);
    };
    const contenu = monde();
    for (let i = 0; i < 1000; i++) {
      const cas = i % 2 ? contenu.cases.filter((c) => c.type === "pnj").at(-1 - (i % 5)) : undefined;
      const p = genererPnj({ contenu, graine: `paire/${i}`, cas, page: cas ? undefined : PAGES[i % PAGES.length] });
      if (cas) contenu.cases.splice(contenu.cases.indexOf(cas), 1);
      const e = ranger(contenu, p, `p-${i}`, `paire/${i}`, cas?.mjSeul);
      verifier(p);
      for (const element of ["passe", "motivation"] as const)
        try {
          verifier(regenererPnj(contenu, e, element));
        } catch (x) {
          if (!(x instanceof ContrainteImpossible)) throw x;
        }
    }
    expect(fautes).toEqual([]);
  }, 60_000);
});
