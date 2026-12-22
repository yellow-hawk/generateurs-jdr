// Donjon généré : ce que garde `donnees.donjon` (MJ seul) et ce que les joueurs en voient (`donnees.plan`).
// Unité du plan : la case de 1,50 m. Le dessin est dans ui/cartes, la génération dans gen/donjon.

export const TYPES_DONJON = ["tombeau", "grotte", "mine", "fort", "temple", "repaire"] as const;
export type TypeDonjon = (typeof TYPES_DONJON)[number];
export const TAILLES_DONJON = ["petite", "moyenne", "grande"] as const;
export type TailleDonjon = (typeof TAILLES_DONJON)[number];
export const DIFFICULTES = ["faible", "moderee", "elevee"] as const;
export type Difficulte = (typeof DIFFICULTES)[number];

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Case = [x: number, y: number];

export interface Groupe {
  /** Créature du bestiaire. */
  id: string;
  n: number;
}

export interface Combat {
  groupes: Groupe[];
  px: number;
  /** Budget de PX de cette salle : jamais dépassé. */
  budget: number;
  difficulte: Difficulte;
  /** Ce qu'elles font quand le groupe arrive. */
  activite: string;
  /** Comment éviter le combat. */
  issue: string;
}

export interface Piege {
  nom: string;
  declencheur: string;
  indice: string;
  desamorcer: string;
  effet: string;
  /** Qui l'a posé, et pourquoi il marche encore. */
  pourquoi: string;
}

export interface Butin {
  /** Où, à qui, pourquoi ici. */
  provenance: string;
  po: number;
  lignes: string[];
  /** Objets magiques, par identifiant. */
  magie: string[];
}

export interface Salle {
  /** Stable : « s3 ». */
  id: string;
  numero: number;
  fonction: string;
  nom: string;
  /** Passages à franchir depuis l'entrée, sans compter les secrets. */
  profondeur: number;
  danger: 1 | 2 | 3 | 4 | 5;
  rect: Rect;
  /** Salle ronde ou irrégulière : « 1 » pour le sol, ligne par ligne. Absent : rectangle plein. */
  masque?: string[];
  decor: string[];
  eau?: boolean;
  /** On n'y entre que par un passage secret. */
  secrete?: boolean;
  /** À lire aux joueurs. */
  lecture: string;
  raison: string;
  /** Ce que les occupants successifs y ont laissé. */
  traces: string[];
  combat?: Combat;
  piege?: Piege;
  butin?: Butin;
  /** Autres faits utiles au MJ (clé, indice, eau). */
  notes: string[];
}

export interface Passage {
  id: string;
  de: string;
  vers: string;
  /** En cases. */
  largeur: number;
  cases: Case[];
  /** Relie deux salles déjà reliées autrement. */
  boucle?: boolean;
  porte?: { case: Case; sens: "h" | "v"; verrou?: { dd: number; cle: string; nomCle: string } };
  secret?: { dd: number; indice: string; salleIndice: string; trouve?: boolean };
}

export interface Acces {
  id: string;
  salle: string;
  nom: string;
  case: Case;
  /** Côté de la salle où il s'ouvre. */
  cote: "n" | "s" | "e" | "o";
  secret?: { dd: number; indice: string; trouve?: boolean };
}

export interface Occupants {
  peuplement: string;
  nom: string;
  role: "principal" | "voisin" | "gardien";
  /** Salles tenues, la première est leur antre. */
  salles: string[];
  pourquoi: string;
  /** Absent si la créature n'en a pas besoin. « dehors » : elle sort par l'entrée. */
  eau?: string;
  vivres?: string;
  repos?: string;
  ecologie: string;
  /** Passage nécessaire au plus gros, en cases. */
  passage: number;
}

export interface Ere {
  titre: string;
  texte: string;
}

