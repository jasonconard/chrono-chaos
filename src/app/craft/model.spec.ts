import { type Blueprint, type Hall, type Mound, STOREY } from "./blueprint";
import { countOf, isCar } from "./cars";
import { readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { weightOf } from "./extras";
import { fixturesOf } from "./fixtures";
import { Lattice } from "./lattice";
import { DROP, GONE } from "./caps";
import { landOf } from "./cliffs";
import { modelOf, seenOf } from "./model";
import type { Placed } from "./place-pieces";
import { placePieces } from "./place-pieces";
import { RESSORTS } from "./sample-works";
import { SAMPLES } from "./samples";
import { SIZES } from "./sizes";
import { type Zone, weld } from "./weld";

const kit = readKit(kitOnDisk());
const plan = (halls: Hall[], more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Essai", halls, spawns: [], arms: [] },
  ...more,
});
const ground = { x: -2, z: -2, w: 14, d: 12 };
const room: Hall = { x: 0, z: 0, w: 4, d: 4, dress: "saloon" };
const cut = (plan: Blueprint, level = 0): Placed[] =>
  seenOf(new Lattice(plan), kit, { level, roofs: false });
const top = (zones: readonly Zone[]) =>
  Math.max(...zones.map(({ places }) => highest(places)));
const highest = (places: Float32Array) =>
  places.reduce((max, v, i) => (i % 3 === 1 ? Math.max(max, v) : max), -99);
/** Les côtés que portent les murs dressés sur cette ligne */
const sidesAt = (pieces: Placed[], axis: "x" | "z", at: number) =>
  new Set(
    pieces
      .filter(({ piece }) => /^(mur|facade)/.test(piece))
      .filter((one) => (one.turn % 180 === 0) === (axis === "x"))
      .filter((one) => Math.abs((axis === "x" ? one.z : one.x) - at) < 0.01)
      .map(({ sides }) => sides),
  );

