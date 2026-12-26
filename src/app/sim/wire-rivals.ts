import { type ColossusEvent, enthrone } from "./colossus";
import { type EscortEvent, ESCORT, lineUp } from "./escort";
import type { Camp } from "./fighter";
import type { HeistEvent } from "./heist";
import type { WireEvent } from "./wire";
import type { World } from "./world";

/** Les nouvelles du magot, du Colosse et de la protection rapprochée (wire.ts) */
type RivalEvent = HeistEvent | ColossusEvent | EscortEvent;

const LOOT = ["grab", "spill", "return", "bank"] as const;
const STEPS = ["ready", "go", "fell", "held"] as const;
const NEWS = new Set<unknown>([...LOOT, "crown", "round"]);

export const isRivalNews = (type: unknown): boolean => NEWS.has(type);

export function packRival(world: World, event: RivalEvent): WireEvent {
  switch (event.type) {
    case "crown":
      return ["crown", event.who.id, event.from?.id ?? -1];
    case "round": {
      const { half, camp, vips } = world.escort!;
      const ids = vips.map(({ id }) => id);
      return ["round", STEPS.indexOf(event.step), half, camp, ...ids];
    }
    default:
      return [event.type, event.who?.id ?? -1, event.camp];
  }
}

const isSide = (v: unknown): v is Camp => v === 0 || v === 1;

/** Nul si c'est abîmé, d'un autre mode, ou sans rien à annoncer */
export function applyRival(world: World, wire: WireEvent): RivalEvent | null {
  const { bags, reign, fighters } = world;
  const [name, a, b] = wire;
  if (name === "round") {
    return applyRound(world, wire);
  }
  const who = typeof a === "number" ? fighters[a] : undefined;
  if (name === "crown") {
    if (!reign || !who) {
      return null;
    }
    enthrone(reign, who);
    const from = (typeof b === "number" && fighters[b]) || null;
    return { type: name, who, from };
  }
  const type = LOOT.find((one) => one === name);
  if (!type || bags.length === 0 || !isSide(b)) {
    return null;
  }
  if (type === "return") {
    return { type, who: who ?? null, camp: b };
  }
  return who ? { type, who, camp: b } : null;
}

function applyRound(world: World, wire: WireEvent): EscortEvent | null {
  const { escort, fighters } = world;
  const [, at, half, camp, ...ids] = wire;
  const step = STEPS[at as number];
  const [one, two] = ids.map((id) => fighters[id as number]);
  if (!escort || !step || !isSide(half) || !isSide(camp) || !one || !two) {
    return null;
  }
  const told = { half, camp, vips: [one, two] as [typeof one, typeof two] };
  if (step === "ready") {
    lineUp(world, escort, told);
  } else if (step === "go") {
    escort.phase = "play";
  } else {
    escort.phase = half === 1 ? "done" : "rest";
    escort.wait = ESCORT.rest;
  }
  // (la première manche n'échange rien : elle ne s'annonce pas)
  return step === "ready" && half === 0
    ? null
    : { type: "round", step, who: told.vips[camp] };
}
