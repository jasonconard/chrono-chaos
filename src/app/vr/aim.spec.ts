import type { Block } from "../sim/room";
import { lineOfFire } from "./aim";

const wall: Block = { look: "wall", min: [-2, 0, -1], max: [2, 3, -0.6] };
const EYE = { x: 0, y: 1.6, z: 0 };
const RIGHT = { x: 1, y: 0, z: 0 };

describe("la ligne de tir au casque", () => {
  it("part du canon, là où il pointe", () => {
    const muzzle = { x: 0.2, y: 1.3, z: -0.5 };
    expect(lineOfFire(EYE, muzzle, RIGHT, [wall])).toEqual({
      ...muzzle,
      ...{ dx: 1, dy: 0, dz: 0 },
    });
  });

  it("le canon de l'autre côté d'un mur, elle s'arrête dessus", () => {
    const muzzle = { x: 0, y: 1.6, z: -1.2 };
    const { x, y, z, dz } = lineOfFire(EYE, muzzle, RIGHT, [wall]);
    expect({ x, y, z }).toEqual(EYE);
    expect(dz).toBeCloseTo(-1);
  });
});
