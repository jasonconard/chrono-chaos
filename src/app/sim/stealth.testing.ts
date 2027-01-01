import { createPlayer, eyeOf } from "./player";
import type { Room } from "./room";
import { type Eye, sightOf } from "./senses";
import type { StealthPlan } from "./stealth";
import { lensSees } from "./watchers";
import { type World, command, createWorld, stepWorld } from "./world";

/** Un pas de recherche (s) : une case de 50 cm, donc moins vite qu'un joueur baissé */
const TICK = 0.25;
/** On ne frôle pas un garde (m) */
const APART = 0.75;

type Place = Pick<Eye, "x" | "y" | "z">;

/** Une infiltration avec ses gardes ; personne d'autre */
export const heist = (room: Room, plan: StealthPlan): World =>
  createWorld(room, {
    ...{ drill: plan, set: ["nine"], bots: Array(7).fill("bruno") },
    rules: { time: Infinity, goal: 99, kits: false },
  });

/**
 * Le moment (s) où un joueur toujours baissé, et jamais dans un regard, peut arriver au
 * coffre ; nul s'il n'y a pas de passage. `slack` : il se trompe d'autant dans son temps
 * (s). `crawl` : là où l'on rampe, que `Nav` ne connaît pas. `out` : les gardes assommés.
 */
export function wayThrough(
  room: Room,
  plan: StealthPlan,
  { slack = 1, most = 160, crawl = [] as readonly Place[], out = [0] },
): number | null {
  const world = heist(room, plan);
  const { nav } = world;
  const late = Math.round(slack / TICK);
  const trace: Eye[][] = [];
  const turned: number[][] = [];
  const lenses = world.stealth!.lenses.map((lens) => ({ ...lens }));
  for (let k = 0; k <= most / TICK + late; k++) {
    trace.push(
      world
        .watch!.guards.filter((_, i) => !out.includes(i))
        .map(({ fighter: { body } }) => {
          const eye = { x: 0, y: 0, z: 0, yaw: body.yaw };
          eyeOf(body, eye);
          return eye;
        }),
    );
    turned.push(world.stealth!.lenses.map(({ yaw }) => yaw));
    for (let i = 0; i < 60 * TICK; i++) {
      stepWorld(world, command(), 1 / 60, () => {});
    }
  }
  const me = createPlayer({ x: 0, y: 0, z: 0, yaw: 0 });
  me.stance.mode = "crouch";
  const { blocks } = world.room;
  const known = new Map<string, boolean>();
  const sees = (eye: Eye, cell: number): boolean => {
    const [x, y, z] = [nav.x(cell), nav.height(cell), nav.z(cell)];
    if (Math.hypot(eye.x - x, eye.z - z) < APART) {
      return Math.abs(eye.y - 1.6 - y) < 1.5;
    }
    const at = [eye.x, eye.y, eye.z, eye.yaw].map((v) => v.toFixed(1));
    const key = `${cell},${at.join()}`;
    let seen = known.get(key);
    if (seen === undefined) {
      Object.assign(me, { x, y, z });
      seen = sightOf(eye, me, { blocks }) > 0;
      known.set(key, seen);
    }
    return seen;
  };
  const filmed = (yaw: number, i: number, cell: number): boolean => {
    const key = `${cell}:${i}:${yaw.toFixed(1)}`;
    let seen = known.get(key);
    if (seen === undefined) {
      const lens = Object.assign(lenses[i]!, { yaw });
      const [x, y, z] = [nav.x(cell), nav.height(cell), nav.z(cell)];
      seen = lensSees(lens, Object.assign(me, { x, y, z }), { blocks });
      known.set(key, seen);
    }
    return seen;
  };
  const safe = (cell: number, k: number) =>
    [k - late, k, k + late].every(
      (at) =>
        !trace[at]?.some((eye) => sees(eye, cell)) &&
        !turned[at]?.some((yaw, i) => filmed(yaw, i, cell)),
    );
  const ways = new Map<number, number[]>();
  const around = (cell: number): number[] => {
    let all = ways.get(cell);
    if (!all) {
      all = [cell];
      const [x, y, z] = [nav.x(cell), nav.height(cell), nav.z(cell)];
      for (const [dx, dz] of [
        [0.5, 0],
        [-0.5, 0],
        [0, 0.5],
        [0, -0.5],
      ]) {
        for (const up of [0, 0.4, -0.4]) {
          const next = nav.near(x + dx!, y + up, z + dz!);
          const beside =
            Math.abs(nav.x(next) - x - dx!) < 0.05 &&
            Math.abs(nav.z(next) - z - dz!) < 0.05;
          if (beside && Math.abs(nav.height(next) - y) < 0.5) {
            all.push(next);
          }
        }
      }
      ways.set(cell, all);
    }
    return all;
  };
  const cellOf = ({ x, y, z }: Place) => nav.near(x, y, z);
  const goal = cellOf({ ...plan.goal, x: plan.goal.x - 1.1 });
  const [enter, leave] = crawl.map(cellOf);
  const crawling = new Set<number>();
  let front = new Set([cellOf(plan.start)]);
  for (let k = 1; k < most / TICK && front.size > 0; k++) {
    const next = new Set<number>();
    if (crawling.has(k) && safe(leave!, k)) {
      next.add(leave!);
    }
    for (const cell of front) {
      for (const to of around(cell)) {
        if (!next.has(to) && safe(to, k)) {
          next.add(to);
        }
      }
      if (cell === enter) {
        crawling.add(k + 16);
      }
    }
    front = next;
    if (front.has(goal)) {
      return k * TICK;
    }
  }
  return null;
}
