import type { Blueprint, Hall } from "../craft/blueprint";
import { buildRoom } from "../craft/build-room";
import { landing } from "../craft/landing";
import { Lattice } from "../craft/lattice";
import { emptyActions } from "../input/actions";
import { Walker } from "./walker";

const room: Hall = {
  ...{ x: 10, z: 10, w: 8, d: 6, dress: "saloon" },
  walls: { s: "door", n: "wall", e: "wall", w: "wall" },
};
const planOf = (more: Partial<Blueprint> = {}): Blueprint => ({
  ...{ version: 1, name: "essai", halls: [room], spawns: [], arms: [] },
  ...{ ground: { x: 0, z: 0, w: 30, d: 30 }, ...more },
});
const groundOf = (plan: Blueprint) => {
  const lattice = new Lattice(plan);
  const { blocks } = buildRoom(plan, lattice);
  return {
    blocks,
    refuge: (x: number, z: number, level: number) =>
      landing(lattice, blocks, { x: x + 15, z: z + 15 }, level),
  };
};
/** Au milieu du terrain, qui est aussi le milieu du monde */
const start = { x: 0, y: 0, z: 5, yaw: 0, pitch: 0 };
const walk = (who: Walker, actions: object, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) {
    who.look({ ...emptyActions(), ...actions });
    who.advance(1 / 60);
  }
  return who.pose;
};

describe("celui qui visite sa carte", () => {
  it("marche où il regarde, et les murs l'arrêtent", () => {
    const who = new Walker(groundOf(planOf()), start);
    const at = walk(who, { moveX: -1 }, 0.5);
    expect(at.x).toBeLessThan(-2);
    const wall = walk(who, { moveY: 1 }, 3);
    // (le mur sud de la salle, à un mètre du milieu)
    expect(wall.z).toBeGreaterThan(1.3);
    expect(wall.z).toBeLessThan(1.8);
  });

  it("lève les yeux, sans jamais basculer", () => {
    const who = new Walker(groundOf(planOf()), start);
    walk(who, { pitch: 0.2, yaw: 0.01 }, 1);
    expect(who.pose.pitch).toBeCloseTo(1.5);
    expect(who.pose.yaw).toBeCloseTo(0.6);
  });

  it("rend un œil entre deux pas : l'image ne saccade pas", () => {
    const who = new Walker(groundOf(planOf()), start);
    walk(who, { moveX: 1 }, 1);
    who.look({ ...emptyActions(), moveX: 1 });
    const before = who.advance(1 / 240).x;
    const after = who.advance(1 / 240).x;
    expect(after).toBeGreaterThan(before);
    expect(after - before).toBeLessThan(0.05);
  });

  it("est poussé à côté du meuble posé sur lui", () => {
    const who = new Walker(groundOf(planOf()), start);
    const things = [{ piece: "comptoir", x: 15, z: 20 }];
    who.settle(groundOf(planOf({ things })));
    const { x, y, z } = who.pose;
    expect(y).toBe(0);
    expect(Math.hypot(x, z - 5)).toBeGreaterThan(0.4);
    expect(Math.hypot(x, z - 5)).toBeLessThan(3);
    const still = walk(who, {}, 0.5);
    expect(still.x).toBeCloseTo(x);
    expect(still.z).toBeCloseTo(z);
  });

  it("reste où il est quand rien ne le gêne", () => {
    const who = new Walker(groundOf(planOf()), start);
    const at = walk(who, { moveX: 1 }, 0.4);
    const things = [{ piece: "comptoir", x: 4, z: 4 }];
    who.settle(groundOf(planOf({ things })));
    expect(who.pose).toEqual(at);
  });

  it("retombe quand on enlève le meuble sous ses pieds", () => {
    const things = [{ piece: "comptoir", x: 15, z: 20 }];
    const up = { ...start, y: 1.6 };
    const who = new Walker(groundOf(planOf({ things })), up);
    expect(walk(who, {}, 0.5).y).toBeGreaterThan(0.8);
    who.settle(groundOf(planOf()));
    expect(walk(who, {}, 1).y).toBeCloseTo(0);
  });

  it("revient sur un sol au lieu de tomber sans fin", () => {
    const floor = { look: "floor", min: [-3, -1, -3], max: [3, 0, 3] } as const;
    const who = new Walker(
      { blocks: [floor], refuge: () => ({ x: 1, y: 0, z: 1 }) },
      { ...start, z: 0 },
    );
    expect(walk(who, { moveY: 1 }, 1).y).toBeLessThan(-0.5);
    expect(walk(who, {}, 3)).toMatchObject({ x: 1, y: 0, z: 1 });
  });
});