describe("la maquette", () => {
  it("s'arrête à l'étage regardé, sans plafond ni toit", () => {
    const model = modelOf(SAMPLES.moyenne, kit, { level: 0, roofs: false });
    expect(top(model.zones)).toBeLessThanOrEqual(STOREY + 1e-3);
    const names = cut(SAMPLES.moyenne).map(({ piece }) => piece);
    expect(names).not.toContain("plafond");
    expect(
      names.filter((name) => /^(toit|faitage|fronton)/.test(name)),
    ).toEqual([]);
    // (au premier, on garde les murs du rez-de-chaussée, et les siens en plus)
    const above = modelOf(SAMPLES.moyenne, kit, { level: 1, roofs: false });
    expect(top(above.zones)).toBeGreaterThan(STOREY + 2);
    expect(top(above.zones)).toBeLessThanOrEqual(2 * STOREY + 1e-3);
  });

  it("montre tout, toits compris, et ne coupe rien", () => {
    const { zones } = modelOf(SAMPLES.petite, kit, { level: 0, roofs: true });
    expect(top(zones)).toBeGreaterThan(STOREY + 1);
    const cuts = zones.flatMap(({ normals }) =>
      normals.filter((v, i) => i % 4 === 3 && v !== 0),
    );
    expect(cuts.every((some) => some.length === 0)).toBe(true);
  });

  it("montre la cave sans le terrain", () => {
    const cellar = { ...room, level: -1 };
    const deep = plan([room, cellar], { ground });
    const model = modelOf(deep, kit, { level: -1, roofs: false });
    expect(model.ground).toBeNull();
    expect(top(model.zones)).toBeLessThanOrEqual(0);
    expect(cut(deep, -1).some(({ piece }) => piece === "cloture")).toBe(false);
    // (vue de l'extérieur, une cave a des murs pleins)
    expect(sidesAt(cut(deep, -1), "x", 0)).toEqual(new Set([1]));
    const faces = cut(deep, -1).filter(({ piece }) => piece === "mur");
    expect(faces).toHaveLength(32);
    expect(
      modelOf(deep, kit, { level: 0, roofs: false }).ground,
    ).not.toBeNull();
  });

  it("ne laisse pas flotter l'enseigne d'une façade enlevée", () => {
    const sign = { image: "menu", x: 2, z: 4.3, to: "s", wide: 2 } as const;
    const hung = (y: number, level: number, halls = [room]) =>
      cut(plan(halls, { signs: [{ ...sign, y, high: 0.6 }] }), level).filter(
        ({ piece }) => piece === "panneau",
      ).length;
    // Au-dessus du mur, sur la fausse façade
    expect([hung(3.4, 0), hung(5, 1)]).toEqual([0, 0]);
    expect(hung(1.8, 0)).toBe(1);
    // Un étage au-dessus la porte encore
    const both = [room, { ...room, level: 1 }];
    expect([hung(3.4, 1, both), hung(5, 1, both)]).toEqual([1, 1]);
  });

  it("dit de quels côtés d'un mur il y a une salle", () => {
    const alone = cut(plan([room], { ground }));
    // (le milieu de la carte est à l'origine : le terrain va de -7 à 7, de -6 à 6)
    expect(sidesAt(alone, "x", 0)).toEqual(new Set([1]));
    expect(sidesAt(alone, "x", -4)).toEqual(new Set([2]));
    expect(sidesAt(alone, "z", -5)).toEqual(new Set([8]));
    expect(sidesAt(alone, "z", -1)).toEqual(new Set([4]));
    const pair = cut(plan([room, { ...room, x: 4 }], { ground }));
    expect(sidesAt(pair, "z", -1)).toEqual(new Set([12]));
  });

  it("range ces côtés dans le quatrième octet de la normale", () => {
    const { zones } = modelOf(plan([room], { ground }), kit, {
      ...{ level: 0, roofs: false },
    });
    const found = new Set<number>();
    for (const { places, normals, count } of zones) {
      for (let i = 0; i < count; i++) {
        // (la face sud du mur sud, à hauteur d'homme)
        const [x, y, z] = places.subarray(3 * i, 3 * i + 3);
        const middle = x! > -4.5 && x! < -1.5 && y! > 0.5 && y! < 2.9;
        if (middle && Math.abs(z! - 0.2) < 0.05) {
          found.add(normals[4 * i + 3]!);
        }
      }
    }
    expect(found).toEqual(new Set([1]));
  });

  it("ferme le haut des murs, plus bas quand on les coupe", () => {
    const pieces = cut(
      plan([{ ...room, walls: { s: "door" } }], { ground }),
    ).filter(({ piece }) => piece.startsWith("coupe"));
    const lids = pieces.filter(({ piece }) => piece === "coupe");
    expect(lids.filter(({ sides }) => sides! & DROP)).toHaveLength(14);
    // (au-dessus de la porte, il ne reste rien du mur coupé)
    expect(lids.filter(({ sides }) => sides! & GONE)).toHaveLength(2);
    // (un coin tient tant que l'un de ses deux murs tient)
    const corner = pieces.filter(({ x, z }) => x === -1 && z === 0);
    const kinds = corner.map(({ piece, sides }) => [piece, sides! & 15]);
    expect(kinds).toEqual(
      expect.arrayContaining([
        ...[["coupe-coin", 1] as const, ["coupe-coin", 4] as const],
        ...[["coupe-bout", 1] as const, ["coupe-bout", 4] as const],
      ]),
    );
  });

  it("coupe avec le mur ce qui y est accroché", () => {
    const things = [
      { piece: "crane-boeuf", x: 2, z: 3.7, y: 2 },
      { piece: "tonneau", x: 1, z: 3.4 },
    ];
    const hung = cut(plan([room], { ground, things }));
    const sides = (name: string) =>
      hung.find(({ piece }) => piece === name)?.sides ?? 0;
    expect(sides("crane-boeuf")).toBe(1);
    expect(sides("tonneau")).toBe(0);
  });

  it("assombrit le pied des murs, dedans comme dehors", () => {
    const large = { ...room, w: 6, d: 6 };
    const { zones, ground: earth } = modelOf(plan([large], { ground }), kit, {
      ...{ level: 0, roofs: false },
    });
    /** La plus sombre des teintes, autour de ce point du sol */
    const shade = (zones: readonly Zone[], at: readonly number[]) => {
      let dark = 255;
      for (const { places, normals, colors, count } of zones) {
        for (let i = 0; i < count; i++) {
          const [x, y, z] = places.subarray(3 * i, 3 * i + 3);
          const flat = normals[4 * i + 1]! > 120 && Math.abs(y!) < 0.01;
          if (flat && Math.hypot(x! - at[0]!, z! - at[1]!) < 0.2) {
            dark = Math.min(dark, colors[4 * i + 3]!);
          }
        }
      }
      return dark;
    };
    // (la salle va de -5 à 1 et de -4 à 2 ; son milieu est en -2, -1)
    expect(shade(zones, [-2, -1])).toBe(255);
    expect(shade(zones, [-4.82, -1])).toBeLessThan(190);
    expect(shade([earth!], [1, 0])).toBeLessThan(190);
    expect(shade([earth!], [5, 0])).toBe(255);
  });

  describe("sur un terrain sculpté", () => {
    const high: Mound = { x: 0, z: 0, w: 10, d: 8, high: STOREY };
    const crate = { piece: "tonneau", x: 8, z: 6, level: 1 };
    const saloon: Hall = { ...room, x: 1, z: 1, level: 1 };
    const mesa = plan([saloon], {
      ...{ ground: { x: -2, z: -2, w: 24, d: 16 }, things: [crate] },
      mounds: [high, { x: 14, z: 2, w: 5, d: 5, high: -3 }],
    });
    /** Combien de cases du terrain sont dessinées à cette hauteur */
    const tops = (model: ReturnType<typeof modelOf>, y: number) => {
      const { places, index } = model.ground!;
      const at = Array.from(index, (c) => places[3 * c + 1]!);
      return at.filter((one) => Math.abs(one - y) < 1e-3).length / 6;
    };

    it("montre le dessus d'un plateau et ce qui est posé dessus, dès le rez-de-chaussée", () => {
      const model = modelOf(mesa, kit, { level: 0, roofs: false });
      // (la salle cachée laisse voir la terre sous elle)
      expect(tops(model, STOREY)).toBe(80);
      // (ni l'ombre de ses murs : elle ne commence qu'au bord de la falaise)
      const { places, colors, count } = model.ground!;
      const [dx, dz] = model.shift;
      const inside = Array.from({ length: count }, (_, i) => i).filter(
        (i) =>
          Math.abs(places[3 * i]! - dx - 3) < 1.1 &&
          Math.abs(places[3 * i + 2]! - dz - 3) < 1.1,
      );
      expect(inside.length).toBeGreaterThan(8);
      expect(inside.every((i) => colors[4 * i + 3] === 255)).toBe(true);
      expect(tops(model, -3)).toBe(25);
      expect(model.rock!.index.length).toBeGreaterThan(0);
      expect(model.low).toBeLessThan(-2.9);
      const names = cut(mesa).map(({ piece }) => piece);
      expect(names).toContain("tonneau");
      expect(names.some((name) => /^(mur|facade|sol|toit)/.test(name))).toBe(
        false,
      );
      // Son bouchon n'est pas coupé à hauteur de l'étage
      const barrel = top(model.zones);
      expect(barrel).toBeGreaterThan(STOREY + 0.5);
    });

    it("coupe une salle du plateau comme les autres", () => {
      const model = modelOf(mesa, kit, { level: 1, roofs: false });
      expect(tops(model, STOREY)).toBe(80 - 16);
      expect(cut(mesa, 1).some(({ piece }) => /^mur/.test(piece))).toBe(true);
    });

    it("ne montre rien du terrain sous la terre", () => {
      const cellar = { ...room, x: 1, z: 1, level: -1 };
      const deep = { ...mesa, halls: [saloon, cellar] };
      const model = modelOf(deep, kit, { level: -1, roofs: false });
      expect([model.ground, model.rock]).toEqual([null, null]);
      const names = cut(deep, -1).map(({ piece }) => piece);
      expect(names).not.toContain("tonneau");
    });

    it("n'assombrit pas une butte ni une fosse comme un étage", () => {
      const { ground, rock } = modelOf(mesa, kit, { level: 0, roofs: false });
      const lightAt = (y: number) => {
        const { places, colors, count } = ground!;
        const all = Array.from({ length: count }, (_, i) => i)
          .filter((i) => Math.abs(places[3 * i + 1]! - y) < 1e-3)
          .map((i) => colors[4 * i + 3]!);
        return [Math.min(...all), Math.max(...all)];
      };
      // Au fond de la fosse, plus sombre contre les bords qu'au milieu
      const [edge, middle] = lightAt(-3);
      expect(edge).toBeLessThan(middle! - 20);
      expect(lightAt(STOREY)[1]).toBe(255);
      const cliffs = rock!.colors.filter((_, k) => k % 4 === 3);
      expect(Math.min(...cliffs)).toBeGreaterThan(90);
    });
  });

  it("pèse toute la carte, étages cachés compris", () => {
    for (const sample of Object.values(SAMPLES)) {
      const lattice = new Lattice(sample);
      const all = weld(placePieces(lattice, true), kit);
      const { ground, rock } = landOf(lattice);
      const zones = [...all, ground, ...(rock ? [rock] : [])];
      const welded = zones.reduce(
        (sum, { index }) => sum + index.length / 3,
        0,
      );
      // (les figurants ne sont pas soudés, mais ils pèsent)
      // (une voiture ne compte que pour une part de son poids)
      const spared = (sample.things ?? [])
        .filter(isCar)
        .map(({ piece }) => [piece, SIZES[piece]![1]] as const)
        .reduce((sum, [id, whole]) => sum + whole - countOf(id, whole), 0);
      const real = welded + weightOf(sample) - spared;
      const { triangles } = modelOf(sample, kit, { level: 0, roofs: false });
      expect(Math.abs(triangles / real - 1)).toBeLessThan(0.05);
    }
  });

  it("tient debout sans rien, ou sans terrain", () => {
    const bare = modelOf(plan([], { ground }), kit, { level: 0, roofs: false });
    expect(bare.ground!.index.length / 6).toBe(14 * 12);
    const floating = modelOf(plan([room]), kit, { level: 0, roofs: false });
    expect(floating.ground).toBeNull();
    // (sans terrain non plus, on ne voit pas à travers les murs)
    const names = cut(plan([room])).map(({ piece }) => piece);
    expect(names.filter((name) => name === "facade")).toHaveLength(16);
  });

  it("donne ses mécanismes, là où ils sont dans une partie", () => {
    const model = modelOf(RESSORTS, kit, { level: 0, roofs: false });
    expect(model.fixtures).toEqual(fixturesOf(RESSORTS, new Lattice(RESSORTS)));
    expect(model.fixtures!.works.movers.length).toBeGreaterThan(0);
    const plain = modelOf(SAMPLES.petite, kit, { level: 0, roofs: false });
    expect(plain.fixtures).toBeUndefined();
  });

  it("dit quel horizon entoure la carte, qui change la matière du terrain", () => {
    const whole = { level: 0, roofs: true };
    expect(modelOf(SAMPLES.petite, kit, whole).horizon).toBe("town");
    const snowy = { ...SAMPLES.petite, mood: { horizon: "castle" as const } };
    expect(modelOf(snowy, kit, whole).horizon).toBe("castle");
  });
});
