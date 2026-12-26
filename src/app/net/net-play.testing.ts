import { createRng } from "../sim/rng";
import { ROOM, Room } from "../sim/room";
import { PlayerInput, WorldEvent, createWorld } from "../sim/world";
import { GuestPlay } from "./guest-play";
import { HostPlay } from "./host-play";
import { Airwaves, MemoryLink } from "./memory-link";
import type { Plan } from "./play";

export const DT = 1 / 60;
export const HALL: Room = {
  ...ROOM,
  kits: [
    { x: 4, y: 0, z: 0, gives: "health" },
    { x: -4, y: 0, z: 1, gives: "armor" },
  ],
  doors: [
    {
      ...{ x: 0, y: 0, z: -8.4, along: "x", wide: 1, high: 2 },
      ...{ hinge: 1, into: -1 },
    },
  ],
};
export const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
export const WIFI = { delay: 0.01, jitter: 0.01, loss: 0.01 };
export const MOBILE = { delay: 0.06, jitter: 0.04, loss: 0.08 };

/** Un hôte et ses invités, reliés par un réseau dans la mémoire */
export const setup = (
  weather = WIFI,
  bots: Plan["bots"] = [],
  guests = 1,
  rules: Partial<Plan["rules"]> = {},
  room = HALL,
  camps?: Plan["camps"],
) => {
  const air = new Airwaves(weather, createRng(5));
  const names = ["Ana", "Bob", "Cléo", "Dan"].slice(0, guests + 1);
  const humans = names.map((name) => ({ name, cast: "rosa" as const }));
  const options = { seed: 3, humans, bots, rules, camps };
  const world = createWorld(room, { ...options, me: 0 });
  const pairs = Array.from({ length: guests }, () => MemoryLink.pair(air));
  const host = new HostPlay(
    world,
    pairs.map(([link], i) => ({ seat: i + 1, link })),
  );
  const others = pairs.map(([, link], i) => {
    const mine = createWorld(room, { ...options, me: i + 1, mirror: true });
    return { world: mine, play: new GuestPlay(mine, link), link };
  });
  const log: { at: "host" | number; event: WorldEvent }[] = [];
  const go = (
    seconds: number,
    asHost: Partial<PlayerInput> = {},
    asGuest: Partial<PlayerInput> = {},
  ) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      air.advance(DT);
      host.step({ ...still, ...asHost }, DT, (event) =>
        log.push({ at: "host", event }),
      );
      others.forEach(({ play }, k) =>
        play.step({ ...still, ...asGuest }, DT, (event) =>
          log.push({ at: k, event }),
        ),
      );
    }
  };
  const [first] = others;
  return { air, world, host, others, guest: first!, go, log };
};
export const gap = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);
