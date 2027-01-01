import { Object3D, Scene, Vector3 } from "three/webgpu";
import { emptyActions } from "../input/actions";
import { ARMS } from "../sim/armory";
import { ROOM } from "../sim/room";
import { type WeaponId, createWeapon } from "../sim/weapon";
import { createWorld } from "../sim/world";
import { type Arms, Wielder, createPalm } from "./wielder";

const DT = 1 / 72;
const pad = (...pressed: number[]) => ({
  axes: [],
  buttons: [0, 1].map((i) => ({ pressed: pressed.includes(i), value: 0 })),
});

const setup = (id: WeaponId) => {
  const world = createWorld(ROOM);
  world.me.weapon = createWeapon(ARMS[id]);
  const { x, y, z } = world.me.body;
  const rig = new Object3D();
  rig.position.set(x, y, z);
  const arms: Arms = {
    root: new Object3D(),
    grips: { right: new Object3D(), left: new Object3D() },
    turn: null,
    loosen: () => undefined,
    clasp: vi.fn(),
    stow: () => undefined,
  };
  rig.add(arms.root.add(arms.grips.right, arms.grips.left));
  new Scene().add(rig);
  const wielder = new Wielder(arms, world, {
    left: createPalm(),
    right: createPalm(),
  });
  const { left, right } = wielder.palms;
  right.at.set(0.15, 1.3, -0.3);
  left.at.set(-0.2, 1.2, -0.3);
  const step = (fire = false, other = pad()) => {
    const out = wielder.step(
      DT,
      other,
      pad(),
      { ...emptyActions(), fire },
      false,
    );
    wielder.aim(rig, new Vector3(0, 0, -1));
    return out.fire;
  };
  return { arms, wielder, left: left.at, right: right.at, step };
};

describe("l'arme dans de vraies mains", () => {
  it("un fusil saisi à l'avant pointe d'une main vers l'autre", () => {
    const { wielder, left, step } = setup("musket");
    step();
    expect(wielder.ray!.dx).toBeCloseTo(0);
    left.set(0.15, 1.35, -0.6);
    step(false, pad(1));
    expect(wielder.busy).toBe(true);
    left.set(0.36, 1.35, -0.51);
    step(false, pad(1));
    expect(wielder.ray!.dx).toBeGreaterThan(0.5);
    step();
    expect(wielder.busy).toBe(false);
  });

  it("la main gauche trop loin ne saisit rien", () => {
    const { wielder, step } = setup("musket");
    step(false, pad(1));
    expect(wielder.busy).toBe(false);
  });

  it("l'arc se tend en écartant les mains, et garde sa visée en lâchant", () => {
    const { wielder, left, right, step } = setup("bow");
    left.set(0, 1.4, -0.5);
    right.set(0, 1.4, -0.3);
    expect(step(true)).toBe(true);
    right.set(0.2, 1.4, 0);
    step(true);
    expect(wielder.pull).toBe(1);
    const { dx } = wielder.ray!;
    expect(dx).toBeLessThan(-0.3);
    expect(step(false)).toBe(false);
    expect(wielder.ray!.dx).toBeCloseTo(dx);
  });

  it("loin de la corde, la gâchette ne tend rien", () => {
    const { wielder, left, right, step } = setup("bow");
    left.set(-0.4, 1.4, -0.5);
    right.set(0.4, 1, 0);
    expect(step(true)).toBe(false);
    expect(wielder.pull).toBe(0);
  });

  it("chaque pistolet d'une paire a sa gâchette", () => {
    const { arms, wielder, step } = setup("pair");
    expect(step(false, pad(0))).toBe(true);
    expect(arms.turn).toBe("L");
    expect(wielder.ray!.x).toBeLessThan(0);
    step(true);
    expect(arms.turn).toBe("R");
  });

  it("une lame frappe quand on la balance, sans gâchette", () => {
    const { right, step } = setup("katana");
    let hits = 0;
    for (let i = 0; i < 20; i++) {
      right.x -= 6 * DT;
      hits += step() ? 1 : 0;
    }
    expect(hits).toBe(1);
  });
});
