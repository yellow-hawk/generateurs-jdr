// Générateur de donjons. L'ordre des décisions fait la logique du lieu :
// type -> salles et liens (l'usage) -> profondeur et danger -> occupants compatibles -> eau, vivres, repos
// -> plan -> portes et clés, secrets et indices -> combats, pièges, trésors -> ce qu'on voit.
import { creerAlea, type Alea } from "../../core/alea";
import {
  atteignables, casesSalle, TAILLES_DONJON, TYPES_DONJON,
  type Case, type Donjon, type Occupants, type Passage, type Rect, type Salle, type TailleDonjon, type TypeDonjon,
} from "../../core/donjon";
import { capitale, melanger, peser } from "../commun";
import { ContrainteImpossible, type Alternative } from "../pnj/erreurs";
import { CREATURE } from "../rencontre/bestiaire";
import { budget, composer, conduiteDe, niveauValide, PASSAGE, pxDe } from "../rencontre/budget";
import { convient, PEUPLEMENT, PEUPLEMENTS, vivant, type Peuplement } from "../rencontre/peuplements";
import { tirerPiege } from "../rencontre/pieges";
import { EN_SALLE, ISSUES_COMMUNES } from "../rencontre/scenes";
import { tirerButin, valeurTotale } from "../tresor/butin";
import type { Style } from "../tresor/objets";
import { BATISSEURS, PASSAGES } from "./histoire";
import { poser, relier, type Noeud, type Pose } from "./plan";
import { MODELES, type Fonction, type Modele } from "./salles";

export interface ContraintesDonjon {
  type?: TypeDonjon;
  taille?: TailleDonjon;
  peuplement?: string;
  niveau?: number;
  personnages?: number;
}
export const LIBELLE_TYPE: Record<TypeDonjon, string> = { tombeau: "tombeau", grotte: "grotte", mine: "mine", fort: "fort en ruine", temple: "temple", repaire: "repaire" };
export const LIBELLE_TAILLE: Record<TailleDonjon, string> = { petite: "petit", moyenne: "moyen", grande: "grand" };

export interface DemandeDonjon {
  graine: string;
  niveau: number;
  contraintes?: ContraintesDonjon;
  /** Types que le lieu d'où l'on crée rend probables. */
  attrait?: Partial<Record<TypeDonjon, number>>;
  tirages?: Record<string, number>;
  explorees?: string[];
}

// ---------- 1. les salles et ce qui les relie ----------

interface Brouillon {
  id: string;
  f: Fonction;
  parent?: string;
  axe: boolean;
  secrete?: boolean;
  profondeur: number;
  largeur: number;
}

/** L'axe d'abord, de l'entrée au cœur, puis les annexes là où l'usage les veut. */
function structure(m: Modele, type: TypeDonjon, taille: TailleDonjon, alea: Alea): Brouillon[] {
  const gardes = m.milieu.filter((x) => x.garde);
  const autres = melanger(alea, m.milieu.filter((x) => !x.garde));
  const milieu = new Set<Fonction>([...gardes, ...autres.slice(0, { petite: 0, moyenne: 1, grande: 3 }[taille])]);
  const axe = [m.entree, ...m.milieu.filter((x) => milieu.has(x)), m.coeur];
  const large = type === "grotte" ? 3 : 2;
  const out: Brouillon[] = axe.map((f, i) => ({ id: `s${i + 1}`, f, axe: true, profondeur: i, largeur: large, ...(i ? { parent: `s${i}` } : {}) }));

  const nombre = { petite: alea.entier(1, 2), moyenne: alea.entier(4, 5), grande: 6 }[taille];
  const choisies: Fonction[] = [];
  const pool = melanger(alea, m.annexes);
  const prendre = (ok: (f: Fonction) => boolean) => {
    const f = pool.find((x) => !choisies.includes(x) && ok(x));
    if (f) choisies.push(f);
  };
  // De l'eau toujours : les bâtisseurs aussi en avaient besoin. Des vivres dès qu'il y a la place.
  if (!axe.some((f) => f.eau)) prendre((f) => !!f.eau);
  if (taille !== "petite") prendre((f) => !!f.vivres);
  while (choisies.length < nombre && choisies.length < pool.length) prendre(() => true);
  const charge = new Map<string, number>();
  for (const f of choisies) {
    const [a, z] = f.ou ?? [0.2, 0.9];
    const n = axe.length;
    const rangs = Array.from({ length: n - 1 }, (_, i) => i).filter((i) => i / (n - 1) >= a - 0.12 && i / (n - 1) <= z + 0.12 && i > 0);
    const l = (rangs.length ? rangs : [1]).map((i) => out[i]!).sort((x, y) => (charge.get(x.id) ?? 0) - (charge.get(y.id) ?? 0));
    const moins = charge.get(l[0]!.id) ?? 0;
    const p = alea.choisir(l.filter((x) => (charge.get(x.id) ?? 0) === moins));
    charge.set(p.id, moins + 1);
    out.push({ id: `s${out.length + 1}`, f, parent: p.id, axe: false, profondeur: p.profondeur + 1, largeur: f.eau ? large : type === "grotte" ? 2 : 1 });
  }
  // La salle secrète : derrière une salle profonde, jamais derrière l'entrée.
  const hotes = out.filter((x) => x.profondeur >= Math.floor(axe.length / 2) && (taille === "petite" || !x.axe || x.f === m.coeur));
  const h = alea.choisir(hotes.length ? hotes : [out[axe.length - 1]!]);
  out.push({ id: `s${out.length + 1}`, f: alea.choisir(m.secrete), parent: h.id, axe: false, secrete: true, profondeur: h.profondeur, largeur: 1 });
  return out;
}

