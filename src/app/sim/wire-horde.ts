import type { Fighter } from "./fighter";
import { type HordeEvent, lineOf, restock } from "./horde";
import { PERKS, type Perk, knock, topple } from "./perks";
import type { WireEvent } from "./wire";
import type { World } from "./world";

/** Les nouvelles de la horde (wire.ts) */
const PERK_LIST = Object.keys(PERKS) as readonly Perk[];
const HORDE_NEWS = new Set<unknown>([
  ...["wave", "calm", "claw", "stunt", "howl", "spit", "stumble", "buffet"],
]);

export const isHordeNews = (type: unknown): boolean => HORDE_NEWS.has(type);

const round = (v: number) => Math.round(v * 1000) / 1000;

export function packHorde(event: HordeEvent): WireEvent | null {
  switch (event.type) {
    case "wave":
      return ["wave", event.wave, event.perks.map((p) => PERK_LIST.indexOf(p))];
    case "calm":
      return ["calm", event.wave];
    case "claw":
      return ["claw", event.by.id, event.who.id];
    case "stunt":
    case "howl":
      return [event.type, event.by.id];
    case "spit": {
      const { x, y, z, vx, vy, vz } = event.spit;
      return ["spit", event.by.id, [x, y, z, vx, vy, vz].map(round)];
    }
    case "stumble":
      return ["stumble", event.who.id];
    case "buffet": {
      const { by, who, dx, dz } = event;
      return ["buffet", by.id, who.id, ...[dx, dz].map(round)];
    }
    case "splat":
    case "behead":
      // (chacun le voit de lui-même)
      return null;
  }
}

const isNumber = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);

/** Applique ce que l'hôte raconte de la horde ; nul si c'est abîmé, ou d'un autre mode */
export function applyHorde(world: World, wire: WireEvent): HordeEvent | null {
  const { siege, fighters, room } = world;
  const [type, a, b, c, d] = wire;
  // (le Colosse aussi donne des coups)
  if (!isNumber(a) || (!siege && type !== "claw")) {
    return null;
  }
  if (type === "wave") {
    const perks = (Array.isArray(b) ? b : []).flatMap(
      (at: number) => PERK_LIST[at] ?? [],
    );
    return { type, wave: a, line: lineOf(room, a), perks };
  }
  if (type === "calm") {
    restock(world);
    return { type, wave: a };
  }
  const one = fighters[a];
  return one ? act(world, one, type, [b, c, d]) : null;
}

function act(
  { siege, fighters }: World,
  one: Fighter,
  type: string,
  [b, c, d]: readonly unknown[],
): HordeEvent | null {
  const other = isNumber(b) ? fighters[b] : undefined;
  switch (type) {
    case "stumble":
      if (one.alive) {
        topple(one);
      }
      return { type, who: one };
    case "stunt":
      if (!one.stunt) {
        return null;
      }
      Object.assign(one.stunt, { since: 0, done: false });
      return { type, by: one, perk: one.stunt.perk };
    case "howl":
      return { type, by: one };
    case "claw":
      return other ? { type, by: one, who: other } : null;
    case "buffet":
      if (!other || !isNumber(c) || !isNumber(d) || Math.hypot(c, d) > 1.1) {
        return null;
      }
      knock(other, c, d);
      return { type, by: one, who: other, dx: c, dz: d };
    case "spit": {
      const spit = siege!.spits.find(({ live }) => !live);
      if (!spit || !Array.isArray(b) || b.length !== 6 || !b.every(isNumber)) {
        return null;
      }
      const [x, y, z, vx, vy, vz] = b;
      Object.assign(spit, { live: true, by: one, age: 0, force: 0 });
      Object.assign(spit, { x, y, z, vx, vy, vz });
      return { type, by: one, spit };
    }
    default:
      return null;
  }
}
