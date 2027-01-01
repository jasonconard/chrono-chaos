import { GUARD, type Guard } from "./guard";
import type { Block, Room } from "./room";
import type { WatchPlan } from "./watch";
import {
  type PlayerInput,
  type WorldEvent,
  createWorld,
  stepWorld,
} from "./world";

const DT = 1 / 60;
const wall = (
  [x0, z0]: readonly [number, number],
  [x1, z1]: readonly [number, number],
): Block => ({ min: [x0, 0, z0], max: [x1, 3, z1], look: "wall" });
/** Deux salles de 20 m sur 12, séparées par un mur (z = 0) percé à l'est */
const blocks: readonly Block[] = [
  { min: [-11, -0.5, -13], max: [11, 0, 13], look: "floor" },
  ...[wall([-11, -13], [11, -12.5]), wall([-11, 12.5], [11, 13])],
  ...[wall([-11, -12.5], [-10.5, 12.5]), wall([10.5, -12.5], [11, 12.5])],
  wall([-10.5, -0.25], [8, 0.25]),
];
const spot = { x: -8, y: 0, z: 10, yaw: 0 };
const room: Room = {
  ...{ id: "hall", blocks, spawn: spot, spawns: [spot], targets: [] },
  pickups: [],
};
const at = (x: number, z: number) => ({ x, y: 0, z });
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

/** Un ou deux gardes, et le joueur là où l'on veut */
function stage(plan: WatchPlan) {
  const world = createWorld(room, {
    bots: ["bruno", "victoria"].slice(0, plan.rounds.length) as "bruno"[],
    rules: { time: Infinity, kits: false },
    watch: plan,
  });
  const { body } = world.me;
  const events: WorldEvent[] = [];
  const run = (time: number, input: Partial<PlayerInput> = {}) => {
    for (let t = 0; t < time; t += DT) {
      stepWorld(world, { ...still, yaw: body.yaw, ...input }, DT, (event) =>
        events.push(event),
      );
    }
  };
  const until = (done: () => boolean, most: number, input = {}) => {
    let time = 0;
    for (; time < most && !done(); time += DT) {
      run(DT / 2, input);
    }
    return time;
  };
  const put = (x: number, z: number) =>
    Object.assign(body, { x, y: 0, z, vx: 0, vz: 0 });
  const [first, second] = world.watch!.guards as [Guard, Guard];
  return { world, body, run, until, put, first, second, events };
}
/** Un garde qui reste au même endroit, tourné vers l'ouest */
const post = [at(0, -6), at(-1, -6)];