/** Sol d'une salle ronde, ou creusée dans la roche. */
function masque(r: Rect, sorte: "ronde" | "creusee", alea: Alea): string[] {
  const phase = [alea.entre(0, 6.28), alea.entre(0, 6.28), alea.entre(0, 6.28)];
  return Array.from({ length: r.h }, (_, j) =>
    Array.from({ length: r.w }, (_, i) => {
      const x = ((i + 0.5) / r.w) * 2 - 1;
      const y = ((j + 0.5) / r.h) * 2 - 1;
      if (sorte === "ronde") return Math.hypot(x, y) <= 1.02 ? "1" : "0";
      const a = Math.atan2(y, x);
      const bord = 1.12 + 0.1 * Math.sin(2 * a + phase[0]!) + 0.09 * Math.sin(3 * a + phase[1]!) + 0.07 * Math.sin(5 * a + phase[2]!);
      return Math.hypot(x, y) <= bord ? "1" : "0";
    }).join(""),
  );
}

/** Le couloir est prolongé jusqu'au sol réel d'une salle ronde ou creusée. */
function prolonger(cases: Case[], s: { rect: Rect; masque?: string[] }, bout: "debut" | "fin", largeur: number): Case[] {
  if (!s.masque) return [];
  const sol = new Set(casesSalle(s).map((c) => c.join()));
  const dans = (x: number, y: number) => x >= s.rect.x && y >= s.rect.y && x < s.rect.x + s.rect.w && y < s.rect.y + s.rect.h;
  const candidats = largeur > 1 ? cases : [bout === "debut" ? cases[0]! : cases[cases.length - 1]!];
  const out: Case[] = [];
  for (const [x, y] of candidats)
    for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) {
      if (!dans(x + i, y + j)) continue;
      const pas: Case[] = [];
      for (let k = 1; dans(x + i * k, y + j * k); k++) {
        if (sol.has(`${x + i * k},${y + j * k}`)) {
          out.push(...pas);
          break;
        }
        pas.push([x + i * k, y + j * k]);
      }
    }
  return out;
}

/** Porte au bout du couloir, contre la salle. */
function porteDe(cases: Case[], r: Rect): Passage["porte"] {
  const contre = cases.filter(([x, y]) => (x >= r.x && x < r.x + r.w && (y === r.y - 1 || y === r.y + r.h)) || (y >= r.y && y < r.y + r.h && (x === r.x - 1 || x === r.x + r.w)));
  const c = contre.sort((a, b) => a[1] - b[1] || a[0] - b[0])[0];
  if (!c) return undefined;
  return { case: c, sens: c[0] >= r.x && c[0] < r.x + r.w ? "h" : "v" };
}

/** Un indice nomme la salle où chercher : il se trouve ailleurs, sur le chemin. */
const INDICES: ((nom: string) => string)[] = [
  (n) => `un plan griffonné montre une pièce de plus, derrière « ${n} »`,
  (n) => `un mot plié dit : « ${n}, mur du fond, pousser fort »`,
  (n) => `un dessin au charbon montre « ${n} », avec une porte de trop`,
  (n) => `une liste compte les pièces du lieu, et en a une de plus à la ligne « ${n} »`,
];

