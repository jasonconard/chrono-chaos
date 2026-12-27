import { describe, expect, it } from "vitest";
import type { Catalog, Channel, PartSheet } from "../render/look/catalog";
import { FEATURES, SLOTS, isOptional, type Look, readLook } from "../sim/look";
import {
  channelsOf,
  defaultVoice,
  fitLook,
  isUsable,
  paint,
  cheer,
  trot,
  figure,
  gauge,
  sameDraft,
  strike,
  typedName,
  wear,
} from "./look-draft";

const CANALS: readonly Channel[] = ["tissu1", "tissu2", "fixe"];
const sheet = (
  famille: PartSheet["famille"],
  nom: string,
  canaux = CANALS,
): PartSheet => ({
  ...{ famille, nom, canaux, de: "ada", triangles: 1, octets: 1 },
  tissus: ["#111111", "#222222"],
});
const catalog = (pieces: Record<string, PartSheet>) =>
  ({ texture: [1536, 1024], tuiles: {}, pieces }) as unknown as Catalog;

const FACE: readonly Channel[] = [
  ...(["peau", "cheveux", "iris", "levres", "paupieres", "fixe"] as const),
];
const femme = catalog({
  "visage-a": sheet("visage", "Ovale", FACE),
  "coiffure-a": sheet("coiffure", "Carré", ["cheveux", "fixe"]),
  "chapeau-a": sheet("chapeau", "Béret"),
  "haut-a": sheet("haut", "Veste", ["peau", "tissu1", "fixe"]),
  "haut-b": sheet("haut", "Chemise"),
  "bas-a": sheet("bas", "Jupe"),
  "chaussures-a": sheet("chaussures", "Baskets"),
});
const homme = catalog({
  "visage-x": sheet("visage", "Carré", ["peau", "iris", "fixe"]),
  "coiffure-a": sheet("coiffure", "Court", ["cheveux"]),
  "chapeau-x": sheet("chapeau", "Casquette"),
  "haut-x": sheet("haut", "Tee-shirt"),
  "haut-b": sheet("haut", "Chemise"),
  "bas-x": sheet("bas", "Pantalon"),
  "chaussures-x": sheet("chaussures", "Bottes"),
  "chaussures-y": sheet("chaussures", "Baskets"),
});
const look: Look = {
  body: "femme",
  pieces: {
    ...{ visage: "visage-a", coiffure: "coiffure-a", chapeau: "chapeau-a" },
    ...{ haut: "haut-b", bas: "bas-a", chaussures: "chaussures-a" },
  },
  colors: {
    ...{ peau: "#f6d6c2", cheveux: "#8a3a1c", iris: "#4f9a5a" },
    ...{ levres: "#b8443f", paupieres: "#8a6a9a" },
  },
  fabrics: { haut: ["#c4262e", "#17181d"] },
};

describe("changer de corps", () => {
  it("suit le nom d'une pièce plutôt que son numéro, s'il désigne autre chose", () => {
    const here = catalog({
      ...femme.pieces,
      "coiffure-a": sheet("coiffure", "En bataille"),
    });
    const there = catalog({
      ...homme.pieces,
      "coiffure-a": sheet("coiffure", "Raie"),
      "coiffure-b": sheet("coiffure", "En bataille"),
    });
    const next = fitLook(look, "homme", there, here);
    expect(next.pieces.coiffure).toBe("coiffure-b");
  });

  const changed = fitLook(look, "homme", homme, femme);

  it("garde les couleurs et les tissus", () => {
    expect(changed.body).toBe("homme");
    expect(changed.colors).toEqual(look.colors);
    expect(changed.fabrics).toEqual(look.fabrics);
  });

  it("prend la même pièce, ou celle du même nom, sinon la première", () => {
    expect(changed.pieces).toEqual({
      ...{ visage: "visage-x", coiffure: "coiffure-a", chapeau: "chapeau-x" },
      ...{ haut: "haut-b", bas: "bas-x", chaussures: "chaussures-y" },
    });
  });

  it("n'ajoute pas de chapeau à qui n'en porte pas", () => {
    const bare = wear(look, "chapeau", null);
    expect("chapeau" in fitLook(bare, "homme", homme).pieces).toBe(false);
  });

  it("sur le même corps, remplace une pièce disparue ; un chapeau, par rien", () => {
    const old = wear(wear(look, "haut", "haut-vieux"), "chapeau", "chapeau-v");
    const { pieces } = fitLook(old, "femme", femme);
    expect(pieces.haut).toBe("haut-a");
    expect("chapeau" in pieces).toBe(false);
  });
});

