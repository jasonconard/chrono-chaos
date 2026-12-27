import { CATS_RULE, type CatEvent, tellCat } from "./cats";
import type { Fighter } from "./fighter";
import { dismount, mount, turretNear } from "./turret";
import type { World, WorldEvent } from "./world";

/** Ce qui vit sur une carte, à travers le réseau : la place de la tourelle, et les chats */
export type LifeEvent = CatEvent | Extract<WorldEvent, { type: "seat" }>;

const LIFE = new Set(["seat", "hiss", "pounce", "bound", "scram"]);
export const isLifeNews = (type: unknown): boolean => LIFE.has(type as string);

export function packLife(event: LifeEvent): readonly [string, ...number[]] {
  switch (event.type) {
    case "seat":
      return [event.type, event.who.id, event.on ? 1 : 0];
    case "hiss":
    case "pounce":
      return [event.type, event.who.id, event.at];
    case "bound":
      return [event.type, event.at, Math.round(event.time * 1000) / 1000];
    case "scram":
      return [event.type, event.at];
  }
}

/** Applique ce que l'hôte raconte, et le rend pour l'image et le son */
export function applyLife(
  world: World,
  [type, a, b]: readonly unknown[],
): WorldEvent | null {
  const { cats, fighters } = world;
  if (type === "seat") {
    const who = fighters[a as number];
    return who ? seat(world, who, b === 1) : null;
  }
  const event = catNews(world, type, a, b);
  const cat = event && cats[event.at];
  if (!cat || (event.type !== "hiss" && event.type !== "pounce" && !cat.prey)) {
    return null;
  }
  tellCat(cat, event);
  return event;
}

function catNews(
  { fighters }: World,
  type: unknown,
  a: unknown,
  b: unknown,
): CatEvent | null {
  if (type === "scram") {
    return { type, at: a as number };
  }
  if (type === "bound") {
    const good = typeof b === "number" && b > 0 && b <= CATS_RULE.most;
    return good ? { type, at: a as number, time: b } : null;
  }
  const who = fighters[a as number];
  return who && (type === "hiss" || type === "pounce")
    ? { type, who, at: b as number }
    : null;
}

/** Une seule place : qui s'y assoit prend celle d'un autre, l'hôte l'a dit */
function seat(world: World, who: Fighter, on: boolean): WorldEvent | null {
  const { turret } = world;
  if (!turret || (on ? turret.by === who : turret.by !== who)) {
    return null;
  }
  dismount(turret);
  if (on) {
    if (!who.alive) {
      return null;
    }
    mount(turret, who);
  }
  return { type: "seat", who, on };
}

/**
 * Un invité s'assoit ou se lève. Faux si l'hôte n'est pas d'accord : la place est prise,
 * ou il en est trop loin.
 */
export function claimSeat(world: World, who: Fighter, on: unknown): boolean {
  const { turret } = world;
  if (on !== true) {
    return dismount(turret, who);
  }
  const { x, y, z } = who.body;
  // (retard compris, il peut être un peu plus loin ici que chez lui)
  const near = turret && Math.hypot(x - turret.x, z - turret.z) < 3;
  const at = { ...who, body: { ...who.body, ...(near && spotOf(turret)) } };
  if (!turret || !near || Math.abs(y - turret.y) > 1.5) {
    return false;
  }
  if (!turretNear(world, at)) {
    return false;
  }
  mount(turret, who);
  return true;
}

const spotOf = ({ x, y, z }: { x: number; y: number; z: number }) => ({
  ...{ x, y, z },
});