function construire(d: { type: TypeDonjon; taille: TailleDonjon }, alea: Alea): Pick<Donjon, "salles" | "passages" | "acces" | "largeur" | "hauteur"> & { fonctions: Map<string, Fonction> } {
  const m = MODELES[d.type];
  const essai = (k: number) => {
    const plan = structure(m, d.type, d.taille, alea.derive(`structure${k || ""}`));
    const dims = alea.derive(`dimensions${k || ""}`);
    const noeuds: Noeud[] = plan.map((b) => ({ id: b.id, w: dims.entier(...b.f.w), h: dims.entier(...b.f.h), largeur: b.largeur, axe: b.axe, ...(b.parent ? { parent: b.parent } : {}) }));
    return { plan, pose: poser(noeuds, alea.derive(`plan${k || ""}`), { droit: m.axe === "droit" }) };
  };
  let e0 = essai(0);
  for (let k = 1; !e0.pose; k++) {
    if (k > 10) throw new Error("Plan impossible après 10 structures.");
    e0 = essai(k);
  }
  const { plan } = e0;
  const pose: Pose = e0.pose!;

  // Profondeur du cœur : cinq niveaux de danger répartis de l'entrée au fond.
  const max = plan.find((b) => b.f === m.coeur)!.profondeur;
  const formes = alea.derive("formes");
  const salles: Salle[] = plan.map((b) => {
    const rect = pose.rects.get(b.id)!;
    const sorte = b.f.forme ?? (m.creuse ? "creusee" : undefined);
    return {
      id: b.id, numero: 0, fonction: b.f.id, nom: b.f.nom, profondeur: b.profondeur, danger: (1 + Math.round((4 * Math.min(b.profondeur, max)) / max)) as Salle["danger"],
      rect, ...(sorte ? { masque: masque(rect, sorte, formes) } : {}), decor: b.f.decor, ...(b.f.eau ? { eau: true } : {}), ...(b.secrete ? { secrete: true } : {}),
      lecture: "", raison: b.f.raison, traces: [], notes: [],
    };
  });
  const S = new Map(salles.map((s) => [s.id, s]));
  // Numéros de l'entrée vers le fond, la salle secrète après sa voisine.
  [...salles].sort((a, b) => a.profondeur - b.profondeur || Number(!!a.secrete) - Number(!!b.secrete) || Number(a.id.slice(1)) - Number(b.id.slice(1))).forEach((s, i) => (s.numero = i + 1));

  const passages: Passage[] = [];
  const ajouter = (de: string, vers: string, brut: Case[], largeur: number, plus: Partial<Passage> = {}) => {
    const cases = [...prolonger(brut, S.get(de)!, "debut", largeur), ...brut, ...prolonger(brut, S.get(vers)!, "fin", largeur)];
    passages.push({ id: `p${passages.length + 1}`, de, vers, largeur, cases, ...plus });
  };
  const secrets = alea.derive("secrets");
  const indices = melanger(secrets, INDICES);
  const indice = (id: string): string => indices.pop()!(S.get(id)!.nom);
  for (const b of plan) {
    if (!b.parent) continue;
    const brut = pose.couloirs.get(b.id)!;
    const porte = b.f.porte ? porteDe(brut, S.get(b.id)!.rect) : undefined;
    ajouter(b.parent, b.id, brut, b.largeur, { ...(porte ? { porte } : {}), ...(b.secrete ? { secret: { dd: 15, indice: "", salleIndice: "" } } : {}) });
  }

  // Boucles : entre deux salles proches, à une profondeur près, pour ne rien raccourcir.
  const boucles = alea.derive("boucles");
  const relies = new Set(passages.flatMap((p) => [`${p.de}-${p.vers}`, `${p.vers}-${p.de}`]));
  const centre = (r: Rect): Case => [r.x + r.w / 2, r.y + r.h / 2];
  const ecart = (a: Salle, b: Salle) => Math.abs(centre(a.rect)[0] - centre(b.rect)[0]) + Math.abs(centre(a.rect)[1] - centre(b.rect)[1]);
  const paires = salles.flatMap((a, i) => salles.slice(i + 1).map((b) => [a, b] as const)).filter(([a, b]) => !a.secrete && !b.secrete && !relies.has(`${a.id}-${b.id}`));
  const percer = (l: (readonly [Salle, Salle])[], nombre: number, longueur: number, plus: () => Partial<Passage>): number => {
    let faits = 0;
    for (const [a, b] of l) {
      if (faits >= nombre) break;
      const cases = relier(pose.grille, a.rect, b.rect, longueur);
      if (!cases) continue;
      pose.grille.poser(cases, 2);
      const [de, vers] = a.profondeur <= b.profondeur ? [a, b] : [b, a];
      ajouter(de.id, vers.id, de === a ? cases : [...cases].reverse(), 1, { boucle: true, ...plus() });
      faits++;
    }
    return faits;
  };
  let boucle = 0;
  if (m.boucle) {
    const proches = paires.filter(([a, b]) => Math.abs(a.profondeur - b.profondeur) <= 1 && a.profondeur > 0 && b.profondeur > 0).sort(([a, b], [x, y]) => ecart(a, b) - ecart(x, y));
    boucle = percer(proches, d.taille === "grande" ? 2 : 1, 16, () => ({}));
  }
  // Raccourci secret vers le fond : il récompense qui fouille, et ne compte pas dans la profondeur.
  if (d.taille !== "petite") {
    const loin = melanger(boucles, paires.filter(([a, b]) => Math.min(a.danger, b.danger) <= 3 && Math.abs(a.profondeur - b.profondeur) >= 2 && Math.min(a.profondeur, b.profondeur) > 0)).slice(0, 8);
    percer(loin, 1, 26, () => ({ secret: { dd: 15, indice: "", salleIndice: "" } }));
  }

  // Entrée, au milieu du mur du bas ; second accès, contre un mur libre.
  const e = salles[0]!;
  const bas = casesSalle(e).filter((c) => c[1] === e.rect.y + e.rect.h - 1);
  const ligne = bas.length ? bas : casesSalle(e).filter((c, _, l) => c[1] === Math.max(...l.map((x) => x[1])));
  const acces: Donjon["acces"] = [{ id: "a1", salle: e.id, nom: "Entrée", case: ligne[Math.floor(ligne.length / 2)]!, cote: "s" }];
  if (m.second && (!boucle || boucles.suivant() < 0.6)) {
    const cotes = [["n", 0, -1], ["e", 1, 0], ["o", -1, 0], ["s", 0, 1]] as const;
    const l = salles.filter((s) => !s.secrete && s.profondeur > 0 && s.danger <= 3).sort((a, b) => b.profondeur - a.profondeur);
    trouver: for (const s of l)
      for (const [cote, i, j] of cotes) {
        const [cx, cy] = [Math.floor(s.rect.x + s.rect.w / 2), Math.floor(s.rect.y + s.rect.h / 2)];
        const sol = new Set(casesSalle(s).map((c) => c.join()));
        let k = 0;
        while (sol.has(`${cx + i * (k + 1)},${cy + j * (k + 1)}`)) k++;
        const c: Case = [cx + i * k, cy + j * k];
        const bord = i ? (i > 0 ? s.rect.x + s.rect.w - 1 : s.rect.x) : j > 0 ? s.rect.y + s.rect.h - 1 : s.rect.y;
        const hors = Math.abs((i ? c[0] : c[1]) - bord);
        const libre = Array.from({ length: 5 }, (_, n) => n + 1 + hors).every((n) => [-1, 0, 1].every((t) => pose.grille.lire(c[0] + i * n + (j ? t : 0), c[1] + j * n + (i ? t : 0)) === 0));
        if (!libre) continue;
        acces.push({ id: "a2", salle: s.id, nom: m.second!.nom, case: c, cote, secret: { dd: 15, indice: m.second!.indice } });
        break trouver;
      }
  }

  // Indices : dans une salle qu'on atteint sans le secret lui-même.
  const libres = atteignables({ salles, passages, acces });
  for (const p of passages) {
    if (!p.secret) continue;
    const ok = salles.filter((s) => libres.has(s.id) && !s.secrete && s.profondeur > 0 && s.id !== p.de && s.id !== p.vers);
    const voisines = ok.filter((s) => s.danger <= S.get(p.de)!.danger);
    const hote = secrets.choisir(voisines.length ? voisines : ok);
    p.secret = { dd: 15, indice: indice(p.de), salleIndice: hote.id };
  }

  // Origine du plan en haut à gauche.
  const tout = [...salles.flatMap(casesSalle), ...passages.flatMap((p) => p.cases)];
  const x0 = Math.min(...tout.map((c) => c[0]));
  const y0 = Math.min(...tout.map((c) => c[1]));
  const bouger = ([x, y]: Case): Case => [x - x0, y - y0];
  for (const s of salles) s.rect = { ...s.rect, x: s.rect.x - x0, y: s.rect.y - y0 };
  for (const p of passages) {
    p.cases = p.cases.map(bouger);
    if (p.porte) p.porte.case = bouger(p.porte.case);
  }
  for (const a of acces) a.case = bouger(a.case);
  return { salles, passages, acces, largeur: Math.max(...tout.map((c) => c[0])) - x0 + 1, hauteur: Math.max(...tout.map((c) => c[1])) - y0 + 1, fonctions: new Map(plan.map((b) => [b.id, b.f])) };
}