describe("un corps", () => {
  it("se choisit s'il a de quoi s'habiller, chapeau, barbe et traits à part", () => {
    expect(isUsable(femme)).toBe(true);
    for (const slot of SLOTS) {
      const rest = Object.entries(femme.pieces).filter(
        ([, { famille }]) => famille !== slot,
      );
      expect(isUsable(catalog(Object.fromEntries(rest)))).toBe(
        isOptional(slot) ||
          slot === "jambes" ||
          FEATURES.some((one) => one === slot),
      );
    }
  });
});

describe("les traits et la barbe", () => {
  const all: readonly Channel[] = FACE;
  const traits = (from: string) => ({
    [`yeux-${from}`]: sheet("yeux", "Yeux", all),
    [`sourcils-${from}`]: sheet("sourcils", "Sourcils", all),
    [`nez-${from}`]: sheet("nez", "Nez", ["peau"]),
    [`bouche-${from}`]: sheet("bouche", "Bouche", all),
  });
  const her = catalog({ ...femme.pieces, ...traits("a") });
  const him = catalog({
    ...{ ...homme.pieces, ...traits("x") },
    "barbe-x": sheet("barbe", "Bouc", ["cheveux", "peau", "fixe"]),
  });
  const man = wear(fitLook(look, "homme", him, her), "barbe", "barbe-x");

  it("portent chacun leurs couleurs", () => {
    expect(channelsOf(man, "visage", him)).toEqual(["peau"]);
    expect(channelsOf(man, "yeux", him)).toEqual(["iris", "paupieres"]);
    expect(channelsOf(man, "sourcils", him)).toEqual(["cheveux"]);
    expect(channelsOf(man, "nez", him)).toEqual([]);
    expect(channelsOf(man, "bouche", him)).toEqual(["levres"]);
    expect(channelsOf(man, "barbe", him)).toEqual(["cheveux"]);
  });

  it("suivent d'un corps à l'autre, sauf la barbe", () => {
    expect(man.pieces.yeux).toBe("yeux-x");
    const back = fitLook(man, "femme", her, him);
    expect(back.pieces.nez).toBe("nez-a");
    expect("barbe" in back.pieces).toBe(false);
    expect("barbe" in fitLook(look, "homme", him, her).pieces).toBe(false);
  });

  it("d'un personnage enregistré se gardent, même si leur famille manque", () => {
    const old = wear(wear(look, "yeux", "yeux-z"), "nez", "nez-z");
    const { pieces } = fitLook(old, "femme", femme);
    expect(pieces).toMatchObject({ yeux: "yeux-z", nez: "nez-z" });
    const bearded = { ...man, body: "homme" as const };
    expect(fitLook(bearded, "homme", homme).pieces.barbe).toBe("barbe-x");
  });
});

describe("les couleurs d'une famille", () => {
  it("sont toutes au visage tant qu'il est d'un seul bloc, sauf les cheveux", () => {
    const list = ["peau", "iris", "levres", "paupieres"];
    expect(channelsOf(look, "visage", femme)).toEqual(list);
  });

  it("sont seulement celles que la pièce contient", () => {
    const man = fitLook(look, "homme", homme);
    expect(channelsOf(man, "visage", homme)).toEqual(["peau", "iris"]);
    const vest = wear(look, "haut", "haut-a");
    expect(channelsOf(vest, "haut", femme)).toEqual(["tissu1"]);
    expect(channelsOf(look, "coiffure", femme)).toEqual(["cheveux"]);
  });

  it("n'existent pas sans chapeau", () => {
    const bare = wear(look, "chapeau", null);
    expect(channelsOf(bare, "chapeau", femme)).toEqual([]);
  });
});

describe("peindre", () => {
  it("change une couleur du corps", () => {
    const { colors } = paint(look, "visage", "peau", "#4a2a1a", femme);
    expect(colors).toEqual({ ...look.colors, peau: "#4a2a1a" });
  });

  it("change un tissu et garde l'autre, même celui de la fiche", () => {
    const top = paint(look, "haut", "tissu2", "#ffffff", femme);
    expect(top.fabrics.haut).toEqual(["#c4262e", "#ffffff"]);
    const skirt = paint(look, "bas", "tissu1", "#ffffff", femme);
    expect(skirt.fabrics.bas).toEqual(["#ffffff", "#222222"]);
    expect(skirt.fabrics.haut).toEqual(look.fabrics.haut);
  });
});

