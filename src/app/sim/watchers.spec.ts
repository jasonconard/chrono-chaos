import { eyeHeight } from "./player";
import type { Block, Room } from "./room";
import type { StealthPlan } from "./stealth";
import { LENS, type LensSpot, lampOf, lensSees } from "./watchers";
import {
  type PlayerInput,
  type WorldEvent,
  command,
  createWorld,
  restart,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const wall = (
  [x0, z0]: readonly [number, number],
  [x1, z1]: readonly [number, number],
): Block => ({ min: [x0, 0, z0], max: [x1, 4, z1], look: "wall" });
const blocks: readonly Block[] = [
  { min: [-21, -0.5, -11], max: [21, 0, 11], look: "floor" },
  ...[wall([-21, -11], [21, -10.5]), wall([-21, 10.5], [21, 11])],
  ...[wall([-21, -10.5], [-20.5, 10.5]), wall([20.5, -10.5], [21, 10.5])],
];
const spot = { x: -18, y: 0, z: 5, yaw: 0 };
const at = (x: number, z: number) => ({ x, y: 0, z });
/** Au mur du nord, elle regarde vers le sud (z croissant) */
const south: LensSpot = {
  ...{ x: 0, y: 2.9, z: -10.4, yaw: Math.PI, floor: 0 },
  turns: [Math.PI, Math.PI - 1.2],
};

function stage(more: readonly Block[] = []) {
  const room: Room = {
    ...{ id: "hall", blocks: [...blocks, ...more], spawn: spot },
    ...{ spawns: [spot], targets: [], pickups: [] },
  };
  const drill: StealthPlan = {
    ...{
      kind: "stealth",
      start: spot,
      goal: at(18, 9),
      shuts: [],
      cans: [at(-18, 0)],
    },
    stages: [
      { name: "A", min: [-21, -1, -11], max: [21, 3, 11], next: at(18, 9) },
    ],
    // (loin, et tournés vers le mur)
    watch: {
      rounds: [
        [{ ...at(-19, 9), yaw: Math.PI / 2 }],
        [{ ...at(12, 9), yaw: Math.PI }],
      ],
    },
    lenses: [south],
  };
  const world = createWorld(room, {
    ...{ bots: ["bruno", "victoria"], set: ["nine"], drill },
    rules: { time: Infinity, kits: false, goal: 99 },
  });
  const events: WorldEvent[] = [];
  const run = (time: number, input: Partial<PlayerInput> = {}) => {
    for (let t = 0; t < time - DT / 2; t += DT) {
      stepWorld(world, { ...command(), ...input }, DT, (e) => events.push(e));
    }
  };
  const put = (x: number, z: number) =>
    Object.assign(world.me.body, { x, y: 0, z, vx: 0, vz: 0 });
  const [lens] = world.stealth!.lenses;
  const nows = () => events.flatMap((e) => (e.type === "lens" ? [e.now] : []));
  return { world, run, put, lens: lens!, nows, events };
}

describe("une caméra", () => {
  it("voit dans son faisceau : ni dessous, ni à côté, ni trop loin", () => {
    const { world, put, lens } = stage();
    const sees = (x: number, z: number) => {
      put(x, z);
      return lensSees(lens, world.me.body, world.room);
    };
    expect(sees(0, -5)).toBe(true);
    // (juste dessous : c'est là qu'on se cache)
    expect(sees(0, -9.4)).toBe(false);
    expect(sees(5, -5)).toBe(false);
    expect(sees(0, -10.4 + LENS.far + 1)).toBe(false);
  });

  it("ne voit pas derrière un meuble plus haut que soi", () => {
    const box: Block = { min: [-1, 0, -7], max: [1, 1.6, -6.6], look: "wall" };
    const { world, put, lens } = stage([box]);
    put(0, -5.9);
    const { body } = world.me;
    body.stance.mode = "crouch";
    body.stance.drop = 0.6;
    expect(eyeHeight(body)).toBeLessThan(1.6);
    expect(lensSees(lens, body, world.room)).toBe(false);
  });

  it("va d'un cap à l'autre, s'y attarde, et revient", () => {
    const { run, lens } = stage();
    run(LENS.rest - 0.1);
    expect(lens.yaw).toBeCloseTo(south.turns[0]);
    run(1.2 / LENS.pace + 0.3);
    expect(lens.yaw).toBeCloseTo(south.turns[1], 1);
    run(LENS.rest + 1.2 / LENS.pace + 0.2);
    expect(lens.yaw).toBeCloseTo(south.turns[0], 1);
  });

  it("passe à l'orange, et oublie si l'on recule à temps", () => {
    const { run, put, lens, nows, world } = stage();
    expect(lampOf(lens)).toBe("green");
    put(0, -5);
    run(LENS.sure - 0.4);
    expect(lampOf(lens)).toBe("orange");
    put(-18, 5);
    run(LENS.forgets);
    expect(lampOf(lens)).toBe("green");
    expect(nows()).toEqual(["sees"]);
    expect(world.drill!.score).toBe(1000);
  });

  it("au rouge, envoie le garde le plus proche, sans donner l'alerte", () => {
    const { run, put, lens, nows, world, events } = stage();
    put(0, -5);
    run(LENS.sure + 0.1);
    expect(lampOf(lens)).toBe("red");
    expect(nows()).toEqual(["sees", "red"]);
    const [far, near] = world.watch!.guards;
    expect([far!.mood, near!.mood]).toEqual(["calm", "search"]);
    expect(events.some(({ type }) => type === "radio")).toBe(false);
    // (la caméra coûte 100, pas le garde qu'elle envoie)
    expect(world.drill!.score).toBe(900);
    put(-18, 5);
    const { body } = near!.fighter;
    run(4);
    expect(body.z).toBeLessThan(6);
  });

  it("ne voit plus rien pendant dix secondes si une canette la touche", () => {
    const { run, put, lens, nows, world } = stage();
    // (on ramasse la canette, et on la sort)
    put(-18, 0);
    run(DT);
    run(DT, { reload: true });
    expect(world.me.weapon.def.id).toBe("can");
    run(0.5);
    put(0, -6);
    const { body } = world.me;
    const up = Math.atan2(south.y - eyeHeight(body), 4);
    const aim = { yaw: 0, pitch: up };
    run(0.75, { ...aim, fire: true });
    run(0.5, aim);
    expect(nows()).toContain("blind");
    expect(lampOf(lens)).toBe("off");
    run(LENS.blind - 1);
    expect(lens.sees).toBe(false);
    expect(world.stealth!.run.lenses).toBe(0);
    put(-18, 5);
    run(2);
    expect(nows().at(-1)).toBe("back");
    expect(lampOf(lens)).toBe("green");
  });

  it("repart de zéro avec la partie", () => {
    const { run, put, lens, world } = stage();
    put(0, -5);
    run(LENS.sure + 0.1);
    restart(world);
    expect(lampOf(lens)).toBe("green");
    expect(lens.yaw).toBe(south.turns[0]);
    put(-18, 5);
    run(DT);
    expect(world.drill!.score).toBe(1000);
  });
});
