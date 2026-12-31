import { type MoveInput, createPlayer, stepPlayer } from "./player";
import { Nav } from "./nav";
import type { Block } from "./room";
import { ARENAS } from "./arenas";
import { TOWN } from "./town";
import { createWorld, stepWorld } from "./world";

const ground: Block = { look: "sand", min: [-20, -1, -20], max: [20, 0, 20] };
/** Un toit de 5 m de haut, avec son escalier, et un autre en face, sans rien */
const roof: Block = { look: "plank", min: [-8, 0, -3], max: [-1, 5, 3] };
const stairs: Block = {
  ...{ look: "plank", min: [-8, 0, 3], max: [-1, 5, 5], rise: "x-" },
};
const lone = (gap: number, high = 5): Block => ({
  ...{ look: "plank", min: [-1 + gap, 0, -3], max: [5 + gap, high, 3] },
});
const guard: Block = {
  ...{ look: "plank", min: [-1.1, 5, -3], max: [-1, 5.85, 3] },
};
const at = (x: number, y: number, z = 0) => ({ x, y, z });
const jumps = (nav: Nav, path: readonly number[]) =>
  path.filter(
    (cell, i) => i > 0 && nav.linkAt(path[i - 1]!, cell)?.kind === "jump",
  ).length;

describe("Nav, par-dessus un vide", () => {
  const build = (...more: Block[]) => new Nav([ground, roof, stairs, ...more]);

  it("saute sur un toit isolé, et en revient", () => {
    const nav = build(lone(3));
    const path: number[] = [];
    expect(nav.path(at(6, 0, 8), at(4, 5), path)).toBe(true);
    expect(nav.height(path.at(-1)!)).toBeCloseTo(5);
    expect(jumps(nav, path)).toBe(1);
    expect(nav.path(at(4, 5), at(6, 0, 8), path)).toBe(true);
    expect(nav.height(path.at(-1)!)).toBeCloseTo(0);
    expect(nav.holds(4, 5, 0)).toBe(true);
  });

  it("chevauche la rambarde d'abord, s'il y en a une", () => {
    const rail = (x: number): Block => ({
      ...{ look: "plank", min: [x, 5, -3], max: [x + 0.1, 5.85, 3] },
    });
    const nav = build(lone(3), rail(-1.1), rail(2));
    const path: number[] = [];
    for (const [from, to] of [
      [-4, 4],
      [4, -4],
    ] as const) {
      expect(nav.path(at(from, 5), at(to, 5), path)).toBe(true);
      const i = path.findIndex((c, n) => nav.linkAt(path[n - 1] ?? -1, c));
      expect(nav.linkAt(path[i - 1]!, path[i]!)!.over).toBeTruthy();
    }
  });

  it("refuse un vide trop large, un toit trop haut, un mur au milieu", () => {
    const wall: Block = { look: "wall", min: [0, 0, -9], max: [0.3, 9, 9] };
    expect(build(lone(7)).holds(9, 5, 0)).toBe(false);
    expect(build(lone(2.5, 7)).holds(4, 7, 0)).toBe(false);
    expect(build(lone(3), wall).holds(4, 5, 0)).toBe(false);
  });

  it("ne saute pas là où l'on va à pied, ni n'y flâne par hasard", () => {
    const nav = build(lone(3));
    const path: number[] = [];
    expect(nav.path(at(6, 0, 8), at(-4, 5), path)).toBe(true);
    expect(jumps(nav, path)).toBe(0);
    let high = 0;
    nav.eachCell(
      (c) => (high = Math.max(high, nav.x(c) > 1 ? nav.height(c) : 0)),
    );
    expect(high).toBeCloseTo(0);
  });
});

describe("un vol de bot", () => {
  it("part comme on le lui dit, et finit où il faut", () => {
    const blocks = [ground, roof, lone(3)];
    const p = createPlayer({ ...at(-1.5, 5), yaw: -Math.PI / 2 });
    const order: MoveInput = {
      ...{ moveX: 0, moveY: 1, yaw: p.yaw, pitch: 0, jump: true },
      fly: { x: 2.75, y: 5, z: 0 },
    };
    stepPlayer(p, order, blocks, 1 / 60);
    expect(p.thrown).toBe(true);
    for (let i = 0; i < 90 && p.thrown; i++) {
      stepPlayer(p, { ...order, jump: false, fly: null }, blocks, 1 / 60);
    }
    expect(p.grounded).toBe(true);
    expect(p.y).toBeCloseTo(5);
    expect(Math.hypot(p.x - 2.75, p.z)).toBeLessThan(0.3);
  });
});

describe("la Horde, face à un joueur perché", () => {
  it.each([
    ["en sautant", []],
    ["par-dessus une rambarde", [guard]],
  ])("le rejoint de toit en toit, %s", (_, more) => {
    const world = createWorld(
      {
        ...TOWN,
        ...{ blocks: [ground, roof, stairs, lone(3), ...more], pickups: [] },
        ...{ targets: [], doors: [], kits: [] },
        spawn: { ...at(4, 5), yaw: 0 },
        spawns: [{ ...at(-5, 5), yaw: 0 }],
      },
      { bots: ["rosa"] },
    );
    const other = world.fighters.find((one) => one !== world.me)!;
    Object.assign(other, { feral: true });
    Object.assign(other.body, at(-5, 5));
    const still = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
    let near = Infinity;
    for (let i = 0; i < 60 * 12; i++) {
      world.me.health = 100;
      const order = { ...still, jump: false, fire: false, reload: false };
      stepWorld(world, order, 1 / 60, () => undefined);
      const { x, y, z } = other.body;
      const me = world.me.body;
      near = Math.min(near, Math.hypot(x - me.x, y - me.y, z - me.z));
    }
    expect(near).toBeLessThan(1.6);
  });
});

describe("les toits des cartes, où l'on n'arrive qu'en sautant", () => {
  it.each([
    ["town", 8, 3.6, 10],
    ["town", 28, 3.6, -10],
    ["town", -3, 3.8, 9],
    ["castle", 18, 6.1, -5],
    ["alley", -10, 2.5, 0],
    ["manor", -22, 3, 14],
    ["manor", 22, 3.2, 16],
    ["karaoke", 19, 13, -9],
  ] as const)("%s, en %d %d %d : la Horde y vient", (map, x, y, z) => {
    const world = createWorld(ARENAS[map], { bots: ["rosa"] });
    const other = world.fighters.find((one) => one !== world.me)!;
    other.feral = true;
    const still = { moveX: 0, moveY: 0, yaw: 0, pitch: 0 };
    const order = { ...still, jump: false, fire: false, reload: false };
    Object.assign(world.me.body, { x, y, z, vx: 0, vy: 0, vz: 0 });
    let near = Infinity;
    for (let i = 0; i < 60 * 60 && near > 1.6; i++) {
      world.me.health = other.health = 100;
      world.me.alive = true;
      stepWorld(world, order, 1 / 60, () => undefined);
      const [a, b] = [other.body, world.me.body];
      near = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    }
    expect(world.me.body.y).toBeCloseTo(y, 0);
    expect(near).toBeLessThan(1.6);
  });
});
