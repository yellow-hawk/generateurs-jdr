import { describe, expect, it } from "vitest";
import { a, de, remplir } from "./francais";

const pnj = (nom: string) => ({ nom, type: "pnj" as const });
const lieu = (nom: string) => ({ nom, type: "lieu" as const });

describe("élisions et articles", () => {
  it("de", () => {
    expect(["Odile Varenne", "Bastien Lorge", "Étiert Garrin", "Hélène", "Honiette", "Yversenne", "Yolande"].map((n) => de(pnj(n)))).toEqual([
      "d'Odile Varenne", "de Bastien Lorge", "d'Étiert Garrin", "d'Hélène", "d'Honiette", "d'Yversenne", "de Yolande",
    ]);
    // Le H des nains, des gnomes et des demi-orcs s'entend.
    expect(de({ ...pnj("Hordan Kolbrand"), donnees: { pnj: { peuple: "nain" } } } as never)).toBe("de Hordan Kolbrand");
    expect(de(lieu("Hautemare"))).toBe("de Hautemare");
    expect(["Gué-Sombre", "Les Écorces", "Auberge du Bac", "Bois de Vieille-Coupe", "La Gaffe, taverne du quai", "Orvault"].map((n) => de(lieu(n)))).toEqual([
      "de Gué-Sombre", "des Écorces", "de l'Auberge du Bac", "du Bois de Vieille-Coupe", "de La Gaffe", "d'Orvault",
    ]);
    expect(de({ nom: "Compagnie du Charbon", type: "faction" })).toBe("de la Compagnie du Charbon");
  });
  it("à", () => {
    expect(["Gué-Sombre", "Les Écorces", "Auberge du Bac", "Bois de Vieille-Coupe"].map((n) => a(lieu(n)))).toEqual(["à Gué-Sombre", "aux Écorces", "à l'Auberge du Bac", "au Bois de Vieille-Coupe"]);
  });
  it("modèles", () => {
    const X = { ...pnj("Odile Varenne"), id: "o" } as never;
    expect(remplir("récupérer ce que {X} lui doit", "f", { X })).toBe("récupérer ce qu'[[o|Odile Varenne]] lui doit");
    expect(remplir("{Il|Elle} est venu{|e} près {de X}", "f", { X }, false)).toBe("Elle est venue près d'Odile Varenne");
    expect(() => remplir("près {de X}", "m")).toThrow(/incomplet/);
  });
});
