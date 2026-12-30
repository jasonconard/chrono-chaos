import { Floor, fill } from "./auto";
import {
  type Blueprint,
  ERAS,
  type Era,
  type Mood,
  type Place,
} from "./blueprint";
import { type Fault, inspect } from "./check";
import { furnish } from "./furnish";
import { arena } from "./invent/arena";
import { building } from "./invent/building";
import { CASTLE } from "./invent/castle";
import { Dice } from "./invent/dice";
import { duel } from "./invent/duel";
import { nameOf } from "./invent/names";
import { OFFICES } from "./invent/offices";
import { Outdoors } from "./invent/outdoors";
import { PLANETE } from "./invent/planete";
import { RUELLE } from "./invent/ruelle";
import type { Sketch } from "./invent/sketch";
import { type Skin, TOWN } from "./invent/skin";
import { painted } from "./invent/soils";
import { street } from "./invent/street";
import { TOKYO } from "./invent/tokyo";
import { valley } from "./invent/valley";
import { VILLA } from "./invent/villa";
import { weightOf } from "./invent/weight";
import { rigged } from "./invent/works";
import { FULL } from "./model";
import { LONGEST_MAP_NAME } from "./read";
import { repairAll } from "./repair";
import { horizonOn } from "./rims";

export const SHAPES = [
  "duel",
  "arena",
  "street",
  "building",
  "valley",
] as const;
export type Shape = (typeof SHAPES)[number];
/** Le grand côté du terrain (m) */
export const EXTENTS = [20, 40, 60, 80] as const;

/** Ce qu'on demande au hasard */
export interface Wish {
  readonly shape: Shape;
  /** Le sol, et ce qu'on voit au loin */
  readonly soil: Era;
  readonly extent: (typeof EXTENTS)[number];
}

type Draw = (dice: Dice, extent: number, skin?: Skin) => Sketch;
const DRAWN: Readonly<Record<Shape, Draw>> = {
  ...{ duel, arena, street, building, valley },
};
const SKINS = {
  ...{ town: TOWN, tower: OFFICES, castle: CASTLE, alley: RUELLE },
  ...{ manor: VILLA, planet: PLANETE, karaoke: TOKYO },
} as const;
/**
 * Sur du béton, on bâtit des bureaux ; sur le bitume, un quartier de briques ; sur la
 * neige, un château ; dans l'herbe, une villa ; dans le sable de la Planète K, un bunker et
 * un vaisseau ; sur l'asphalte, des immeubles de Tokyo ; ailleurs, le western.
 */
const WORLDS: Readonly<Partial<Record<Era, keyof typeof SKINS>>> = {
  ...{ tower: "tower", alley: "alley", castle: "castle", manor: "manor" },
  ...{ planet: "planet", karaoke: "karaoke" },
};
const worldOf = (soil: Era) => WORLDS[soil] ?? "town";

/** On en refait une tant qu'elle a un défaut, mais pas sans fin */
const TRIES = 12;
/** Ce qu'on remplit d'une carte pleine : les salles meublées, puis le dehors aussi */
const ROOM = { indoors: 0.7, whole: 0.82 } as const;
/** Les meubles d'une salle, en triangles par m², au plus */
const RICH = 45;

/** Sur la Planète K, on saute parfois bien plus haut ; le nom de la carte prévient */
const LIGHT = 0.2;

/** D'une arme à celle d'un râtelier (m) */
const BAIT = 4;

/** Un meuble gêne : on le retire, ou l'on déplace le point */
const MINOR: ReadonlySet<Fault["kind"]> = new Set(["lost", "cramped"]);

/** Une carte neuve, meublée, prête à jouer dans tous les modes ; même graine, même carte */
export function invent(wish: Wish, seed: number): Blueprint {
  let best: { plan: Blueprint; faults: number } | null = null;
  for (let k = 0; k < TRIES; k++) {
    // (deux graines voisines ne se rattrapent pas)
    const first = drawn(wish, new Dice(seed * 7919 + k * 104_729));
    const minor = inspect(first).faults.every(({ kind }) => MINOR.has(kind));
    const plan = minor ? repairAll(first) : first;
    const { length: faults } = inspect(plan).faults;
    if (faults === 0) {
      return rigged(plan, new Dice(seed * 15_485_863 + k));
    }
    if (!best || faults < best.faults) {
      best = { plan, faults };
    }
  }
  return best!.plan;
}

/** Une carte, avec les défauts qu'elle peut avoir */
export function drawn({ shape, soil, extent }: Wish, dice: Dice): Blueprint {
  const world = worldOf(soil);
  const sketch = DRAWN[shape](dice, extent, SKINS[world]);
  const low = world === "planet" && dice.chance(LIGHT);
  const name = nameOf(dice, low ? "low" : shape, LONGEST_MAP_NAME, world);
  painted(sketch, soil);
  const mood: Mood = {
    ...moodOf(dice, soil),
    ...(low ? { gravity: "low" } : {}),
  };
  const bare = sketch.plan(name, { mood });
  // Les points d'abord : les meubles les laissent libres, et les chemins aussi
  const floor = new Floor(bare);
  let plan = baited(
    fill(floor, ["spawns", "arms", "kits", "areas", "bases"]),
    sketch.baits,
  );
  const spare = ROOM.indoors * FULL - weightOf(plan);
  plan.halls.forEach(({ w, d }, at) => {
    const budget = Math.min(RICH * w * d + 1500, spare / plan.halls.length);
    plan = furnish(plan, at, dice.int(1, 1e6), budget);
  });
  const left = ROOM.whole * FULL - weightOf(plan);
  return new Outdoors(sketch, plan, soil, left).dress();
}

/** L'arme d'une salle piégée va à son râtelier ; une autre de la même sorte, trop près, s'en va */
function baited(plan: Blueprint, baits: Blueprint["arms"]): Blueprint {
  const near = (a: Place, b: Place) =>
    (a.level ?? 0) === (b.level ?? 0) &&
    Math.hypot(a.x - b.x, a.z - b.z) < BAIT;
  const arms = plan.arms.filter(
    (one) => !baits.some((bait) => bait.slot === one.slot && near(bait, one)),
  );
  return baits.length > 0 ? { ...plan, arms: [...arms, ...baits] } : plan;
}

/** Le soir le plus souvent, et parfois un drôle de temps ; sur le bitume, il pleut souvent */
function moodOf(dice: Dice, soil: Era): Mood {
  const city = soil === "alley" || soil === "karaoke";
  const hour = dice.pick([
    ...(["dusk", "dusk", "day"] as const),
    ...([city ? "night" : "day", "night"] as const),
  ]);
  const dry = soil === "town" || soil === "planet";
  return {
    ...{ horizon: horizonOn(soil), hour },
    ...(dice.chance(city ? 0.5 : 0.12)
      ? { weather: dry ? "sand" : "rain" }
      : {}),
  };
}

/** Un vœu au hasard, à la taille d'une partie d'Arcade */
export function anyWish(seed: number): Wish {
  const dice = new Dice(seed);
  return {
    ...{ shape: dice.pick(SHAPES), soil: dice.pick(ERAS) },
    extent: dice.pick([40, 40, 60] as const),
  };
}
