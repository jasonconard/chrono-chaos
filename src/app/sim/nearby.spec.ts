import { moveBody } from "./collide";
import { nearby } from "./nearby";
import { castRay } from "./ray";
import { createRng } from "./rng";
import { TOWER } from "./tower";

describe("Blocs voisins", () => {
  const { blocks } = TOWER;

  it("garde tous ceux qu'un corps peut toucher, dans le même ordre", () => {
    const rng = createRng(5);
    for (let i = 0; i < 400; i++) {
      const x = rng() * 44 - 22;
      const z = rng() * 34 - 17;
      const close = blocks.filter(
        ({ min, max }) =>
          Math.hypot(
            Math.max(min[0] - x, 0, x - max[0]),
            Math.max(min[2] - z, 0, z - max[2]),
          ) < 0.6,
      );
      const found = nearby(blocks, x, z);
      expect(found.filter((b) => close.includes(b))).toEqual(close);
      expect(found.length).toBeLessThan(blocks.length / 3);
    }
  });

  it("ne change rien au déplacement ni aux tirs", () => {
    const rng = createRng(8);
    for (let i = 0; i < 200; i++) {
      const body = {
        ...{ x: rng() * 38 - 19, y: 3.6 * Math.floor(rng() * 3) },
        ...{ z: rng() * 28 - 14, vx: rng() * 10 - 5, vy: -1 },
        ...{ vz: rng() * 10 - 5, grounded: false },
      };
      const twin = { ...body };
      moveBody(body, blocks, 1 / 60);
      // (une liste courte est parcourue en entier : c'est la référence)
      const around = blocks.filter(
        ({ min, max }) =>
          max[0] > twin.x - 1.5 &&
          min[0] < twin.x + 1.5 &&
          max[2] > twin.z - 1.5 &&
          min[2] < twin.z + 1.5 &&
          max[1] > twin.y - 4 &&
          min[1] < twin.y + 4,
      );
      expect(around.length).toBeLessThan(41);
      moveBody(twin, around, 1 / 60);
      expect(body).toEqual(twin);
      const yaw = rng() * 7;
      const ray = {
        ...{ x: body.x, y: body.y + 1.6, z: body.z },
        ...{ dx: Math.sin(yaw) * 0.8, dy: 0.6 * (i % 3 ? -1 : 1) },
        dz: Math.cos(yaw) * 0.8,
      };
      const hit = castRay(ray, blocks, [], 20);
      const one = blocks
        .filter((b) => !b.open && b.edge !== "fence")
        .map((b) => castRay(ray, [b], [], 20)?.t ?? Infinity);
      expect(hit?.t ?? Infinity).toBe(Math.min(...one));
    }
  });
});