describe("un garde", () => {
  it("fait sa ronde, avec des arrêts", () => {
    const { first, run, until } = stage({ rounds: [[at(-8, -6), at(8, -6)]] });
    expect(first.fighter.body.x).toBeCloseTo(-8);
    const time = until(() => first.fighter.body.x > 7, 20);
    expect(time).toBeGreaterThan(5);
    expect(time).toBeLessThan(15);
    run(1);
    const { x } = first.fighter.body;
    run(1);
    expect(first.fighter.body.x).toBeCloseTo(x, 1);
    expect(until(() => first.fighter.body.x < -7, 20)).toBeLessThan(15);
    expect(first.mood).toBe("calm");
  });

  it("absorbé, il ne se retourne pas ; après une alerte, si", () => {
    const widest = (rapt: boolean, wary: boolean) => {
      const { first, run } = stage({
        rounds: [[{ ...at(0, -6), yaw: 0, wait: 30, rapt }]],
      });
      first.wary = wary;
      run(1.5);
      let most = 0;
      for (let t = 0; t < 1; t += 0.05) {
        run(0.05);
        most = Math.max(most, Math.abs(Math.sin(first.fighter.body.yaw)));
      }
      return most;
    };
    expect(widest(false, false)).toBeGreaterThan(0.7);
    expect(widest(true, false)).toBeLessThan(0.25);
    expect(widest(true, true)).toBeGreaterThan(0.7);
  });

  it("donne l'alerte presque aussitôt si l'on est sous son nez", () => {
    const { first, put, until } = stage({ rounds: [post] });
    put(-4, -6);
    expect(until(() => first.mood === "alert", 3)).toBeLessThan(0.8);
  });

  it("ne sait pas qu'on est là, dans son dos ou derrière un mur", () => {
    const { first, put, run } = stage({ rounds: [[at(-9, -6)]] });
    first.fighter.body.yaw = first.facing = Math.PI / 2;
    put(0, 6);
    run(4);
    expect(first.mood).toBe("calm");
    expect(first.belief.known).toBe(false);
  });

  it("vient voir d'où vient un bruit de course, puis reprend sa ronde", () => {
    const { first, body, put, run, until } = stage({
      rounds: [[at(8, -6), at(8, -4)]],
    });
    put(6, 1);
    body.yaw = Math.PI / 2;
    run(0.6, { moveY: 1 });
    expect(first.mood).toBe("curious");
    put(-10, 11);
    // (il fait le tour par le passage, et ne trouve personne)
    const { body: legs } = first.fighter;
    expect(until(() => legs.z > 0.5, 14)).toBeLessThan(14);
    put(-10, -11);
    expect(until(() => first.mood === "calm", 20)).toBeLessThan(20);
    expect(until(() => legs.z < -3, 25)).toBeLessThan(25);
  });

  it("n'entend pas marcher accroupi", () => {
    const { first, body, put, run } = stage({ rounds: [[at(0, -6)]] });
    first.fighter.body.yaw = first.facing = 0;
    put(0, -2);
    body.yaw = Math.PI / 2;
    run(0.1, { crouch: true });
    run(1.4, { moveY: 1 });
    expect(first.mood).toBe("calm");
  });

  it("prend le temps d'appeler : tous accourent, et savent où", () => {
    const { first, second, put, until, events } = stage({
      rounds: [post, [at(9, 9), at(9, 10)]],
    });
    put(-5, -6);
    until(() => first.mood === "alert", 3);
    expect(second.mood).toBe("calm");
    const time = until(() => second.mood === "alert", 3);
    expect(time).toBeGreaterThan(GUARD.radio - 0.2);
    expect(time).toBeLessThan(GUARD.radio + 0.3);
    expect(second.belief.known).toBe(true);
    expect(events.some(({ type }) => type === "radio")).toBe(true);
    // (invincible, pour les voir arriver)
    first.fighter.strength = second.fighter.strength = 0;
    expect(until(() => second.fighter.body.z < 0, 8)).toBeLessThan(8);
  });

  it("vous perd, fouille, puis se calme, mais reste méfiant", () => {
    const { first, put, until } = stage({ rounds: [post] });
    first.fighter.strength = 0;
    put(-5, -6);
    until(() => first.mood === "alert" && first.radio <= 0, 4);
    // (parti pour de bon : il ne peut pas le savoir)
    put(-9, 40);
    expect(until(() => first.mood === "search", 20)).toBeLessThan(20);
    expect(until(() => first.mood === "calm", 60)).toBeLessThan(60);
    expect(first.wary).toBe(true);
    expect(first.belief.known).toBe(false);
  });

  it("ne triche pas : il va là où il vous croit, pas là où vous êtes", () => {
    const { first, put, until, run } = stage({ rounds: [post] });
    first.fighter.strength = 0;
    put(-5, -6);
    until(() => first.mood === "alert" && first.radio <= 0, 4);
    put(9, 11);
    run(1);
    expect(first.fighter.body.x).toBeLessThan(0.5);
    expect(first.belief.at(first.belief.ways.nav.near(9, 0, 11))).toBe(0);
  });

  it("entend la porte qui joue son air", () => {
    const bell = {
      min: [-11, -1, 6],
      max: [11, 2, 13],
      at: { x: 6, z: 6 },
    } as const;
    const { first, body, put, run } = stage({
      rounds: [[at(8, -4)]],
      bells: [bell],
    });
    put(-9, 5.5);
    body.yaw = Math.PI;
    run(0.1, { crouch: true });
    run(0.8, { moveY: 1 });
    expect(body.z).toBeGreaterThan(6);
    expect(first.mood).toBe("curious");
    expect(first.belief.at(first.belief.ways.nav.near(-9, 0, 6))).toBe(0);
  });
});