// ---------- 2. les occupants ----------

/** Peuplements possibles dans ce type de lieu, pour ce groupe. */
export function peuplementsPossibles(type: TypeDonjon, niveau: number, personnages: number): Peuplement[] {
  const l = PEUPLEMENTS.filter((p) => p.lieux[type] && p.id !== "vermine" && convient(p, niveau, personnages, largeurAxe(type), 0.42));
  // Ceux qui remplissent bien le budget d'abord, s'il en reste assez pour varier.
  const forts = l.filter((p) => convient(p, niveau, personnages, largeurAxe(type)));
  return forts.length >= 3 ? forts : l;
}

const largeurAxe = (type: TypeDonjon) => (type === "grotte" ? 3 : 2);

function choisirPeuplement(alea: Alea, type: TypeDonjon, c: ContraintesDonjon, niveau: number, personnages: number, voulait: boolean): Peuplement {
  const possibles = peuplementsPossibles(type, niveau, personnages);
  if (c.peuplement === undefined) return alea.choisir(possibles);
  const p = PEUPLEMENT[c.peuplement];
  const proches = (l: readonly Peuplement[]): Alternative<ContraintesDonjon>[] =>
    [...l].sort((a, b) => Number(b.conduite === p?.conduite) - Number(a.conduite === p?.conduite)).slice(0, 3).map((x) => ({ libelle: `${x.court}, dans ${ARTICLE[type]}`, contraintes: { ...c, peuplement: x.id } }));
  if (!p) throw new ContrainteImpossible<ContraintesDonjon>("creature-inconnue", "peuplement", `« ${c.peuplement} » n'est pas dans les tables.`, proches(possibles));
  if (possibles.includes(p) || (p.lieux[type] && convient(p, niveau, personnages, largeurAxe(type), 0.42))) return p;
  if (!p.lieux[type]) {
    const ailleurs = TYPES_DONJON.filter((t) => p.lieux[t] && convient(p, niveau, personnages, largeurAxe(t), 0.42)).slice(0, 2).map((t): Alternative<ContraintesDonjon> => ({ libelle: `${p.court}, dans ${ARTICLE[t]}`, contraintes: { ...c, type: t } }));
    throw new ContrainteImpossible<ContraintesDonjon>("occupants-impossibles-ici", "peuplement", `${p.nom.charAt(0).toUpperCase()}${p.nom.slice(1)} ne s'installent pas dans ${ARTICLE[type]}${voulait ? "" : " (le type tiré ici)"}.`, [...ailleurs, ...proches(possibles)]);
  }
  const niveaux = Array.from({ length: 10 }, (_, i) => i + 1).filter((n) => convient(p, n, personnages, largeurAxe(type), 0.42)).sort((a, b) => Math.abs(a - niveau) - Math.abs(b - niveau));
  throw new ContrainteImpossible<ContraintesDonjon>(
    "occupants-hors-niveau", "peuplement",
    `Pour ${personnages} personnages de niveau ${niveau}, ${p.nom} ${niveaux.length && niveaux[0]! < niveau ? "ne sont plus un danger" : "sont hors de portée"}.`,
    [...niveaux.slice(0, 1).map((n): Alternative<ContraintesDonjon> => ({ libelle: `${p.court}, au niveau ${n}`, contraintes: { ...c, niveau: n } })), ...proches(possibles)],
  );
}
const ARTICLE: Record<TypeDonjon, string> = { tombeau: "un tombeau", grotte: "une grotte", mine: "une mine", fort: "un fort", temple: "un temple", repaire: "un repaire" };

type Plan = ReturnType<typeof construire>;

/** Plus proche salle qui convient, par des passages assez larges et sans secret. */
function proche(d: Pick<Donjon, "salles" | "passages" | "acces">, depuis: string, largeur: number, ok: (s: Salle) => boolean): Salle | undefined {
  const S = new Map(d.salles.map((s) => [s.id, s]));
  const vues = new Set([depuis]);
  let front = [depuis];
  while (front.length) {
    const t = front.map((id) => S.get(id)!).find(ok);
    if (t) return t;
    front = d.passages.flatMap((p) => (p.secret || p.largeur < largeur ? [] : front.includes(p.de) && !vues.has(p.vers) ? [p.vers] : front.includes(p.vers) && !vues.has(p.de) ? [p.de] : []));
    front.forEach((id) => vues.add(id));
  }
  return undefined;
}

/** Plus large passage qui mène à cette salle depuis l'entrée. */
function largeurJusqua(d: Plan, id: string): number {
  for (const l of [3, 2]) if (atteignables(d, { largeur: l }).has(id)) return l;
  return 1;
}

interface Tenue {
  p: Peuplement;
  role: Occupants["role"];
  salles: string[];
  passage: number;
}

