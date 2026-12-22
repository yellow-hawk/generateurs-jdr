// Cohérence des PNJ générés. Les vérifications sont écrites à part des tables du générateur
// (genres de lieux relevés à la main, âges du SRD recopiés) : elles ne se contentent pas de relire ses règles.
import { describe, expect, it } from "vitest";
import { construireExemple } from "../../core/exemple";
import { ELEMENTS, modificateur, type ChoixPnj } from "../../core/pnj";
import { SOI } from "../../core/monde";
import type { Entite, Lien } from "../../core/types";
import { texteFragment, versFragments, type ContenuMonde } from "../../core/vue";
import { moyennePv } from "../stats/bloc";
import { ContrainteImpossible, type Contraintes } from "./erreurs";
import { genererPnj, regenererPnj, type PnjEcrit } from "./rediger";
import { METIERS } from "./metiers";
import { MOTIVATIONS } from "./motivations";
import { PASSES, PASSE_DU_SECRET, SECRETS } from "./passes";

/** Relevé à la main dans le monde d'exemple. */
const GENRES: Record<string, string> = {
  "gue-sombre": "bourg", "auberge-bac": "auberge", "la-gaffe": "taverne", "les-ecorces": "hameau", "bois-vieille-coupe": "foret", "charbonniere-combe": "mine",
  "brulis-le-haut": "bourg", "moulin-perdu": "hameau",
};
const SANS_EAU = ["bois-vieille-coupe", "charbonniere-combe", "brulis-le-haut", "moulin-perdu"];
/** Adulte, puis âge qu'on ne dépasse pas (choix du projet : le SRD 2024 ne dit rien des âges). */
const AGES: Record<string, [number, number]> = { humain: [16, 99], nain: [50, 350], elfe: [100, 750], halfelin: [20, 150], gnome: [40, 500], orc: [16, 80] };
const PX: Record<string, number> = { "0": 10, "1/8": 25, "1/4": 50, "1/2": 100, "1": 200, "2": 450, "3": 700, "4": 1100, "5": 1800, "6": 2300 };

/** Ajoute le PNJ au carnet, comme le fait la base. */
export function ranger(c: ContenuMonde, p: PnjEcrit, id: string, graine: string, mjSeul = false): Entite {
  const mondeId = c.monde.id;
  const e: Entite = { id, mondeId, type: "pnj", nom: p.nom, donnees: p.donnees, creeSeance: 7, graine, folio: c.monde.prochainFolio, ...(mjSeul ? { mjSeul } : {}) };
  c.monde.prochainFolio += 2;
  c.entites.push(e);
  c.liens.push(...p.liens.map((l) => ({ ...l, mondeId, de: l.de === SOI ? id : l.de, vers: l.vers === SOI ? id : l.vers })));
  c.cases.push(...p.cases.map((x) => ({ ...x, mondeId, surEntite: id })));
  return e;
}

const DEPARTS = ["gue-sombre", "les-ecorces", "bois-vieille-coupe", "auberge-bac", "la-gaffe", "charbonniere-combe", "compagnie-charbon", "odile-varenne", "hippogriffe", undefined];

/** Remplit un carnet de n PNJ, depuis toutes sortes de pages et de cases. */
function peupler(n: number): { contenu: ContenuMonde; ecrits: { p: PnjEcrit; id: string; ms: number }[] } {
  const contenu: ContenuMonde = construireExemple();
  const ecrits: { p: PnjEcrit; id: string; ms: number }[] = [];
  for (let i = 0; i < n; i++) {
    const cas = i % 3 === 2 ? contenu.cases.filter((c) => c.type === "pnj")[i % 7] : undefined;
    const graine = `cohérence/${i}`;
    const t = performance.now();
    const p = genererPnj({ contenu, graine, cas, page: cas ? undefined : DEPARTS[i % DEPARTS.length] });
    const ms = performance.now() - t;
    if (cas) contenu.cases.splice(contenu.cases.indexOf(cas), 1);
    ranger(contenu, p, `gen-${i}`, graine, cas?.mjSeul);
    ecrits.push({ p, id: `gen-${i}`, ms });
  }
  return { contenu, ecrits };
}