export interface Donjon {
  version: 1;
  type: TypeDonjon;
  taille: TailleDonjon;
  niveau: number;
  personnages: number;
  batisseur: string;
  eres: Ere[];
  occupants: Occupants[];
  salles: Salle[];
  passages: Passage[];
  acces: Acces[];
  largeur: number;
  hauteur: number;
  /** Salles vues par le groupe, dans l'ordre. */
  explorees: string[];
  /**
   * Les joueurs connaissent ce lieu, même si aucune salle n'est explorée : sa page leur reste ouverte, sans plan.
   * « ecrit » : la page existait avant le plan. « vu » : ils y sont entrés avant un nouveau plan.
   */
  connu?: "ecrit" | "vu";
  /** Pages du carnet liées, fixées à la création. */
  attaches: { lieu?: string; faction?: string; commanditaire?: string; motif?: string };
  contraintes: { peuplement?: string };
  /** Nouveaux tirages déjà faits, par élément (« nom », « occupants », « s3 »…). */
  tirages: Record<string, number>;
}

// ---------- ce qui se dessine ----------

export interface SalleVue {
  id: string;
  nom: string;
  rect: Rect;
  masque?: string[];
  decor: string[];
  /** Déjà lue aux joueurs. */
  lecture?: string;
  /** MJ seulement. */
  mj?: { numero: number; danger: number; secrete: boolean; vue: boolean; occupants?: string; piege?: string; butin?: boolean };
}
export interface PassageVu {
  id: string;
  cases: Case[];
  largeur: number;
  porte?: { case: Case; sens: "h" | "v"; verrou?: boolean };
  /** Suite inconnue : on dessine l'amorce, puis « ? ». */
  amorce?: boolean;
  mj?: { secret: boolean };
}
export interface PlanVu {
  type: TypeDonjon;
  largeur: number;
  hauteur: number;
  salles: SalleVue[];
  passages: PassageVu[];
  acces: { nom: string; case: Case; cote: Acces["cote"]; mj?: { secret: boolean } }[];
}

const cle = (x: number, y: number) => `${x},${y}`;

/** Cases de sol d'une salle. */
export function casesSalle(s: { rect: Rect; masque?: string[] }): Case[] {
  const out: Case[] = [];
  for (let j = 0; j < s.rect.h; j++) for (let i = 0; i < s.rect.w; i++) if (!s.masque || s.masque[j]![i] === "1") out.push([s.rect.x + i, s.rect.y + j]);
  return out;
}

const LONGUEUR_AMORCE = 3;