function placer(plan: Plan, principal: Peuplement, type: TypeDonjon, taille: TailleDonjon, niveau: number, personnages: number, alea: Alea): Tenue[] {
  const libres = plan.salles.filter((s) => !s.secrete && s.profondeur > 0);
  const axe = libres.filter((s) => plan.passages.some((p) => p.vers === s.id && p.largeur === largeurAxe(type) && !p.boucle) && !s.eau).sort((a, b) => a.profondeur - b.profondeur);
  const coeur = plan.salles.find((s) => plan.fonctions.get(s.id) === MODELES[type].coeur)!;
  const out: Tenue[] = [];
  const pris = new Set<string>();
  const large = largeurAxe(type);

  // Dans un tombeau ou un temple, les vivants n'ont pas toujours passé la dernière porte.
  const gardiens = !principal.gardien && (type === "tombeau" || type === "temple") && alea.suivant() < 0.45 ? PEUPLEMENTS.filter((p) => p.gardien && p.lieux[type] && convient(p, niveau, personnages, large)) : [];
  let antre = coeur;
  if (gardiens.length) {
    out.push({ p: alea.choisir(gardiens), role: "gardien", salles: [coeur.id], passage: large });
    pris.add(coeur.id);
    antre = axe.filter((s) => s.id !== coeur.id).at(-1)!;
  }
  // L'antre au plus profond, un poste vers l'entrée si l'on sait monter la garde, le reste entre les deux.
  const salles = [antre.id];
  pris.add(antre.id);
  const reste = axe.filter((s) => !pris.has(s.id) && s.profondeur < antre.profondeur);
  if (["bande", "tribu", "culte", "mort-lent", "garde", "geant"].includes(principal.conduite) && reste.length) {
    const poste = reste[0]!;
    salles.push(poste.id);
    pris.add(poste.id);
  }
  const voulu = { petite: 2, moyenne: 4, grande: 6 }[taille];
  for (const s of melanger(alea, libres.filter((x) => !pris.has(x.id) && x.danger >= 2 && x.profondeur <= antre.profondeur))) {
    if (salles.length >= voulu) break;
    if (largeurJusqua(plan, s.id) < 2 && alea.suivant() < 0.4) continue;
    salles.push(s.id);
    pris.add(s.id);
  }
  out.push({ p: principal, role: "principal", salles, passage: large });

  // Un voisin discret, à l'écart : il vit des restes ou des morts, et les autres évitent sa salle.
  if (taille !== "petite" || alea.suivant() < 0.4) {
    const v = PEUPLEMENTS.filter((p) => p.voisin && p.lieux[type] && p.id !== principal.id && !out.some((t) => t.p.id === p.id) && (p.id === "vermine" ? niveau <= 4 : convient(p, niveau, personnages, 1)));
    const ou = libres.filter((s) => !pris.has(s.id) && s.danger >= 2 && s.danger <= 4 && !axe.includes(s));
    if (v.length && ou.length) {
      const s = alea.choisir(ou);
      out.push({ p: alea.choisir(v), role: "voisin", salles: [s.id], passage: largeurJusqua(plan, s.id) });
    }
  }
  return out;
}

// ---------- 3. ce qu'on trouve ----------

/** Assez organisés pour tenir une clé, un piège ou un coffre. */
const habileCle = (p: Peuplement): boolean => ["bande", "tribu", "culte"].includes(p.conduite);

const STYLE_TYPE: Record<TypeDonjon, Style> = { tombeau: "noble", grotte: "sauvage", mine: "mine", fort: "soldat", temple: "temple", repaire: "brigand" };
const STYLE_CONDUITE: Partial<Record<Peuplement["conduite"], Style>> = { bande: "brigand", tribu: "marchand", culte: "temple", geant: "marchand", dragon: "noble" };
const AMBIANCES: Record<TypeDonjon, string[]> = {
  tombeau: ["L'air n'a pas bougé depuis longtemps, il a un goût de pierre.", "Aucun bruit, pas même une goutte d'eau.", "La poussière retombe derrière vous, plus lentement qu'ailleurs."],
  grotte: ["Une goutte tombe, toujours au même endroit.", "L'air est humide et froid, les voix portent loin.", "La roche est grasse sous la main."],
  mine: ["Le bois craque, quelque part au-dessus.", "Une poussière fine danse dans la lumière.", "L'air est lourd, les lampes brûlent plus bas."],
  fort: ["Le vent siffle dans les fentes des murs.", "Des corneilles s'envolent et ne reviennent pas.", "La pluie a dessiné de longues traces noires sur les murs."],
  temple: ["Vos pas sonnent comme s'il y avait quelqu'un derrière.", "La lumière tombe de très haut, en biais.", "Quelque chose, ici, donne envie de parler bas."],
  repaire: ["Une odeur de lampe à huile flotte encore.", "On entend la rue, très loin au-dessus.", "Le sol a été balayé il y a peu."],
};

