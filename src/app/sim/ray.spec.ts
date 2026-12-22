import { Ray, castRay, rayBlock } from "./ray";
import type { Block } from "./room";
import { TARGET, createTarget } from "./targets";

const ray = (over: Partial<Ray> = {}): Ray => ({
  ...{ x: 0, y: 1, z: 0, dx: 0, dy: 0, dz: -1 },
  ...over,
});
const wall: Block = { look: "wall", min: [-2, 0, -6], max: [2, 3, -5] };

describe("rayBlock", () => {
  it("touche la face avant et rend sa normale", () => {
    expect(rayBlock(ray(), wall)).toEqual({ t: 5, nx: 0, ny: 0, nz: 1 });
  });

  it("manque un bloc à côté ou derrière", () => {
    expect(rayBlock(ray({ x: 3 }), wall)).toBeNull();
    expect(rayBlock(ray({ dz: 1 }), wall)).toBeNull();
  });

  it("suit la pente d'une rampe", () => {
    const ramp: Block = {
      look: "floor",
      min: [-1, 0, -4],
      max: [1, 2, 0],
      rise: "z-",
    };
    const hit = rayBlock(ray({ z: 2 }), ramp)!;
    expect(hit.t).toBeCloseTo(4, 6);
    expect(hit.ny).toBeGreaterThan(0.8);
    expect(
      rayBlock(ray({ z: 2, y: 1.9, dy: 0.1, dz: -0.99 }), ramp),
    ).toBeNull();
  });
});

describe("castRay", () => {
  const target = createTarget({ x: 0, y: 0, z: -4, yaw: 0 });
  const center = ray({ y: TARGET.center });

  it("choisit ce qui est le plus près", () => {
    const hit = castRay(center, [wall], [target], 60)!;
    expect(hit.target).toBe(target);
    expect(hit.t).toBeCloseTo(4, 6);
    const front: Block = { ...wall, min: [-2, 0, -3], max: [2, 3, -2] };
    expect(castRay(center, [front], [target], 60)!.target).toBeNull();
  });

  it("distingue la mouche du bord", () => {
    expect(castRay(center, [], [target], 60)!.bull).toBe(true);
    const edge = ray({ x: 0.3, y: TARGET.center });
    expect(castRay(edge, [], [target], 60)!.bull).toBe(false);
    const out = ray({ x: 0.5, y: TARGET.center });
    expect(castRay(out, [], [target], 60)).toBeNull();
  });

  it("traverse une cible déjà tombée", () => {
    const down = { ...target, up: false };
    expect(castRay(center, [], [down], 60)).toBeNull();
  });

  it("s'arrête à la portée de l'arme", () => {
    expect(castRay(center, [wall], [], 3)).toBeNull();
  });
});