describe("le brouillon", () => {
  const draft = { name: "Zoé", voice: "ada", look } as const;

  it("reste lisible une fois enregistré", () => {
    expect(readLook(JSON.parse(JSON.stringify(look)))).toMatchObject(look);
  });

  it("n'a pas changé si on défait ce qu'on a fait, dans n'importe quel ordre", () => {
    const { chapeau } = look.pieces;
    const again = wear(wear(look, "chapeau", null), "chapeau", chapeau!);
    expect(sameDraft(draft, { ...draft, look: again })).toBe(true);
  });

  it("voit chaque changement", () => {
    const others = [
      ...[{ name: "Léa" }, { voice: "roxy" as const }],
      { look: wear(look, "chapeau", null) },
      { look: wear(look, "haut", "haut-a") },
      { look: paint(look, "visage", "iris", "#000000", femme) },
      { look: paint(look, "bas", "tissu1", "#000000", femme) },
      { look: { ...look, body: "homme" as const } },
      { look: { ...look, pose: "fiere" as const } },
      { look: { ...look, mood: "joie" as const } },
      { look: trot(look, "marin") },
      { look: gauge(look, "bras", 1) },
    ];
    for (const change of others) {
      expect(sameDraft(draft, { ...draft, ...change })).toBe(false);
    }
  });
});

describe("la pose et l'humeur", () => {
  it("ne s'enregistrent que si elles changent de l'ordinaire", () => {
    const proud = strike(cheer(look, "joie"), "fiere");
    expect(proud).toEqual({ ...look, pose: "fiere", mood: "joie" });
    const calm = strike(cheer(proud, "neutre"), "detendue");
    expect(calm).toEqual(look);
    expect(Object.keys(calm)).not.toContain("pose");
    expect(trot(trot(look, "marin"), null)).toEqual(look);
  });
});

describe("la silhouette", () => {
  it("ne retient que les jauges qui changent quelque chose", () => {
    const strong = gauge(gauge(look, "bras", 4), "ventre", -2);
    expect(strong.shape).toEqual({ bras: 4, ventre: -2 });
    const plain = gauge(gauge(strong, "bras", 0), "ventre", 0);
    expect(plain).toEqual(look);
    expect(Object.keys(plain)).not.toContain("shape");
    expect(figure(strong, { taille: 3 }).shape).toEqual({ taille: 3 });
    expect(figure(strong, {})).toEqual(look);
  });
});

describe("une tenue complète", () => {
  const dressed = wear(look, "tenue", "tenue-a");

  it("s'enlève dès qu'on choisit un haut ou un bas", () => {
    expect(dressed.pieces).toMatchObject({ tenue: "tenue-a", haut: "haut-b" });
    expect("tenue" in wear(dressed, "haut", "haut-a").pieces).toBe(false);
    expect("tenue" in wear(dressed, "bas", "bas-a").pieces).toBe(false);
    expect(wear(dressed, "chapeau", null).pieces.tenue).toBe("tenue-a");
  });

  it("suit d'un corps à l'autre", () => {
    const [here, there] = [femme, homme].map(({ pieces }) =>
      catalog({ ...pieces, "tenue-a": sheet("tenue", "Armure") }),
    );
    const { pieces } = fitLook(dressed, "homme", there!, here);
    expect(pieces).toMatchObject({ tenue: "tenue-a", bas: "bas-x" });
  });
});

describe("la voix", () => {
  it("suit le corps tant qu'on ne l'a pas choisie", () => {
    expect(defaultVoice("victoria", "femme", "homme")).toBe("bruno");
    expect(defaultVoice("ada", "femme", "homme")).toBe("ada");
  });
});

describe("le nom", () => {
  it("perd les signes interdits et s'arrête à 14 lettres", () => {
    expect(typedName("<b>Zoé!</b>")).toBe("bZoéb");
    expect(typedName("Anne-Marie d'Arc-en-Ciel")).toBe("Anne-Marie d'A");
  });

  it("laisse taper une espace avant la suite", () => {
    expect(typedName("Miss ")).toBe("Miss ");
    expect(typedName("  Miss")).toBe("Miss");
  });

  it("accepte un accent tapé à part", () => {
    expect(typedName("Zoe\u0301")).toBe("Zoé");
  });
});