export function genererDonjon(d: DemandeDonjon): Donjon {
  const racine = creerAlea(d.graine);
  const tirages = d.tirages ?? {};
  /** Un élément tiré à nouveau prend une autre graine ; les autres gardent la leur. */
  const pour = (nom: string) => racine.derive(`${nom}#${tirages[nom] ?? 0}`);
  const c = d.contraintes ?? {};
  const niveau = niveauValide(c.niveau ?? d.niveau);
  const personnages = Math.min(6, Math.max(3, c.personnages ?? 4));
  const type = c.type ?? peser(pour("type"), typesPour(c.peuplement, niveau, personnages), (t) => d.attrait?.[t] ?? 1);
  const taille = c.taille ?? peser(pour("taille"), TAILLES_DONJON, (t) => ({ petite: 2, moyenne: 4, grande: 1 })[t]);
  const m = MODELES[type];

  const principal = choisirPeuplement(pour("occupants"), type, c, niveau, personnages, !!c.type);
  const plan = construire({ type, taille }, racine.derive(`plan/${taille}/${type}#${tirages.plan ?? 0}`));
  const S = new Map(plan.salles.map((s) => [s.id, s]));
  const coeur = plan.salles.find((s) => plan.fonctions.get(s.id) === m.coeur)!;
  const tenues = placer(plan, principal, type, taille, niveau, personnages, pour("occupants").derive("places"));
  const parSalle = new Map(tenues.flatMap((t) => t.salles.map((id) => [id, t] as const)));

  // Portes verrouillées : seulement si la clé se trouve de ce côté-ci, sans fouiller un secret.
  const serrures = racine.derive("serrures");
  for (const p of plan.passages) {
    const s = S.get(p.vers)!;
    if (!p.porte || p.secret || p.boucle || !(s === coeur || (plan.fonctions.get(s.id)!.coffre && serrures.suivant() < 0.5))) continue;
    const tenant = parSalle.get(s.id);
    // Des bêtes ne vivent pas derrière une porte fermée à clé : elles n'en sortiraient plus.
    if (tenant && vivant(tenant.p) && !habileCle(tenant.p)) continue;
    const ici = atteignables({ ...plan, passages: plan.passages.filter((x) => x !== p) }, { cles: true });
    if (ici.has(s.id)) continue; // une boucle contourne la porte : la fermer ne servirait à rien
    const candidates = plan.salles.filter((x) => ici.has(x.id) && !x.secrete && x.profondeur > 0 && x.id !== p.de);
    const chezEux = candidates.filter((x) => tenant && parSalle.get(x.id)?.p.id === tenant.p.id);
    const l = chezEux.length ? chezEux : candidates;
    if (!l.length) continue;
    const cle = serrures.choisir(l);
    p.porte.verrou = { dd: 15, cle: cle.id, nomCle: serrures.choisir(["une clé de fer à trois dents", "une clé de bronze, usée d'un côté", "une clé longue comme la main", "une clé attachée à un ruban noir"]) };
  }
  // Contrôle final : tout s'ouvre, dans un ordre possible.
  if (atteignables(plan, { cles: true, secrets: true }).size !== plan.salles.length) for (const p of plan.passages) if (p.porte) delete p.porte.verrou;

  // Écologie : boire, manger, dormir, passer.
  const occupants: Occupants[] = tenues.map((t) => {
    const { p } = t;
    const base = { peuplement: p.id, nom: p.nom, role: t.role, salles: t.salles, passage: 1, pourquoi: t.role === "gardien" && t.p.gardien ? `${p.lieux[type]!}. ${capitale(principal.les)} n'ont jamais passé leur porte` : p.lieux[type]! };
    if (!vivant(p)) return { ...base, ecologie: capitale(p.tient!) };
    const antre = t.salles[0]!;
    const eau = proche(plan, antre, 1, (s) => !!s.eau)!;
    const vivres = proche(plan, antre, 1, (s) => !!plan.fonctions.get(s.id)!.vivres);
    const lits = t.salles.find((id) => S.get(id)!.decor.includes("lits")) ?? antre;
    return { ...base, eau: eau.id, vivres: vivres && t.role === "principal" ? vivres.id : ["gelee", "vermine"].includes(p.conduite) ? antre : "dehors", repos: lits, ecologie: "" };
  });

  // Combats : la difficulté suit le danger, le budget n'est jamais dépassé.
  const activites = new Set<string>();
  for (const [k, t] of tenues.entries()) {
    t.salles.forEach((id, i) => {
      const s = S.get(id)!;
      const alea = pour(`combat-${t.role}`).derive(id).derive(String(tirages[id] ?? 0));
      const difficulte = s.danger >= 5 ? "elevee" : s.danger >= 3 && t.role !== "voisin" ? "moderee" : "faible";
      const b = budget(niveau, personnages, difficulte);
      // Au premier poste, une partie du budget seulement : l'entrée reste la plus sûre.
      const limite = Math.floor(b * (s.danger === 2 && t.role === "principal" ? 0.8 : 1));
      const passage = Math.min(t.passage, largeurJusqua(plan, id));
      const groupes = composer(alea, { budget: limite, niveau, personnages, membres: t.p.membres, chefs: i === 0 && t.role !== "voisin" ? t.p.chefs : [], passage });
      if (!groupes) return;
      // Ceux qui sont là décident de la scène : trois chiens ne jouent pas aux dés.
      const conduite = conduiteDe(groupes, t.p.conduite);
      const E = EN_SALLE[conduite];
      // Le libellé dit la difficulté réelle, pas celle qu'on visait.
      const px = pxDe(groupes);
      const reelle = (["faible", "moderee", "elevee"] as const).find((x) => px <= budget(niveau, personnages, x))!;
      const role = t.role !== "voisin" && (t.p.chefs.includes(groupes[0]!.id) || (i === 0 && ["garde", "predateur"].includes(conduite))) ? "chef" : i === 1 && t.role === "principal" ? "guet" : "vie";
      const l = E[role].filter((x) => !activites.has(x));
      const activite = alea.choisir(l.length ? l : E.vie.some((x) => !activites.has(x)) ? E.vie.filter((x) => !activites.has(x)) : E[role]);
      activites.add(activite);
      const issues = [E.issue, ISSUES_COMMUNES].map((x) => x.filter((y) => !activites.has(y))).find((x) => x.length) ?? E.issue;
      const issue = alea.choisir(issues);
      activites.add(issue);
      s.combat = { groupes, px, budget: budget(niveau, personnages, reelle), difficulte: reelle, activite, issue };
      const passe = Math.max(...groupes.map((g) => PASSAGE[CREATURE[g.id]!.taille]));
      occupants[k]!.passage = Math.max(occupants[k]!.passage, passe);
    });
  }
  // Le plus gros doit pouvoir aller boire et sortir : sinon on lui trouve une autre eau, sur un passage assez large.
  for (const [k, o] of occupants.entries()) {
    const { p } = tenues[k]!;
    if (!o.eau) continue;
    const eau = proche(plan, o.salles[0]!, o.passage, (s) => !!s.eau);
    if (eau) o.eau = eau.id;
    // Le plus gros ne passe pas la porte du dortoir : ils dorment dans l'antre.
    if (!atteignables(plan, { largeur: o.passage, depuis: o.salles[0]! }).has(o.repos!)) o.repos = o.salles[0]!;
    if (o.vivres !== "dehors" && o.vivres !== o.salles[0]) o.vivres = proche(plan, o.salles[0]!, o.passage, (s) => !!plan.fonctions.get(s.id)!.vivres)?.id ?? "dehors";
    const nom = (id: string) => `${S.get(id)!.numero}. ${S.get(id)!.nom}`;
    const ils = p.genre === "f" ? "elles" : "ils";
    o.ecologie = `${capitale(ils)} ${p.boire} (${nom(o.eau!)}), ${p.manger} (${o.vivres === "dehors" ? `${ils} sortent par l'entrée` : nom(o.vivres!)}), ${p.dormir} (${nom(o.repos!)})`;
  }

  // Bâtisseur, puis occupants de passage : chacun laisse des traces là où il est allé.
  const hist = pour("histoire");
  const bat = hist.choisir(BATISSEURS[type]);
  const passes = melanger(hist, PASSAGES.filter((x) => x.types.includes(type))).slice(0, taille === "petite" ? 1 : 2);
  // Du plus ancien au plus récent : « il y a trente ans » avant « il y a dix ans ».
  const ORDRE = ["cinquante", "trente-cinq", "trente ", "vingt-cinq", "vingt ", "quinze", "douze", "dix "];
  passes.sort((a, b) => ORDRE.findIndex((x) => a.quand.includes(x)) - ORDRE.findIndex((x) => b.quand.includes(x)));

  const vues = racine.derive("descriptions");
  const dits = new Set<string>();
  const unique = (l: readonly string[], alea: Alea): string | undefined => {
    const r = l.filter((x) => !dits.has(x));
    if (!r.length) return undefined;
    const t = alea.choisir(r);
    dits.add(t);
    return t;
  };
  const traces = [
    ...bat.traces.map((t) => ({ ...t, de: bat.qui.startsWith("personne") ? "Le lieu lui-même" : "Les bâtisseurs" })),
    ...passes.flatMap((x) => melanger(hist, x.traces).slice(0, 2).map((t) => ({ ...t, de: `${capitale(x.qui)}, ${x.quand}` }))),
  ];
  const parNumero = [...plan.salles].sort((a, b) => a.numero - b.numero);
  for (const s of parNumero) {
    const alea = vues.derive(`${s.id}#${tirages[s.id] ?? 0}`);
    const f = plan.fonctions.get(s.id)!;
    const t = parSalle.get(s.id);
    // Une salle tenue montre ses occupants ; une salle vide, ceux d'avant.
    const signe = t ? unique(t.p.signes, alea) : undefined;
    let suite = signe;
    if (!suite && !s.secrete && traces.length) {
      const x = traces.shift()!;
      suite = x.lu;
      s.traces.push(`${x.de}. ${x.mj}`);
    }
    suite ??= unique(AMBIANCES[type], alea) ?? unique(["Rien ne bouge.", "Le silence est complet.", "La lampe éclaire tout, et rien n'attire l'œil.", "Vos pas soulèvent un peu de poussière.", "Il fait plus froid ici qu'à côté.", "Un vieux bruit d'eau vient de derrière le mur."], alea);
    s.lecture = [alea.choisir(f.lu), suite].filter(Boolean).join(" ");
    if (t) s.raison = `${f.raison}. Aujourd'hui, ${usage(t, s, occupants[tenues.indexOf(t)]!)}`;
    else if (s.eau) s.raison = `${f.raison}. Aujourd'hui, tout ce qui vit ici vient y boire`;
  }
  // Les traces qui restent s'ajoutent aux salles tenues, sans changer la lecture.
  for (const x of traces) {
    const s = parNumero.find((q) => !q.secrete && !q.traces.length);
    if (s) s.traces.push(`${x.de}. À voir en cherchant : ${x.lu.charAt(0).toLowerCase()}${x.lu.slice(1).replace(/\.$/, "")}. ${x.mj}`);
  }

  // Trésor : la part du lion au fond, le vrai secret derrière le mur.
  const richesse = pour("tresor");
  const total = valeurTotale(niveau, personnages);
  const magie = new Set<string>();
  const duTemps = STYLE_TYPE[type];
  const styleDe = (t?: Tenue): Style => (t && STYLE_CONDUITE[t.p.conduite]) || duTemps;
  const arts = new Set<string>();
  const butin = (s: Salle, part: number, nbMagie: number, style: Style, provenance: string) => {
    const b = tirerButin(richesse.derive(`${s.id}#${tirages[s.id] ?? 0}`), { valeur: total * part, style, niveau, magie: nbMagie, pris: magie, arts });
    s.butin = { provenance, ...b };
  };
  const chefs = parSalle.get(coeur.id);
  butin(coeur, 0.45, taille === "petite" ? 1 : richesse.entier(1, 2), chefs?.role === "gardien" || chefs?.p.gardien ? duTemps : styleDe(chefs), provenanceCoeur(chefs, bat.qui));
  const cache = plan.salles.find((s) => s.secrete)!;
  butin(cache, 0.25, 1, duTemps, `Caché par ${bat.qui.startsWith("personne") ? passes[0]!.qui : bat.qui} ; personne n'y a touché depuis`);
  const coffres = parNumero.filter((s) => s !== coeur && s !== cache && s.profondeur > 0 && plan.fonctions.get(s.id)!.coffre);
  coffres.slice(0, taille === "petite" ? 1 : 3).forEach((s) => {
    const t = parSalle.get(s.id);
    butin(s, 0.1, 0, styleDe(t), t && habileCle(t.p) ? "La part de l'un d'eux, cachée aux autres" : `Oublié par ${passes[0]!.qui}, sous une pierre ou une planche`);
  });

  // Pièges : là où un bâtisseur ou un occupant avait une raison d'en mettre.
  const pieges = pour("pieges");
  const poses = new Set<string>();
  const habiles = habileCle(principal);
  const nombre = { petite: 1, moyenne: 2, grande: 3 }[taille];
  const ouPieger = melanger(pieges, plan.salles.filter((s) => !s.combat && s.profondeur > 0 && s.danger >= 2)).sort((a, b) => Number(!!b.butin) - Number(!!a.butin));
  for (const s of ouPieger) {
    if (poses.size >= nombre) break;
    const p = tirerPiege(pieges.derive(s.id).derive(String(tirages[s.id] ?? 0)), { type, niveau, habiles, coffre: !!s.butin, pris: poses, scellee: !!s.secrete });
    if (!p) continue;
    const { id, ...piege } = p;
    poses.add(id);
    s.piege = piege;
  }

  // Clés, indices et eau : écrits là où on les trouve, et là où ils servent.
  for (const p of plan.passages) {
    const v = p.porte?.verrou;
    if (v) {
      const cle = S.get(v.cle)!;
      cle.notes.push(`Clé : ${v.nomCle}, ${cle.combat ? `${habileCle(parSalle.get(cle.id)!.p) ? "au cou de l'un d'eux" : "au milieu de vieux os"}` : "dans une fente du mur, sous la poussière"}. Elle ouvre ${S.get(p.vers)!.numero}. ${S.get(p.vers)!.nom}`);
      S.get(p.vers)!.notes.push(`Porte verrouillée : Dextérité (Escamotage) DD ${v.dd}, ou Force (Athlétisme) DD ${v.dd + 3} avec du bruit. La clé est en ${cle.numero}. ${cle.nom}`);
    }
    if (p.secret) {
      const { indice, salleIndice, dd } = p.secret;
      S.get(salleIndice)!.notes.push(`Indice : ${indice}. Il mène au passage caché de ${S.get(p.de)!.numero}. ${S.get(p.de)!.nom}`);
      S.get(p.de)!.notes.push(`Passage caché vers ${S.get(p.vers)!.numero}. ${S.get(p.vers)!.nom} : Intelligence (Investigation) DD ${dd}, DD ${dd - 5} avec l'indice`);
      if (p.boucle) S.get(p.vers)!.notes.push(`Le passage caché de ${S.get(p.de)!.numero}. ${S.get(p.de)!.nom} débouche ici`);
    }
  }
  for (const a of plan.acces)
    if (a.secret) S.get(a.salle)!.notes.push(`Second accès : ${a.nom.charAt(0).toLowerCase()}${a.nom.slice(1)}. Du dehors, Sagesse (Survie) DD ${a.secret.dd} pour le trouver : ${a.secret.indice}`);
  for (const o of occupants) if (o.eau && o.role === "principal" && !["gelee", "vermine"].includes(PEUPLEMENT[o.peuplement]!.conduite)) S.get(o.eau)!.notes.push(`Eau : ${PEUPLEMENT[o.peuplement]!.les} y passent plusieurs fois par jour. En attendant ici, on les surprend par petits groupes`);

  const naturel = bat.qui.startsWith("personne");
  return {
    version: 1, type, taille, niveau, personnages,
    batisseur: naturel ? "la nature" : bat.qui,
    eres: [
      { titre: "À l'origine", texte: naturel ? `${capitale(bat.quand)}, ${bat.but}. ${bat.fin}` : `${type === "mine" ? "Creusée" : "Bâti"} par ${bat.qui}, ${bat.quand}, ${bat.but}. ${bat.fin}` },
      ...passes.map((x) => ({ titre: capitale(x.quand), texte: `${capitale(x.qui)} ${x.fait}` })),
      { titre: "Aujourd'hui", texte: `${capitale(principal.nom)} : ${principal.lieux[type]}` },
    ],
    occupants, salles: parNumero, passages: plan.passages, acces: plan.acces, largeur: plan.largeur, hauteur: plan.hauteur,
    explorees: (d.explorees ?? []).filter((id) => S.has(id)),
    attaches: {}, contraintes: c.peuplement ? { peuplement: c.peuplement } : {}, tirages,
  };
}

