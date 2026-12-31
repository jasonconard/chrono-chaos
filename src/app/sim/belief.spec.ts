import { Belief, Ways } from "./belief";
import { Nav } from "./nav";
import type { Block } from "./room";
import { fan } from "./senses";

const wall = (
  [x0, z0]: readonly [number, number],
  [x1, z1]: readonly [number, number],
): Block => ({ min: [x0, 0, z0], max: [x1, 3, z1], look: "wall" });
/** Deux salles de 10 m sur 10, séparées par un mur (z = 0) percé à l'est */
const blocks: readonly Block[] = [
  { min: [-6, -0.5, -11], max: [6, 0, 11], look: "floor" },
  ...[wall([-6, -11], [6, -10.6]), wall([-6, 10.6], [6, 11])],
  ...[wall([-6, -10.6], [-5.6, 10.6]), wall([5.6, -10.6], [6, 10.6])],
  wall([-5.6, -0.2], [3.6, 0.2]),
];
const nav = new Nav(blocks);
const ways = new Ways(nav);
const spread = (belief: Belief, time: number) => {
  for (let t = 0; t < time - 1e-6; t += 0.2) {
    belief.spread(0.2);
  }
};
const at = (belief: Belief, x: number, z: number) =>
  belief.at(nav.near(x, 0, z));

describe("la carte de croyance", () => {
  it("ne sait rien au départ", () => {
    const belief = new Belief(ways);
    expect(belief.known).toBe(false);
    expect(belief.likeliest({ x: 0, y: 0, z: 0 })).toBe(-1);
  });

  it("se concentre sur celui qu'il voit", () => {
    const belief = new Belief(ways);
    belief.see({ x: -4, y: 0, z: -4 });
    expect(belief.known).toBe(true);
    expect(at(belief, -4, -4)).toBe(1);
    expect(at(belief, 2, -4)).toBe(0);
    belief.see({ x: 3, y: 0, z: -4 });
    expect(at(belief, -4, -4)).toBe(0);
  });

  it("s'étale à la vitesse d'une course", () => {
    const belief = new Belief(ways);
    belief.see({ x: -4, y: 0, z: -8 });
    spread(belief, 1);
    expect(at(belief, 1, -8)).toBeGreaterThan(0);
    expect(at(belief, 4, -8)).toBe(0);
    // (plus c'est loin, moins il y croit)
    expect(at(belief, -2, -8)).toBeGreaterThan(at(belief, 1, -8));
  });

  it("ne traverse pas les murs : il faut le temps d'en faire le tour", () => {
    const belief = new Belief(ways);
    belief.see({ x: -4, y: 0, z: -1.5 });
    spread(belief, 1);
    expect(at(belief, -4, 1.5)).toBe(0);
    spread(belief, 2.4);
    expect(at(belief, -4, 1.5)).toBeGreaterThan(0);
  });

  it("élimine ce qu'il voit vide, et cherche ailleurs", () => {
    const belief = new Belief(ways);
    belief.see({ x: 0, y: 0, z: -7 });
    spread(belief, 3);
    const eye = { x: 0, y: 1.6, z: -2, yaw: 0 };
    const cone = fan(eye, 0, { blocks }, new Float32Array(51));
    belief.clear({ ...eye, y: 0 }, cone);
    expect(at(belief, 0, -7)).toBe(0);
    const cell = belief.likeliest({ x: 0, y: 0, z: -2 });
    expect(cell).toBeGreaterThanOrEqual(0);
    expect(at(belief, nav.x(cell), nav.z(cell))).toBeGreaterThan(0.2);
  });

  it("n'élimine rien derrière un mur ni dans son dos", () => {
    const belief = new Belief(ways);
    belief.see({ x: -4, y: 0, z: 0.8 });
    spread(belief, 4);
    const behind = at(belief, -4, 3);
    expect(behind).toBeGreaterThan(0);
    const eye = { x: -4, y: 1.6, z: -5, yaw: Math.PI };
    const cone = fan(eye, 0, { blocks }, new Float32Array(51));
    belief.clear({ ...eye, y: 0 }, cone);
    expect(at(belief, -4, -2)).toBe(0);
    expect(at(belief, -4, 3)).toBeGreaterThan(behind * 0.9);
    expect(at(belief, -4, -8)).toBeGreaterThan(0);
  });

  it("oublie tout s'il a tout vu vide", () => {
    const belief = new Belief(ways);
    belief.see({ x: 0, y: 0, z: -7 });
    const eye = { x: 0, y: 1.6, z: -2, yaw: 0 };
    belief.clear({ ...eye, y: 0 }, new Float32Array(51).fill(18));
    expect(belief.known).toBe(false);
  });

  it("monte autour d'un bruit, plus précise quand il est proche", () => {
    const [near, far] = [new Belief(ways), new Belief(ways)];
    near.hear({ x: 0, y: 0, z: -5 }, 1);
    far.hear({ x: 0, y: 0, z: -5 }, 4);
    expect(at(near, 0, -5)).toBe(1);
    expect(at(near, 3, -5)).toBe(0);
    expect(at(far, 3, -5)).toBeGreaterThan(0);
    // (ce qu'il croyait avant ne disparaît pas d'un coup)
    near.hear({ x: 0, y: 0, z: 6 }, 1);
    expect(at(near, 0, 6)).toBeGreaterThan(at(near, 0, -5));
    expect(at(near, 0, -5)).toBeGreaterThan(0);
  });

  it("se met en commun : ce que l'un a éliminé l'est pour les deux", () => {
    const [a, b] = [new Belief(ways), new Belief(ways)];
    a.see({ x: 0, y: 0, z: -5 });
    b.share(a);
    expect(at(b, 0, -5)).toBe(1);
    spread(a, 1);
    spread(b, 1);
    a.clear({ x: 0, y: 0, z: -5, yaw: 0 }, new Float32Array(51).fill(0));
    expect(at(b, 0, -5)).toBeGreaterThan(0);
    b.share(a);
    expect(at(b, 0, -5)).toBe(0);
    expect(at(b, 2, -5)).toBeGreaterThan(0);
  });

  it("répartit les endroits : pas là où un collègue va déjà", () => {
    const belief = new Belief(ways);
    belief.see({ x: 0, y: 0, z: -5 });
    spread(belief, 2);
    const me = { x: 0, y: 0, z: -3 };
    const first = belief.likeliest(me);
    const other = belief.likeliest(me, [
      { x: nav.x(first), y: 0, z: nav.z(first) },
    ]);
    const gap = Math.hypot(
      nav.x(first) - nav.x(other),
      nav.z(first) - nav.z(other),
    );
    expect(gap).toBeGreaterThan(2);
  });
});
