import { type Blueprint, HALF, type Hall, STOREY } from "./blueprint";
import { DRESSES } from "./dresses";
import { Lattice } from "./lattice";
import { placePieces } from "./place-pieces";
import { spin } from "./thing-box";

const plan = (halls: Hall[], more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "Essai", halls, spawns: [], arms: [] },
  ...more,
});
const ground = { x: -2, z: -2, w: 14, d: 12 };
/** Combien de pièces de chaque sorte, au rez-de-chaussée ou jusqu'à `top` (m) */
function count(plan: Blueprint, top = STOREY): Record<string, number> {
  const sum: Record<string, number> = {};
  for (const { piece, y } of placePieces(new Lattice(plan))) {
    if (y < top) {
      sum[piece] = (sum[piece] ?? 0) + 1;
    }
  }
  return sum;
}
const room = { x: 0, z: 0, w: 4, d: 4, dress: "saloon" };

describe("les pièces à poser", () => {
  it("habille chaque mètre d'une salle, dedans et dehors", () => {
    const made = count(plan([{ ...room, walls: { s: "door" } }], { ground }));
    expect(made).toMatchObject({
      ...{ sol: 16, plafond: 16, mur: 14, facade: 14 },
      ...{ "mur-porte": 1, "facade-porte": 1, "angle-facade": 4 },
    });
  });

  it("mure la porte qui ne donne sur rien", () => {
    const made = count(plan([{ ...room, walls: { s: "door" } }]));
    expect(made["mur"]).toBe(16);
    // (sans terrain, personne ne verra la façade)
    expect(made["facade"]).toBeUndefined();
  });

  it("ne met pas de façade entre deux salles", () => {
    const made = count(plan([room, { ...room, x: 4 }], { ground }));
    // (une arche s'ouvre au milieu du côté commun, vue des deux salles)
    expect(made["mur-arche"]).toBe(2);
    expect(made["facade-arche"]).toBeUndefined();
    expect(made["facade"]).toBe(24);
  });

  it("monte le mur jusqu'à ce qui borde le toit, même le long d'un escalier", () => {
    const tower = { ...room, w: 6, d: 8, top: "terrace" } as const;
    const flights = [{ x: 0, z: 1, to: "s" }] as const;
    for (const rim of ["parapet", "rail", "battlement"] as const) {
      const made = placePieces(
        new Lattice(plan([{ ...tower, rim }], { ground, flights })),
      ).filter(({ y }) => y < STOREY);
      // (sur deux côtés de la trémie, l'épaisseur du plancher se voit du dedans)
      const seen = made.filter(({ piece }) => piece === "bande");
      expect(seen.length, rim).toBeGreaterThanOrEqual(6);
      const caps = made.filter(({ piece }) => piece.startsWith("chaperon"));
      expect(caps, rim).toEqual([]);
    }
  });

  it("habille un escalier comme sa salle ; en plein terrain, comme son palier", () => {
    const landing = { x: 8, z: 2, w: 2, d: 2, level: 1, dress: "alley/roof" };
    const dressed = (...halls: Hall[]) => {
      // (du nord et de l'ouest vers le palier, et un dernier qui ne mène nulle part)
      const flights = [
        { x: 8, z: 4, to: "n" },
        { x: 2, z: 2, to: "e" },
        { x: 0, z: 4, to: "s" },
      ] as const;
      const made = placePieces(new Lattice(plan(halls, { ground, flights })));
      return made
        .filter(({ piece }) => piece === "escalier")
        .map(({ dress }) => dress);
    };
    const [saloon, iron, bank] = [
      ...[DRESSES["saloon"], DRESSES["alley/roof"], DRESSES["alley/bank"]],
    ];
    expect(dressed(landing)).toEqual([iron, iron, saloon]);
    const house = { ...room, w: 6, d: 8, dress: "alley/bank" };
    expect(dressed(house, landing)).toEqual([iron, bank, bank]);
  });

  it("habille un poteau comme la salle qu'il porte", () => {
    const deck = { ...room, level: 1, dress: "alley/roof" };
    const posts = placePieces(new Lattice(plan([deck], { ground }))).filter(
      ({ piece, y }) => piece === "poteau" && y === 0,
    );
    expect(posts.length).toBeGreaterThan(0);
    expect(new Set(posts.map(({ dress }) => dress))).toEqual(
      new Set([DRESSES["alley/roof"]]),
    );
  });

  it("entoure une descente de cave comme la cave, en plein terrain", () => {
    const cave = { ...room, w: 6, d: 9, level: -1, dress: "planet/cave" };
    const flights = [{ x: 2, z: 1, to: "s", level: -1 }] as const;
    const made = placePieces(new Lattice(plan([cave], { ground, flights })));
    const rail = made.filter(
      ({ piece, y }) => y === 0 && /^(balustrade|potelet)/.test(piece),
    );
    expect(new Set(rail.map(({ piece }) => piece)).size).toBe(2);
    expect(new Set(rail.map(({ dress }) => dress))).toEqual(
      new Set([DRESSES["planet/cave"]]),
    );
  });

  it("ferme une maison au-dessus d'un mur sans toit, qui s'arrête plus bas qu'elle", () => {
    /** Ses coins, et ce qui ne commence qu'au-dessus de ce mur */
    const seen = (...halls: Hall[]) => {
      const made = placePieces(new Lattice(plan(halls, { ground })));
      const above = made.filter(({ clip = [] }) => clip.some(([, y]) => y < 0));
      return [
        made.filter(({ piece, y }) => piece === "angle-facade" && y === 0)
          .length,
        ...above.map(({ piece }) => piece).sort(),
      ];
    };
    const house = { ...room, top: "terrace" } as const;
    const lane = { ...room, x: 4, dress: "alley/lane" };
    // Dans le prolongement de deux façades : les coins de la maison, et le bout de la troisième
    expect(seen(house, lane)).toEqual([4 + 2, "facade", "facade"]);
    // Au milieu d'une façade : ce que ses deux murs en cachaient, de part et d'autre (et entre eux, la porte)
    expect(seen(house, { ...lane, z: 1, d: 2 })).toEqual([
      ...[4 + 2, "facade", "facade", "facade-porte", "facade-porte"],
    ]);
    // (entre deux cours, rien ne dépasse ; entre deux maisons non plus)
    expect(seen({ ...lane, x: 0 }, lane)).toEqual([4]);
    expect(seen(house, { ...house, x: 4 })).toEqual([4]);
  });

  it("arrête le faîtage d'un toit au mur d'une salle plus haute, sans y entrer", () => {
    const wide = { ...ground, x: -6, w: 20 };
    const ridge = (...halls: Hall[]) =>
      placePieces(new Lattice(plan(halls, { ground: wide })))
        .filter(({ piece }) => piece === "faitage")
        // (du repère de l'arène à celui de la grille)
        .map(({ x }) => x + wide.x + wide.w / 2)
        .sort((a, b) => a - b);
    const low = { ...room, w: 6, top: "gable" } as const;
    // (seul, il déborde des deux bouts)
    expect(ridge(low)).toEqual([-1, 0, 1, 2, 3, 4, 5, 6]);
    const tower = { ...room, x: 6, tall: 2, top: "terrace" } as const;
    expect(ridge(low, tower)).toEqual([-1, 0, 1, 2, 3, 4, 5]);
    const west = { ...tower, x: -4 };
    expect(ridge(low, west)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("fait déborder le faîtage d'autant aux deux bouts, dans les deux sens", () => {
    /** D'où à où va le faîtage, coupes comprises (de la grille) */
    const reach = (hall: Hall) => {
      const wide = { ...ground, x: -2, z: -2, w: 14, d: 14 };
      const along = hall.w >= hall.d ? 0 : 1;
      const ends = placePieces(new Lattice(plan([hall], { ground: wide })))
        .filter(({ piece }) => piece === "faitage")
        .flatMap(({ x, z, turn, clip = [] }) => {
          // (une pièce va de 0 à 1 ; ses coupes sont dans son repère)
          const from = Math.max(
            ...[0, ...clip.filter(([a]) => a < 0).map(([, , , b]) => -b)],
          );
          const to = Math.min(
            ...[1, ...clip.filter(([a]) => a > 0).map(([, , , b]) => b)],
          );
          return [from, to].map(
            (at) => [x, z][along]! + 5 + spin(at, 0, turn)[along],
          );
        });
      return [Math.min(...ends), Math.max(...ends)];
    };
    const [west, east] = reach({ ...room, w: 6, top: "gable" });
    expect(west).toBeCloseTo(-0.42);
    expect(east).toBeCloseTo(6.42);
    const [north, south] = reach({ ...room, d: 6, top: "gable" });
    expect(north).toBeCloseTo(-0.42);
    expect(south).toBeCloseTo(6.42);
  });

  describe("deux toits bout à bout", () => {
    const low = { ...room, w: 6, top: "gable" } as const;
    /** Ce qui déborde ou se dresse au bout d'un toit : son habillage, sa pièce, sa place le long du faîte */
    const ends = (...halls: Hall[]) => {
      const wide = { ...ground, x: -6, w: 26 };
      return placePieces(new Lattice(plan(halls, { ground: wide })))
        .filter(
          ({ piece, y }) =>
            y >= STOREY &&
            /^(toit-c|faitage|facade$)/.test(piece) &&
            piece !== "toit",
        )
        .map(({ piece, x, dress }) => ({
          ...{ piece, dress: dress?.name, x: x + wide.x + wide.w / 2 },
        }));
    };
    const near = { ...low, x: 6, dress: "barn" } as const;

    it("ne se chevauchent pas quand ils sont de même hauteur", () => {
      const all = ends(low, near);
      // (rien au milieu : ni rive, ni coin, ni pignon ; le faîtage passe d'un toit à l'autre)
      const middle = all.filter(({ x }) => x > 4.5 && x < 7.5);
      expect(middle.filter(({ piece }) => piece !== "faitage")).toEqual([]);
      expect(middle.map(({ x }) => x).sort()).toEqual([5, 6, 7]);
      // (les deux autres bouts gardent tout)
      const alone = ends(low).filter(({ x }) => x < 1);
      expect(all.filter(({ x }) => x < 1)).toEqual(alone);
      expect(alone.some(({ piece }) => piece === "facade")).toBe(true);
    });

    it("laissent déborder le plus haut sur le plus bas", () => {
      const all = ends(low, { ...near, z: -2, d: 8, w: 8 });
      const middle = all.filter(({ x }) => x > 4.5 && x < 7.5);
      expect(new Set(middle.map(({ dress }) => dress))).toEqual(
        new Set(["Saloon", "Écurie"]),
      );
      const rims = middle.filter(({ piece }) => piece.startsWith("toit-c"));
      expect(rims.length).toBeGreaterThan(0);
      expect(rims.every(({ dress }) => dress === "Écurie")).toBe(true);
      // (le faîtage du plus bas s'arrête au pignon de l'autre)
      const ridge = middle.filter(({ piece }) => piece === "faitage");
      expect(
        ridge.filter(({ dress }) => dress === "Saloon").map(({ x }) => x),
      ).toEqual([5]);
    });

    it("gardent leurs bouts quand leurs faîtes se croisent", () => {
      const across = { ...near, w: 4, d: 6 } as const;
      const all = ends(low, across).filter(({ dress }) => dress === "Saloon");
      expect(all).toEqual(ends(low));
    });
  });

  it("met une balustrade au bord du vide, et une chaîne à un lustre", () => {
    const made = count(
      plan(
        [
          { ...room, d: 8, tall: 2 },
          { ...room, z: 8 },
          { ...room, z: 8, level: 1, walls: { n: "rail" } },
        ],
        { things: [{ piece: "lustre-roue", x: 2, z: 2, y: 4 }] },
      ),
      2 * STOREY,
    );
    expect(made["balustrade"]).toBe(4);
    expect(made).toMatchObject({ chaine: 1, "lustre-roue": 1 });
  });

  it("avance le bord d'un porche jusqu'au pied du mur posé dessus", () => {
    const porch = { ...room, dress: "porch", walls: { s: "none" } } as const;
    const out = (halls: Hall[]) => {
      const placed = placePieces(new Lattice(plan(halls, { ground })));
      const south = placed.filter(
        ({ piece, turn, y }) => piece === "rive" && turn === 0 && y === 0,
      );
      expect(south.length).toBe(4);
      return new Set(south.map(({ scale }) => scale?.[2] ?? 1));
    };
    expect(out([porch])).toEqual(new Set([1]));
    // (son soubassement sort de 21 cm : on verrait dedans par-dessous)
    const [reach] = out([porch, { ...room, level: 1 }]);
    expect(HALF * reach!).toBeCloseTo(0.21);
  });

  it("ne laisse pas de bout de plancher aux coins d'un terrain, au-dessus d'une cave", () => {
    const cellar = { x: -1, z: -1, w: 4, d: 4, level: -1, dress: "saloon" };
    const made = placePieces(new Lattice(plan([cellar], { ground })));
    expect(made.some(({ piece }) => piece === "sol")).toBe(true);
    expect(made.filter(({ piece }) => piece === "rive-angle")).toEqual([]);
  });

  it("ne monte pas de fausse façade devant un étage, ni devant une terrasse", () => {
    const shown = { ...room, front: "s" } as const;
    const fronts = (...halls: Hall[]) =>
      count(plan(halls, { ground }), 4 * STOREY)["fronton"] ?? 0;
    expect(fronts(shown)).toBeGreaterThan(0);
    expect(fronts(shown, { ...room, z: -4 })).toBe(fronts(shown));
    expect(fronts(shown, { ...room, x: 2, w: 2, level: 1 })).toBe(0);
    // (un balcon juste devant : on ne verrait que son dos)
    expect(fronts(shown, { ...room, z: 4, level: 1 })).toBe(0);
  });

  it("entoure le terrain d'une clôture", () => {
    expect(count(plan([], { ground }))["cloture"]).toBe(2 * (14 + 12));
  });
});