/** Ce que les occupants font de la salle, et pourquoi celle-là. */
function usage(t: Tenue, s: Salle, o: Occupants): string {
  const { les } = t.p;
  const ils = t.p.genre === "f" ? "elles" : "ils";
  // « la vermine » et « le culte » se disent au pluriel ailleurs, pas ici.
  const v = (un: string, des: string) => (/^les /.test(les) ? des : un);
  if (t.role === "voisin") return `${les} ${v("l'occupe", "l'occupent")}, et les autres évitent la salle`;
  if (t.salles[0] === s.id) return vivant(t.p) ? `${les} y ${v("a son", "ont leur")} antre : c'est le point le plus loin de l'entrée qu'${ils} tiennent` : `${les} la gardent, comme au premier jour`;
  if (t.salles[1] === s.id && s.danger <= 3 && ["bande", "tribu", "culte", "geant", "mort-lent", "garde"].includes(t.p.conduite)) return `${les} s'en servent de poste : on n'atteint pas la suite sans passer ici`;
  if (o.vivres === s.id) return `${les} y mangent et y gardent leurs réserves`;
  if (o.repos === s.id) return `${les} y dorment`;
  if (!vivant(t.p)) return `${les} y attendent, sans bouger, que quelqu'un entre`;
  if (s.eau) return `${les} y puisent leur eau`;
  if (["gelee", "vermine"].includes(t.p.conduite)) return `${les} y viennent par les fentes, quand il y a quelque chose à manger`;
  return `${les} y passent leurs journées, entre l'antre et la sortie`;
}

