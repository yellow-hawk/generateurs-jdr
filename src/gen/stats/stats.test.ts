// Les profils comparés à une copie des valeurs du SRD 5.1 (voir CREDITS.md pour les sources).
import { describe, expect, it } from "vitest";
import { CARACS, PEUPLES, modificateur } from "../../core/pnj";
import { PROFILS } from "./profils";
import { construireBloc, degats, ecrireDes, moyennePv } from "./bloc";
import reference from "./reference-srd51.json";

type Ref = (typeof reference)["garde"];
const TYPES: Record<string, string> = { bludgeoning: "contondants", piercing: "perforants", slashing: "tranchants" };

describe("profils du SRD 5.1", () => {
  it("chaque profil a sa référence", () => expect(Object.keys(PROFILS).sort()).toEqual(Object.keys(reference).sort()));

  it.each(Object.values(PROFILS).map((p) => [p.id, p] as const))("%s : mêmes valeurs que la référence, et calculs justes", (id, p) => {
    const r = (reference as unknown as Record<string, Ref>)[id]!;
    expect({ ca: p.ca, pv: p.pv.moyenne, des: [p.pv.nombre, p.pv.bonus], vitesse: p.vitesse, caracs: p.caracs, fp: p.fp, px: p.px, passive: p.passive }).toEqual({
      ca: r.ca, pv: r.pv, des: r.des, vitesse: r.vitesse, caracs: r.caracs, fp: r.fp, px: r.px, passive: r.passive,
    });
    expect(p.competences ?? {}).toEqual(r.competences);
    expect(p.sauvegardes ?? {}).toEqual(r.sauvegardes);
    expect(p.attaques.map((a) => ({ toucher: a.toucher, des: a.des, bonus: a.bonus, type: a.degats, portee: a.portee ?? null }))).toEqual(
      r.attaques.map((a) => ({ toucher: a.toucher, des: a.des, bonus: a.bonus, type: TYPES[a.type], portee: a.portee })),
    );
    expect(p.attaques.map((a) => degats(a.des, a.bonus).split(" ")[0])).toEqual(r.attaques.map((a) => String(a.moyenne)));
    expect(moyennePv(p.pv.nombre, 8, p.pv.bonus)).toBe(p.pv.moyenne);
    expect(p.pv.bonus).toBe(p.pv.nombre * modificateur(p.caracs[2]));
    expect(CARACS).toHaveLength(p.caracs.length);
  });
});

describe("bloc affiché", () => {
  it("les traits du peuple s'ajoutent, le FP et les caractéristiques ne bougent pas", () => {
    for (const peuple of PEUPLES) {
      const b = construireBloc({ profil: "garde", peuple, genre: "f", alignement: "neutre" });
      expect(b.fp).toBe("1/8");
      expect(b.vitesse).toBe(["nain", "halfelin", "gnome"].includes(peuple) ? 7.5 : 9);
      expect(b.sens.length).toBe(["humain", "halfelin"].includes(peuple) ? 0 : 1);
      expect(b.langues[0]).toBe("commun");
      expect(new Set(b.langues).size).toBe(b.langues.length);
    }
  });
  it("écriture des dés", () => {
    expect(ecrireDes({ nombre: 2, faces: 8, bonus: 2 })).toBe("2d8 + 2");
    expect(ecrireDes({ nombre: 1, faces: 8, bonus: 0 })).toBe("1d8");
  });
});
