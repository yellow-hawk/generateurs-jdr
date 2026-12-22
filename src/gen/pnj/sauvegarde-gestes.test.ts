// Tout carnet sauvegardé doit se rouvrir : export puis import après chaque geste possible, dans un carnet d'avant les portraits.
import { beforeEach, describe, expect, it } from "vitest";
import { construireExemple } from "../../core/exemple";
import { annulerDernier } from "../../core/monde";
import { ELEMENTS } from "../../core/pnj";
import { BaseCarnet, exporterMonde, importerMonde } from "../../core/stockage";
import type { SauvegardeMonde } from "../../core/types";
import { apparenceDe } from "../portraits/deduire";
import { creerPnj, regenererElement, remplirCasePnj } from "./actions";
import { ContrainteImpossible } from "./erreurs";

let n = 0;
let db: BaseCarnet;
/** L'exemple tel qu'il était avant le lot D5 : aucune apparence écrite. */
const ancien = (): SauvegardeMonde => {
  const s = construireExemple();
  for (const e of s.entites) delete e.donnees.apparence;
  return s;
};
const M = construireExemple().monde.id;
const PNJ = ancien().entites.filter((e) => e.type === "pnj").map((e) => e.id);

/** Passe par le texte du fichier, comme le bouton du sommaire. */
async function allerRetour(quoi: string): Promise<void> {
  const fichier = JSON.stringify(await exporterMonde(db, M));
  const autre = new BaseCarnet(`retour-${++n}`);
  await expect(importerMonde(autre, JSON.parse(fichier)), quoi).resolves.toBeTruthy();
  const sans = (s: SauvegardeMonde) => JSON.parse(JSON.stringify({ ...s, exporteLe: "", liens: [...s.liens].sort((a, b) => a.id.localeCompare(b.id)), cases: [...s.cases].sort((a, b) => a.id.localeCompare(b.id)) }));
  expect(sans(await exporterMonde(autre, M)), quoi).toEqual(sans(JSON.parse(fichier) as SauvegardeMonde));
  await autre.delete();
}

beforeEach(async () => {
  db = new BaseCarnet(`gestes-${++n}`);
  await importerMonde(db, ancien());
});

describe("export puis import après chaque geste", () => {
  it.each(PNJ)("%s, écrit à la main", async (id) => {
    await allerRetour("carnet d'avant");
    await regenererElement(db, id, "visage");
    await allerRetour("autre visage");
    await regenererElement(db, id, "visage");
    await allerRetour("encore un autre visage");
    await annulerDernier(db, M);
    await allerRetour("Ctrl+Z");
    // Les éléments d'une page écrite à la main ne se tirent pas : refus net, rien d'abîmé.
    for (const e of ELEMENTS.filter((x) => x !== "visage")) await expect(regenererElement(db, id, e)).rejects.toBeInstanceOf(ContrainteImpossible);
    await allerRetour("refus");
    for (const c of (await exporterMonde(db, M)).cases.filter((x) => x.surEntite === id && x.type === "pnj")) {
      await remplirCasePnj(db, c.id);
      await allerRetour(`case « ${c.libelle} »`);
    }
    const cree = await creerPnj(db, M, { page: id });
    await allerRetour("PNJ créé depuis cette page");
    for (const e of ELEMENTS) {
      await regenererElement(db, cree.id, e).catch((x: unknown) => expect(x).toBeInstanceOf(ContrainteImpossible));
      await allerRetour(`autre ${e}`);
    }
    await annulerDernier(db, M);
    await allerRetour("Ctrl+Z du dernier tirage");
  });
  it("un objet reconnu dans le texte, sans cause ni source, fait l'aller-retour", async () => {
    await regenererElement(db, "odile-varenne", "visage");
    const e = (await db.entites.get("odile-varenne"))!;
    expect(apparenceDe(e)!.objets.length).toBeGreaterThan(0);
    expect(e.donnees.apparence!.objets[0]!.cause).toBeUndefined();
    await allerRetour("Odile");
  });
  it("un fichier abîmé reste refusé", async () => {
    const s = construireExemple();
    (s.entites.find((e) => e.id === "frewin")!.donnees.apparence!.objets[0] as unknown as Record<string, unknown>).cause = 12;
    await expect(importerMonde(new BaseCarnet(`refus-${++n}`), JSON.parse(JSON.stringify(s)))).rejects.toThrow("cause");
  });
});