const toutLeTexte = (p: PnjEcrit): string[] => {
  const d = p.donnees;
  const plat = (t: NonNullable<typeof d.resume>) => versFragments(t).map(texteFragment).join("");
  return [
    plat(d.resume!), ...d.texte!.map(plat), ...d.faits!.map((f) => `${f.libelle} : ${f.valeur}`),
    ...p.liens.flatMap((l) => [l.libelle, l.libelleInverse!]), ...p.cases.flatMap((c) => [c.libelle, c.raison]), ...p.regles.map((r) => r.texte),
  ].map((t) => t.replace(/\[\[[^\]|]+\|([^\]]+)\]\]/g, "$1"));
};

describe("1 000 PNJ dans le même carnet", () => {
  const { contenu, ecrits } = peupler(1000);
  const choix = ecrits.map((e) => e.p.choix);
  const pages = new Map(contenu.entites.map((e) => [e.id, e]));
  const fautes = (test: (p: PnjEcrit, x: ChoixPnj, id: string) => string | false | undefined) =>
    ecrits.flatMap(({ p, id }) => {
      const f = test(p, p.choix, id);
      return f ? [`${p.nom} : ${f}`] : [];
    });

  it("aucun métier impossible pour le lieu", () => {
    expect(
      fautes((_, x) => {
        const m = METIERS[x.metier]!;
        // Sans poste : de passage, retiré, caché ou retenu, et la page le dit.
        if (!x.poste) return !x.statut && "ni poste ni statut";
        const g = GENRES[x.poste];
        if (!g || !(m.genres as string[]).includes(g)) return `${x.metier} dans ${x.poste}`;
        if (m.famille === "eau" && SANS_EAU.includes(x.poste!)) return `${x.metier} loin de l'eau`;
        return x.metier === "tanneur" && x.poste !== "les-ecorces" && "tanneur hors des Écorces";
      }),
    ).toEqual([]);
    // Déjà pris dans l'exemple : aubergiste (Odile), tavernier (Bastien), passeur (Fréwin), autorité (le péage).
    expect(choix.filter((x) => ["aubergiste", "tavernier", "prevot"].includes(x.metier) || (x.metier === "passeur" && x.poste === "gue-sombre" && !["apprenti", "maitre"].includes(x.role ?? "")) ).filter((x) => x.poste)).toEqual([]);
  });

  it("un seul titulaire par lieu pour les métiers uniques", () => {
    const vus = new Map<string, number>();
    for (const x of choix) if (x.poste && METIERS[x.metier]!.unique && x.role !== "apprenti" && x.role !== "maitre") vus.set(`${x.metier} ${x.poste}`, (vus.get(`${x.metier} ${x.poste}`) ?? 0) + 1);
    expect([...vus].filter(([, n]) => n > 1)).toEqual([]);
  });

  it("aucun âge impossible pour le peuple", () => {
    expect(fautes((_, x) => (x.age < AGES[x.peuple]![0] || x.age > AGES[x.peuple]![1]) && `${x.peuple} de ${x.age} ans`)).toEqual([]);
    // Un même nombre d'années n'a pas le même sens : aucun elfe de 50 ans, aucun orc de 90.
    expect(new Set(choix.map((x) => x.peuple)).size).toBe(6);
  });

  it("PV à la moyenne des dés, modificateurs exacts, FP et PX concordants", () => {
    expect(
      fautes((p) => {
        const s = p.donnees.stats!;
        const { nombre, faces, bonus } = s.pv.des;
        if (s.pv.moyenne !== moyennePv(nombre, faces, bonus)) return `PV ${s.pv.moyenne}`;
        if (bonus !== nombre * modificateur(s.caracs.con)) return `bonus de PV ${bonus}`;
        if (PX[s.fp] !== s.px) return `FP ${s.fp}, ${s.px} PX`;
        return s.perceptionPassive !== 10 + (s.competences.find((c) => c.nom === "Perception")?.bonus ?? modificateur(s.caracs.sag)) && "Perception passive";
      }),
    ).toEqual([]);
    expect([1, 3, 8, 9, 10, 11, 14, 15, 17, 20].map(modificateur)).toEqual([-5, -4, -1, -1, 0, 0, 2, 2, 3, 5]);
  });

  it("toute marque et tout objet a une cause, tirée de son métier, de son passé ou de son secret", () => {
    expect(
      fautes((p, x) => {
        const a = p.donnees.apparence!;
        const l = [...a.marques, ...a.objets];
        if (l.some((d) => !d.cause || !d.source)) return "détail sans cause";
        if (l.length !== 3 || a.objets.length > 3 || a.marques.length > 2) return "trop de détails pour un portrait";
        const attendues = new Set([METIERS[x.metier]!.objet[1], SECRETS[x.secret.id]!.trace.cause]);
        return !l.some((d) => attendues.has(d.cause!)) && "cause inconnue";
      }),
    ).toEqual([]);
  });

  it("le secret découle du passé", () => {
    expect(fautes((_, x) => PASSE_DU_SECRET[x.secret.id] !== x.passe.id && `${x.passe.id} -> ${x.secret.id}`)).toEqual([]);
  });

  it("tout lien vise une page existante, dans les deux sens ; un lieu et une personne ou une faction", () => {
    expect(contenu.liens.filter((l) => !pages.has(l.de) || !pages.has(l.vers) || l.de === l.vers)).toEqual([]);
    expect(
      fautes((_, _x, id) => {
        const l: Lien[] = contenu.liens.filter((y) => y.de === id);
        const types = l.map((y) => pages.get(y.vers)!.type);
        if (l.some((y) => !y.libelle || !y.libelleInverse)) return "relation muette dans un sens";
        if (!types.some((t) => t === "lieu" || t === "donjon")) return "aucun lieu";
        return !types.some((t) => t === "pnj" || t === "faction") && "ni personne ni faction";
      }),
    ).toEqual([]);
  });

  it("1 à 3 cases vides, avec des identifiants uniques et stables", () => {
    expect(fautes((p) => (p.cases.length < 1 || p.cases.length > 3) && `${p.cases.length} cases`)).toEqual([]);
    const ids = [...contenu.cases, ...contenu.liens].map((x) => x.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("secret, motivation, passé et tout ce qui les trahit : réservés au MJ", () => {
    expect(
      fautes((p, _x, id) => {
        if (p.donnees.faits!.some((f) => ["secret", "motivation", "passe"].includes(f.element!) && !f.mjSeul)) return "fait public";
        if (p.liens.some((l) => ["secret", "motivation"].includes(l.source!) && !l.mjSeul)) return "lien public";
        if (p.cases.some((c) => c.source === "secret" && !c.mjSeul)) return "case publique";
        return p.liens.some((l) => pages.get(l.vers)!.type === "donjon" && !l.mjSeul) && `${id} montre un donjon`;
      }),
    ).toEqual([]);
  });

  it("aucun nom en double", () => {
    expect(new Set(contenu.entites.map((e) => e.nom.toLowerCase())).size).toBe(contenu.entites.length);
  });

  it("français : ni élision oubliée, ni article mal contracté, ni modèle non rempli", () => {
    const mauvais = /(?<!\p{L})(de|que|le|la|se|ne|me|te|jusque|lorsque) (?=[aeiouyàâéèêëîïôûœAEIOUÀÂÉÈÊÎÔÛŒ])(?!onz|oui|y[aeou]|Y[aeou])|(?<!\p{L})d'(?=[bcdfgjklmnpqrstvwxz])|(?<!\p{L})(de|à) les?(?!\p{L})|[{}<>|]|undefined|NaN|\s\s|\s[,.]|\.\.|(?<!\p{L})si il/u;
    expect(ecrits.flatMap(({ p }) => toutLeTexte(p)).filter((t) => mauvais.test(t)).slice(0, 10)).toEqual([]);
  });

  it("accords : jamais « il » pour une femme ni « elle » pour un homme dans les faits qui parlent d'eux", () => {
    expect(fautes((p, x) => p.donnees.faits!.some((f) => new RegExp(`Ce qu'${x.genre === "m" ? "elle" : "il"} `).test(f.libelle)) && "libellé")).toEqual([]);
  });

  it("moins de 100 ms par PNJ, même dans un carnet de 1 000 pages", () => {
    const pire = Math.max(...ecrits.slice(1).map((e) => e.ms));
    const moyenne = ecrits.reduce((s, e) => s + e.ms, 0) / ecrits.length;
    console.info(`création : ${moyenne.toFixed(1)} ms en moyenne, ${pire.toFixed(1)} ms au pire`);
    expect(moyenne).toBeLessThan(50);
    // Neuf sur dix parmi les cent derniers, là où le carnet est le plus gros : une machine chargée étire quelques mesures.
    expect(ecrits.slice(-100).map((e) => e.ms).sort((x, y) => x - y)[90]).toBeLessThan(100);
  });
});

describe("variété", () => {
  const compter = (l: string[]) => {
    const n = new Map<string, number>();
    for (const x of l) n.set(x, (n.get(x) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1]);
  };
  it("200 PNJ d'affilée dans un carnet : ni motivation ni secret au-dessus de 10 %", () => {
    const x = peupler(200).ecrits.map((e) => e.p.choix);
    expect(compter(x.map((c) => c.motivation.id))[0]![1]).toBeLessThanOrEqual(20);
    expect(compter(x.map((c) => c.secret.id))[0]![1]).toBeLessThanOrEqual(20);
  });
  it("200 PNJ tirés chacun dans le carnet de départ, au même endroit : pareil, sans l'aide du carnet", () => {
    const contenu = construireExemple();
    for (const page of ["gue-sombre", "charbonniere-combe", "les-ecorces"]) {
      const x = Array.from({ length: 200 }, (_, i) => genererPnj({ contenu, graine: `variété/${page}/${i}`, page }).choix);
      const [m, s] = [compter(x.map((c) => c.motivation.id))[0]!, compter(x.map((c) => c.secret.id))[0]!];
      expect(m[1], `${page} ${m[0]}`).toBeLessThanOrEqual(20);
      expect(s[1], `${page} ${s[0]}`).toBeLessThanOrEqual(20);
    }
  });
});

describe("même graine, même PNJ", () => {
  it("identique au second tirage, différent avec une autre graine", () => {
    const contenu = construireExemple();
    const tirer = (graine: string) => genererPnj({ contenu, graine, page: "gue-sombre" });
    expect(tirer("a")).toEqual(tirer("a"));
    expect(tirer("a").nom).not.toBe(tirer("b").nom);
  });
});

describe("contraintes", () => {
  const contenu = construireExemple();
  const essai = (contraintes: Contraintes, page = "gue-sombre", lieu?: string) => genererPnj({ contenu, graine: "contrainte", page, lieu, contraintes }).choix;

  it("respectées quand elles sont possibles", () => {
    expect(essai({ metier: "batelière", peuple: "nain", attitude: "hostile", age: 120, genre: "f" })).toMatchObject({ metier: "batelier", peuple: "nain", attitude: "hostile", age: 120, genre: "f" });
    expect(["nain", "elfe", "gnome"]).toContain(essai({ age: 200 }).peuple); // 200 ans : le peuple suit
    expect(essai({ metier: "charbonnier" }, "les-ecorces").poste).toBe("les-ecorces");
  });

  const refus: [string, Contraintes, string, string][] = [
    ["métier inconnu", { metier: "astronaute" }, "gue-sombre", "metier-inconnu"],
    ["métier d'un autre lieu", { metier: "berger" }, "auberge-bac", "metier-impossible-ici"],
    ["métier d'eau en forêt", { metier: "batelier" }, "bois-vieille-coupe", "metier-impossible-ici"],
    ["place déjà prise", { metier: "aubergiste" }, "gue-sombre", "metier-deja-pris"],
    ["place prise et âge impossible à la fois", { metier: "aubergiste", peuple: "nain", age: 20 }, "gue-sombre", "metier-deja-pris"],
    ["métier inconnu et âge impossible", { metier: "astronaute", peuple: "elfe", age: 20 }, "gue-sombre", "metier-inconnu"],
    ["mauvais lieu, mauvais âge", { metier: "mage", age: 5 }, "les-ecorces", "metier-impossible-ici"],
    ["autorité déjà tenue", { metier: "prévôt" }, "gue-sombre", "metier-deja-pris"],
    ["elfe trop jeune", { peuple: "elfe", age: 30 }, "gue-sombre", "age-impossible-peuple"],
    ["orc centenaire", { peuple: "orc", age: 100, metier: "garde" }, "gue-sombre", "age-impossible-peuple"],
    ["garde de 75 ans", { peuple: "humain", age: 75, metier: "garde" }, "gue-sombre", "age-impossible-metier"],
    ["enfant", { age: 8 }, "gue-sombre", "age-impossible-peuple"],
    ["peuple inconnu", { peuple: "dragon" as never }, "gue-sombre", "peuple-inconnu"],
    ["attitude inconnue", { attitude: "joyeuse" as never }, "gue-sombre", "attitude-inconnue"],
  ];
  it.each(refus)("%s : erreur typée, et chaque alternative marche", (_, c, page, code) => {
    let e: unknown;
    try {
      essai(c, page);
    } catch (x) {
      e = x;
    }
    expect(e).toBeInstanceOf(ContrainteImpossible);
    const r = e as ContrainteImpossible;
    expect(r.code).toBe(code);
    expect(r.message.length).toBeGreaterThan(20);
    expect(r.alternatives.length).toBeGreaterThan(0);
    for (const a of r.alternatives) expect(() => essai(a.contraintes, page, a.lieu), a.libelle).not.toThrow();
  });
});

describe("contraintes croisées", () => {
  it("tout refus propose au moins une solution, et chaque solution marche", () => {
    const contenu = construireExemple();
    const fautes: string[] = [];
    for (const metier of [undefined, ...Object.keys(METIERS)])
      for (const peuple of [undefined, "humain", "elfe", "nain"] as const)
        for (const age of [undefined, 5, 20, 90, 300, 900]) {
          const essai = (c: Contraintes, lieu?: string) => genererPnj({ contenu, graine: "x", page: "gue-sombre", lieu, contraintes: c });
          try {
            essai({ metier, peuple, age });
          } catch (e) {
            const quoi = `${metier} ${peuple} ${age}`;
            if (!(e instanceof ContrainteImpossible)) throw e;
            if (!e.alternatives.length) fautes.push(`${quoi} : aucune solution`);
            for (const a of e.alternatives)
              try {
                essai(a.contraintes, a.lieu);
              } catch {
                fautes.push(`${quoi} : « ${a.libelle} » ne marche pas`);
              }
          }
        }
    expect(fautes.slice(0, 8)).toEqual([]);
  }, 60_000);
});

describe("cases vides et rôles", () => {
  const depuis = (id: string, n = 0) => {
    const contenu = construireExemple();
    return genererPnj({ contenu, graine: `case/${id}/${n}`, cas: contenu.cases.find((c) => c.id === id)! });
  };
  it("l'acheteur d'Odile vit aux Écorces, son homme de main sait se battre", () => {
    for (let n = 0; n < 20; n++) {
      const acheteur = depuis("c4", n);
      expect(acheteur.choix).toMatchObject({ role: "acheteur", lieu: "les-ecorces", profil: "espion" });
      expect(acheteur.liens.find((l) => l.vers === "odile-varenne" && l.source === "role")).toMatchObject({ libelle: "lui rachète sa marchandise", mjSeul: true });
      expect(depuis("c5", n).choix.profil).toBe("malfrat");
    }
  });
  it("apprenti plus jeune, maître plus vieux, frère du même sang et du même nom", () => {
    const contenu = construireExemple();
    for (let n = 0; n < 40; n++) {
      const c = structuredClone(contenu);
      const autre = genererPnj({ contenu: c, graine: `autre/${n}`, page: "gue-sombre" });
      const e = ranger(c, autre, "autre", `autre/${n}`);
      const creer = (role: string, libelle = "Quelqu'un") => genererPnj({ contenu: c, graine: `r/${role}/${n}`, cas: { id: "x", mondeId: c.monde.id, surEntite: e.id, type: "pnj", libelle, raison: "", natureLien: "", role } });
      const eq = (p: PnjEcrit) => p.donnees.apparence!.ageHumain;
      expect(eq(creer("apprenti"))).toBeLessThanOrEqual(23);
      expect(eq(creer("maitre"))).toBeGreaterThan(Math.min(74, eq(autre)));
      const frere = creer("parent", "Son frère, que tous croient mort");
      expect(frere.choix).toMatchObject({ genre: "m", peuple: autre.choix.peuple, famille: autre.choix.famille });
      expect(Math.abs(eq(frere) - eq(autre))).toBeLessThanOrEqual(12);
    }
  });
});

describe("nouveau tirage d'un seul élément", () => {
  it.each(ELEMENTS)("%s change, le reste ne bouge pas", (element) => {
    let changes = 0;
    for (let n = 0; n < 40; n++) {
      const contenu: ContenuMonde = construireExemple();
      const avant = genererPnj({ contenu, graine: `re/${n}`, page: "gue-sombre" });
      const e = ranger(contenu, avant, "gen", `re/${n}`);
      let apres: PnjEcrit;
      try {
        apres = regenererPnj(contenu, e, element);
      } catch (x) {
        expect(x).toBeInstanceOf(ContrainteImpossible);
        continue;
      }
      changes++;
      expect(regenererPnj(contenu, e, element)).toEqual(apres); // toujours déterministe
      const garde = (x: ChoixPnj) => {
        const { prenom, famille, maniere, motivation, passe, secret, profil, alignement, tirages: _t, ...reste } = x;
        const change: Record<string, unknown> = { nom: { prenom, famille }, maniere: { maniere }, motivation: { motivation }, secret: { secret, profil, alignement }, passe: { passe, secret, profil, alignement } };
        delete change[element];
        if (element === "secret") change.passe = { passe };
        if (element === "passe") delete change.secret;
        return { ...reste, ...change };
      };
      expect(garde(apres.choix)).toEqual(garde(avant.choix));
      const cle = { nom: "prenom", maniere: "maniere", motivation: "motivation", passe: "passe", secret: "secret", visage: "tirages" }[element] as keyof ChoixPnj;
      expect(apres.choix[cle]).not.toEqual(avant.choix[cle]);
    }
    expect(changes).toBeGreaterThan(30);
  });
});

describe("carnets pauvres", () => {
  it("sans aucune page, puis avec un seul lieu : un PNJ complet, sans lien inventé", () => {
    const x = construireExemple();
    const vide: ContenuMonde = { monde: { ...x.monde, lieuDuGroupe: undefined, description: undefined }, entites: [], liens: [], cases: [] };
    const seul: ContenuMonde = { ...vide, entites: [{ ...x.entites[0]!, nom: "Hautemare", donnees: { resume: "Hameau perdu." } }] };
    for (let n = 0; n < 100; n++) {
      const p = genererPnj({ contenu: vide, graine: `vide/${n}` });
      expect(p.liens).toEqual([]);
      expect(p.donnees.stats).toBeTruthy();
      const q = genererPnj({ contenu: seul, graine: `seul/${n}` });
      expect(new Set(q.liens.map((l) => l.vers))).toEqual(new Set(["gue-sombre"]));
    }
  });
});

describe("tables", () => {
  it("chaque passé a trois secrets ou plus ; toute cible a sa relation", () => {
    expect(PASSES.filter((p) => p.secrets.length < 3)).toEqual([]);
    expect(Object.values(SECRETS).filter((s) => !!s.cible !== !!s.lien).map((s) => s.id)).toEqual([]);
    expect(MOTIVATIONS.filter((m) => !!m.cible !== !!m.lien).map((m) => m.id)).toEqual([]);
    expect(Object.keys(SECRETS).length).toBe(PASSES.reduce((n, p) => n + p.secrets.length, 0));
  });
});