function provenanceCoeur(t: Tenue | undefined, batisseur: string): string {
  if (!t || t.role === "gardien" || t.p.gardien) return `Déposé là par ${batisseur.startsWith("personne") ? "les premiers occupants" : batisseur}, et gardé depuis`;
  if (t.p.conduite === "bande") return "Le butin de la bande, pas encore partagé : trois mois de coups sur les routes";
  if (t.p.conduite === "culte") return "Les dons des fidèles, forcés pour la plupart";
  if (t.p.conduite === "tribu") return "Le tribut versé au chef, chacun a dû apporter sa part";
  if (vivant(t.p)) return "Ce que portaient les proies, resté là faute d'intérêt";
  return "Les affaires de ceux qui sont venus avant vous, et ne sont pas remontés";
}

/** Types où ce peuplement tient, ou tous. */
function typesPour(peuplement: string | undefined, niveau: number, personnages: number): readonly TypeDonjon[] {
  const p = peuplement ? PEUPLEMENT[peuplement] : undefined;
  const l = p ? TYPES_DONJON.filter((t) => p.lieux[t] && convient(p, niveau, personnages, largeurAxe(t), 0.42)) : [];
  if (l.length) return l;
  const habites = p ? TYPES_DONJON.filter((t) => p.lieux[t]) : [];
  return habites.length ? habites : TYPES_DONJON;
}
