import type { Fighter } from "./fighter";
import { crack, pour } from "./grudge";
import { type HordeEvent, lineOf, restock } from "./horde";
import { PERKS, type Perk, daze, drain, knock, topple } from "./perks";
import type { WireEvent } from "./wire";
import { type WardEvent, type Wards, gain, peel, seal } from "./wards";
import { WEAVE, dangle } from "./widow";
import type { World } from "./world";

/** Les nouvelles de la horde (wire.ts) */
const PERK_LIST = Object.keys(PERKS) as readonly Perk[];
const HORDE_NEWS = new Set<unknown>([
  ...["wave", "calm", "claw", "stunt", "howl", "spit", "stumble", "buffet"],
  ...["bow", "drain", "nip", "daze", "pool", "crack"],
  ...["dangle", "silk", "snare", "thud"],
  ...["offer", "charm", "seal", "refuse", "lapse"],
]);

export const isHordeNews = (type: unknown): boolean => HORDE_NEWS.has(type);

const round = (v: number) => Math.round(v * 1000) / 1000;

export function packHorde(event: HordeEvent | WardEvent): WireEvent | null {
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
    case "bow":
      return ["bow", event.by.id];
    case "drain":
    case "crack":
    case "daze":
      return [event.type, event.who.id];
    case "snare":
      return ["snare", event.by.id, event.who.id];
    case "thud":
      return ["thud", event.by.id];
    case "dangle": {
      const list = [event.from, event.to].flatMap(({ x, y, z }) => [x, y, z]);
      return ["dangle", event.by.id, list.map(round)];
    }
    case "silk":
    case "pool":
    case "nip": {
      const { x, y, z } = event.to;
      return [event.type, event.by.id, [x, y, z].map(round)];
    }
    case "offer":
    case "lapse":
      return [event.type, event.at];
    case "charm":
      return ["charm", event.who.id];
    case "seal":
    case "refuse":
      return [event.type, event.by.id, event.at];
    case "beg":
    case "splat":
    case "behead":
      // (chacun le voit de lui-même)
      return null;
  }
}

const isNumber = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);

/** Applique ce que l'hôte raconte de la horde ; nul si c'est abîmé, ou d'un autre mode */
export function applyHorde(
  world: World,
  wire: WireEvent,
): HordeEvent | WardEvent | null {
  const { siege, fighters, room, wards } = world;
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
  if (type === "offer") {
    if (!wards?.places[a]) {
      return null;
    }
    wards.at = a;
    return { type, at: a };
  }
  if (type === "lapse") {
    const ward = wards?.spots[a];
    if (!ward) {
      return null;
    }
    peel(ward);
    return { type, at: a };
  }
  const one = fighters[a];
  if (one && WARD_NEWS.has(type)) {
    return ward(wards, one, type, b);
  }
  return one ? act(world, one, type, [b, c, d]) : null;
}

const DAZED = new Set<Perk>(["stretch", "sink", "web"]);
const WARD_NEWS = new Set(["charm", "seal", "refuse"]);

/** Ce qu'un joueur a fait d'un talisman */
function ward(
  wards: Wards | null,
  one: Fighter,
  type: string,
  at: unknown,
): WardEvent | null {
  if (!wards || one.feral) {
    return null;
  }
  if (type === "charm") {
    gain(wards, one);
    return { type, who: one };
  }
  const spot = isNumber(at) ? wards.spots[at] : undefined;
  if (!spot || !isNumber(at)) {
    return null;
  }
  if (type === "refuse") {
    return { type, by: one, at };
  }
  seal(spot, one);
  return { type: "seal", by: one, at };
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
      Object.assign(one.stunt, { since: 0, done: false, to: null });
      one.stunt.trick = one.stunt.perk === "web" ? "silk" : null;
      return { type, by: one, perk: one.stunt.perk };
    case "bow":
      if (one.stunt?.perk !== "spout") {
        return null;
      }
      Object.assign(one.stunt, { since: 0, bow: true });
      return { type, by: one };
    case "drain":
      if (one.stunt?.perk !== "spout") {
        return null;
      }
      drain(one);
      return { type, who: one };
    case "nip": {
      if (one.stunt?.perk !== "stretch") {
        return null;
      }
      if (!Array.isArray(b) || b.length !== 3 || !b.every(isNumber)) {
        return null;
      }
      const [x, y, z] = b;
      const to = { x: x!, y: y!, z: z! };
      // (jamais plus loin que son cou)
      const { body } = one;
      const far = Math.hypot(to.x - body.x, to.z - body.z);
      if (far > PERKS.stretch.far + 2) {
        return null;
      }
      one.stunt.to = to;
      return { type, by: one, to };
    }
    case "pool": {
      const ok = one.stunt?.perk === "sink" && Array.isArray(b);
      if (!ok || b.length !== 3 || !b.every(isNumber)) {
        return null;
      }
      const [x, y, z] = b;
      const to = { x: x!, y: y!, z: z! };
      pour(one, to);
      return { type, by: one, to };
    }
    case "crack":
      if (one.stunt?.perk !== "sink") {
        return null;
      }
      crack(one);
      return { type, who: one };
    case "daze":
      if (!one.stunt || !DAZED.has(one.stunt.perk)) {
        return null;
      }
      daze(one);
      return { type, who: one };
    case "dangle": {
      const ok = one.stunt?.perk === "web" && Array.isArray(b);
      if (!ok || b.length !== 6 || !b.every(isNumber)) {
        return null;
      }
      const [x, y, z, u, v, w] = b;
      const [from, to] = [
        { x: x!, y: y!, z: z! },
        { x: u!, y: v!, z: w! },
      ];
      dangle(one, from, to);
      return { type, by: one, from, to };
    }
    case "silk": {
      const ok = one.stunt?.perk === "web" && Array.isArray(b);
      if (!ok || b.length !== 3 || !b.every(isNumber)) {
        return null;
      }
      const [x, y, z] = b;
      const to = { x: x!, y: y!, z: z! };
      one.stunt!.to = to;
      return { type, by: one, to };
    }
    case "snare":
      if (!other || one.stunt?.perk !== "web") {
        return null;
      }
      other.snared = WEAVE.snare;
      return { type, by: one, who: other };
    case "thud":
      return one.stunt?.perk === "web" ? { type, by: one } : null;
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
