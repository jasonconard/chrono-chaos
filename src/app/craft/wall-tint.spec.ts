import { Lattice } from "./lattice";
import { RESSORTS } from "./sample-works";
import { wallTint } from "./wall-tint";
import { worksOf } from "./works";

const lattice = new Lattice(RESSORTS);
const rgb = (hex: string) =>
  [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16)) as [
    ...[number, number, number],
  ];

describe("la teinte d'un mur, pour s'y cacher", () => {
  it("dehors, celle de la façade ; dedans, celle du mur", () => {
    // Le saloon : du bardage rouge dehors, un papier peint sombre dedans
    const place = { x: 3, z: 7 };
    const out = wallTint(lattice, place, "w")!;
    const [r, g, b] = rgb(out.tint);
    expect(out.laid).toBe("lying");
    expect(r).toBeGreaterThan(2 * g);
    expect(r).toBeGreaterThan(2 * b);
    const within = wallTint(lattice, place, "e")!;
    expect(within.laid).toBe("standing");
    expect(within.tint).not.toBe(out.tint);
  });

  it("donne au passage secret la teinte du mur qu'il regarde, et à lui seul", () => {
    const { movers } = worksOf(RESSORTS, lattice)!;
    const secret = movers.find(({ kind }) => kind === "secret")!;
    expect(secret.wall).toEqual(wallTint(lattice, { x: 3, z: 7 }, "w"));
    expect(secret.yaw).toBeCloseTo(Math.PI / 2);
    expect(movers.filter(({ wall }) => wall)).toHaveLength(1);
  });

  it("au château, des pierres ; dans un bureau, un mur lisse et clair", () => {
    const inside = (dress: string) =>
      wallTint(
        new Lattice({
          ...{ version: 1, name: "essai", spawns: [], arms: [] },
          ground: { x: 0, z: 0, w: 12, d: 12 },
          halls: [{ x: 4, z: 4, w: 4, d: 4, dress }],
        }),
        ...([{ x: 6, z: 8 }, "n"] as const),
      )!;
    const keep = inside("castle/keep");
    expect(keep.laid).toBe("blocks");
    // (la pierre de taille : grise, un peu bleue)
    const [r, , b] = rgb(keep.tint);
    expect([r < 0xa0, b > r]).toEqual([true, true]);
    const office = inside("tower/open");
    expect(office.laid).toBe("smooth");
    expect(Math.min(...rgb(office.tint))).toBeGreaterThan(0xb0);
    expect(inside("castle/hall").laid).toBe("smooth");
    // La villa : de la pierre de crypte, un papier peint rouge sombre
    expect(inside("manor/crypt").laid).toBe("blocks");
    const damask = inside("manor/hall");
    expect(damask.laid).toBe("smooth");
    const [red, green, blue] = rgb(damask.tint);
    expect(red).toBeGreaterThan(2 * Math.max(green, blue));
  });

  it("n'invente rien là où il n'y a pas de salle", () => {
    expect(wallTint(lattice, { x: 18, z: 15 }, "n")).toBeUndefined();
  });
});
