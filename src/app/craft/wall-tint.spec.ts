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
    expect(out.lying).toBe(true);
    expect(r).toBeGreaterThan(2 * g);
    expect(r).toBeGreaterThan(2 * b);
    const within = wallTint(lattice, place, "e")!;
    expect(within.lying).toBe(false);
    expect(within.tint).not.toBe(out.tint);
  });

  it("donne au passage secret la teinte du mur qu'il regarde, et à lui seul", () => {
    const { movers } = worksOf(RESSORTS, lattice)!;
    const secret = movers.find(({ kind }) => kind === "secret")!;
    expect(secret.wall).toEqual(wallTint(lattice, { x: 3, z: 7 }, "w"));
    expect(secret.yaw).toBeCloseTo(Math.PI / 2);
    expect(movers.filter(({ wall }) => wall)).toHaveLength(1);
  });

  it("n'invente rien là où il n'y a pas de salle", () => {
    expect(wallTint(lattice, { x: 18, z: 15 }, "n")).toBeUndefined();
  });
});
