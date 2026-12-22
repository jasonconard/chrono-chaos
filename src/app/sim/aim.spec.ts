import { aimSlowdown } from "./aim";
import type { Block } from "./room";
import { TARGET, createTarget } from "./targets";

const target = createTarget({ x: 0, y: 0, z: -8, yaw: 0 });
const at = (yaw: number, blocks: Block[] = []) =>
  aimSlowdown({ x: 0, y: TARGET.center, z: 0 }, yaw, 0, [target], blocks);

describe("aimSlowdown", () => {
  it("ralentit le regard sur une cible, pas à côté", () => {
    expect(at(0)).toBeLessThan(0.6);
    expect(at(0.3)).toBe(1);
  });

  it("revient progressivement à la normale au bord", () => {
    expect(at(0.05)).toBeGreaterThan(at(0));
    expect(at(0.05)).toBeLessThan(1);
  });

  it("n'aide pas à travers un mur", () => {
    expect(at(0, [{ look: "wall", min: [-1, 0, -5], max: [1, 3, -4] }])).toBe(
      1,
    );
  });
});