/** Début d'un couloir, vu depuis une salle : les cases à moins de 3 pas de son sol. */
function amorce(p: Passage, s: Salle): Case[] {
  const sol = new Set(casesSalle(s).map(([x, y]) => cle(x, y)));
  const reste = new Map(p.cases.map((c) => [cle(...c), c]));
  let front = p.cases.filter(([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => sol.has(cle(x + i!, y + j!))));
  // Carnets d'avant la correction : un couloir pouvait s'arrêter à une case du sol. On part de sa case la plus proche.
  if (!front.length) {
    const cases = casesSalle(s);
    const loin = ([x, y]: Case) => cases.reduce((m, [a, b]) => Math.min(m, Math.abs(a - x) + Math.abs(b - y)), Infinity);
    const d = Math.min(...p.cases.map(loin));
    front = p.cases.filter((c) => loin(c) === d);
  }
  const out: Case[] = [];
  for (let k = 0; k < LONGUEUR_AMORCE && front.length; k++) {
    for (const c of front) reste.delete(cle(...c));
    out.push(...front);
    front = [...reste.values()].filter(([x, y]) => front.some(([a, b]) => Math.abs(a - x) + Math.abs(b - y) === 1));
  }
  return out;
}

/**
 * Plan tel que la vue a le droit de le voir. En version joueurs : salles explorées seulement, sans numéro ni danger,
 * identifiants refaits dans l'ordre d'exploration, passages secrets absents tant qu'ils ne sont pas trouvés,
 * et cadre calculé sur ce qui est connu (la taille du plan ne dit rien du reste).
 */
export function planVu(d: Donjon, vue: "joueurs" | "mj", decrire?: (s: Salle) => string | undefined): PlanVu {
  if (vue === "mj")
    return {
      type: d.type,
      largeur: d.largeur,
      hauteur: d.hauteur,
      salles: d.salles.map((s) => {
        const occupants = decrire?.(s);
        return {
          id: s.id, nom: s.nom, rect: s.rect, ...(s.masque ? { masque: s.masque } : {}), decor: s.decor,
          mj: { numero: s.numero, danger: s.danger, secrete: !!s.secrete, vue: d.explorees.includes(s.id), ...(occupants ? { occupants } : {}), ...(s.piege ? { piege: s.piege.nom } : {}), ...(s.butin ? { butin: true } : {}) },
        };
      }),
      passages: d.passages.map((p) => ({ id: p.id, cases: p.cases, largeur: p.largeur, ...(p.porte ? { porte: { case: p.porte.case, sens: p.porte.sens, verrou: !!p.porte.verrou } } : {}), mj: { secret: !!p.secret } })),
      acces: d.acces.map((a) => ({ nom: a.nom, case: a.case, cote: a.cote, mj: { secret: !!a.secret } })),
    };

  const vues = d.explorees.map((id) => d.salles.find((s) => s.id === id)).filter((s): s is Salle => !!s);
  const connue = new Set(vues.map((s) => s.id));
  const passages: PassageVu[] = [];
  for (const p of d.passages) {
    if (p.secret && !p.secret.trouve) continue;
    const bouts = [p.de, p.vers].filter((id) => connue.has(id));
    if (!bouts.length) continue;
    const id = `p${passages.length + 1}`;
    if (bouts.length === 2) {
      passages.push({ id, cases: p.cases, largeur: p.largeur, ...(p.porte ? { porte: { case: p.porte.case, sens: p.porte.sens } } : {}) });
      continue;
    }
    const cases = amorce(p, vues.find((s) => s.id === bouts[0])!);
    const porte = p.porte && cases.some(([x, y]) => x === p.porte!.case[0] && y === p.porte!.case[1]) ? { porte: { case: p.porte.case, sens: p.porte.sens } } : {};
    passages.push({ id, cases, largeur: p.largeur, amorce: true, ...porte });
  }
  const acces = d.acces.filter((a) => connue.has(a.salle) && (!a.secret || a.secret.trouve));
  // Recadrage sur ce qui est connu.
  const toutes = [...vues.flatMap(casesSalle), ...passages.flatMap((p) => p.cases)];
  const xs = toutes.map((c) => c[0]);
  const ys = toutes.map((c) => c[1]);
  const [x0, y0] = toutes.length ? [Math.min(...xs), Math.min(...ys)] : [0, 0];
  const bouger = ([x, y]: Case): Case => [x - x0, y - y0];
  return {
    type: d.type,
    largeur: toutes.length ? Math.max(...xs) - x0 + 1 : 0,
    hauteur: toutes.length ? Math.max(...ys) - y0 + 1 : 0,
    salles: vues.map((s, i) => ({ id: `v${i + 1}`, nom: s.nom, rect: { ...s.rect, x: s.rect.x - x0, y: s.rect.y - y0 }, ...(s.masque ? { masque: s.masque } : {}), decor: s.decor, lecture: s.lecture })),
    passages: passages.map((p) => ({ ...p, cases: p.cases.map(bouger), ...(p.porte ? { porte: { ...p.porte, case: bouger(p.porte.case) } } : {}) })),
    acces: acces.map((a) => ({ nom: a.nom, case: bouger(a.case), cote: a.cote })),
  };
}

/** Salles atteignables depuis l'entrée. `cles` : ne franchit une porte verrouillée que si la clé est déjà à portée. */
export function atteignables(d: Pick<Donjon, "salles" | "passages" | "acces">, o: { secrets?: boolean; largeur?: number; cles?: boolean; depuis?: string } = {}): Set<string> {
  const vues = new Set([o.depuis ?? d.acces[0]!.salle]);
  for (let change = true; change; ) {
    change = false;
    for (const p of d.passages) {
      if (vues.has(p.de) === vues.has(p.vers)) continue;
      if (p.secret && (!o.secrets || (o.cles && !vues.has(p.secret.salleIndice)))) continue;
      if (p.largeur < (o.largeur ?? 1)) continue;
      if (o.cles && p.porte?.verrou && !vues.has(p.porte.verrou.cle)) continue;
      vues.add(p.de).add(p.vers);
      change = true;
    }
  }
  return vues;
}
