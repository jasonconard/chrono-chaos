import { Bone, Object3D, Vector3 } from "three/webgpu";
import { type Fighter } from "../sim/fighter";
import { NECK, neckOf } from "../sim/neck";
import { NECK_TIMES, createStunt } from "../sim/stunt";
import { LongNeck, gapeOf, outOf } from "./long-neck";

/** Un buste, neuf os de cou et une tête, aux places du modèle */
function lady() {
  const root = new Object3D();
  root.position.set(3, 0, 1);
  root.rotation.y = Math.PI;
  const bone = (name: string, y: number, parent: Object3D) => {
    const one = new Bone();
    one.name = name;
    one.position.set(0, y, 0);
    parent.add(one);
    return one;
  };
  const chest = bone("chest", 1.2, root);
  for (let i = 0; i < NECK.knots; i++) {
    bone(`cou${i + 1}`, 0.3 + i * 0.02, chest);
  }
  const head = bone("head", 0.18, bone("neck", 0.3, chest));
  const stunt = createStunt("stretch", 0);
  const who = {
    ...{ alive: true, cast: "etirette", stunt },
    body: { x: 3, y: 0, z: 1, yaw: 0 },
  } as unknown as Fighter;
  const at = (name: string) =>
    root.getObjectByName(name)!.getWorldPosition(new Vector3());
  return { root, neck: LongNeck.of(root)!, who, stunt, at, head };
}

describe("le cou de Madame Étirette", () => {
  it("n'existe que pour qui en a les os", () => {
    expect(LongNeck.of(new Object3D())).toBeNull();
  });

  it("passe là où les règles le touchent, la tête au bout", () => {
    const { root, neck, who, stunt, at } = lady();
    stunt.since = NECK_TIMES.windup + NECK_TIMES.lunge;
    stunt.to = { x: 3, y: 1.5, z: -3.5 };
    neck.release();
    neck.update(who, root, 1);
    const knots = neckOf(who)!;
    for (const i of [5, 7, 8]) {
      const { x, y, z } = knots[i]!;
      const seen = at(`cou${i + 1}`);
      expect(seen.distanceTo(new Vector3(x, y, z))).toBeLessThan(0.05);
    }
    expect(at("head").z).toBeCloseTo(-3.5, 1);
  });

  it("revient exactement à sa place", () => {
    const { root, neck, who, stunt, at, head } = lady();
    const before = [at("cou1"), at("cou9"), at("head")];
    stunt.since = 1;
    stunt.to = { x: 3, y: 1.5, z: -3 };
    neck.update(who, root, 1);
    expect(at("head").distanceTo(before[2]!)).toBeGreaterThan(1);
    stunt.since = null;
    neck.release();
    neck.update(who, root, 1);
    ["cou1", "cou9", "head"].forEach((name, i) =>
      expect(at(name).distanceTo(before[i]!)).toBeLessThan(1e-4),
    );
    expect(head.quaternion.w).toBeCloseTo(1);
  });

  it("part et rentre sans à-coup, la gueule ouverte seulement pour mordre", () => {
    const { stunt } = lady();
    stunt.since = 0;
    expect(outOf({ stunt })).toBe(0);
    stunt.since = 1;
    expect(outOf({ stunt })).toBe(1);
    expect(gapeOf({ stunt })).toBe(1);
    stunt.since = NECK_TIMES.length;
    expect(outOf({ stunt })).toBe(0);
    expect(gapeOf({ stunt })).toBe(0);
    Object.assign(stunt, { since: null, daze: 0.5 });
    expect(outOf({ stunt })).toBe(1);
    expect(gapeOf({ stunt })).toBe(0);
  });
});
