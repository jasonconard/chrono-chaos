import type { Block } from "../sim/room";
import { castRay } from "../sim/ray";
import type { AirName, LoopName } from "./ambience-bank";

/** Où l'on écoute, et vers où l'on regarde */
export interface Ear {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}
export type Place = Pick<Ear, "x" | "y" | "z">;

export interface Bed {
  readonly volume: number;
  readonly pan: number;
  /** Au-dessus, plus rien ne passe (Hz) : un mur étouffe */
  readonly bright: number;
}

/** Ce qu'on entend sans arrêt, ici */
export interface Soundscape {
  readonly wind: number;
  /** Les boucles de cette arène, sauf le vent */
  readonly beds: Partial<Record<LoopName, Bed>>;
  /** La pluie ; nulle par temps sec */
  readonly rain: Pick<Bed, "volume" | "bright"> | null;
  /** À l'abri d'un toit */
  readonly roof: boolean;
}

/** Une boucle, et d'où elle vient : le plus proche de ces endroits */
export interface Hum {
  readonly name: LoopName;
  readonly from: readonly Place[];
  /** Distance où elle a perdu la moitié de sa force (m) */
  readonly reach: number;
  /** La salle dont les murs l'étouffent ; aucune : on l'entend pareil partout */
  readonly room?: Pick<Block, "min" | "max">;
}

/** Tout ce qui s'entend dans une arène */
export interface Scenery {
  readonly hums: readonly Hum[];
  readonly sounds: readonly Sound[];
  /** Ce qui passe en plus quand la Horde fait basculer le quartier */
  readonly haunts?: readonly Sound[];
  /** Il pleut */
  readonly rain?: true;
}

/** La pluie dehors, sur le toit au-dessus de soi, et depuis une cave */
const RAIN = {
  out: { volume: 1, bright: 5200 },
  roof: { volume: 0.6, bright: 850 },
  deep: { volume: 0.15, bright: 400 },
} as const;

/** Épaisseur où l'on passe du dehors au dedans (m) */
const SILL = 2;
const MUFFLED = 750;
const CLEAR = 7000;

const clamp = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, v));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const gap = (a: Place, b: Place) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

/** -1 à gauche, 1 à droite */
function panOf(ear: Ear, at: Place): number {
  const x = at.x - ear.x;
  const z = at.z - ear.z;
  const right = x * Math.cos(ear.yaw) - z * Math.sin(ear.yaw);
  return (right / (Math.hypot(x, z) + 1)) * 0.8;
}

/** De 0, dehors, à 1 dès qu'on est bien entré */
function within({ min, max }: Pick<Block, "min" | "max">, ear: Ear): number {
  const depth = Math.min(
    ...[ear.x - min[0], max[0] - ear.x, ear.z - min[2], max[2] - ear.z],
  );
  const high = ear.y >= min[1] && ear.y <= max[1];
  return high ? clamp(depth / SILL, 0, 1) : 0;
}

export function soundscape(
  ear: Ear,
  blocks: readonly Block[],
  { hums, rain }: Scenery,
): Soundscape {
  const up = { x: ear.x, y: ear.y, z: ear.z, dx: 0, dy: 1, dz: 0 };
  const roof = castRay(up, blocks, [], 9) !== null;
  const beds: Partial<Record<LoopName, Bed>> = {};
  for (const { name, from, reach, room } of hums) {
    let [near, away] = [from[0]!, Infinity];
    for (const place of from) {
      const far = gap(ear, place);
      if (far < away) {
        [near, away] = [place, far];
      }
    }
    const inside = room ? within(room, ear) : 1;
    const volume = mix(0.4, 1, inside) / (1 + (away / reach) ** 2);
    // (deux pianos : le plus fort)
    if (volume < (beds[name]?.volume ?? 0)) {
      continue;
    }
    beds[name] = {
      volume,
      pan: panOf(ear, near),
      bright: MUFFLED * (CLEAR / MUFFLED) ** inside,
    };
  }
  return {
    ...{ wind: roof ? 0.35 : 1, beds, roof },
    rain: rain ? RAIN[!roof ? "out" : ear.y < 0 ? "deep" : "roof"] : null,
  };
}

/** Un bruit de passage */
export interface Cue {
  readonly name: AirName;
  readonly volume: number;
  readonly pan: number;
}

export interface Sound {
  readonly name: AirName;
  /** D'où il peut venir ; nulle part : du vent, de tous côtés */
  readonly place?: Place;
  /** Distance où il a perdu la moitié de sa force (m) */
  readonly reach?: number;
  readonly loud: number;
  /** Temps entre deux (s) */
  readonly every: readonly [min: number, max: number];
  /** Seulement dehors, ou seulement à l'abri */
  readonly when?: "out" | "in";
}

/** Jamais deux bruits plus rapprochés (s) */
const REST = 2.5;
const FAINT = 0.05;

/** Tire au sort les bruits de passage : quand, lequel et d'où */
export class Chance {
  private readonly waits: number[];
  private rest = REST;

  constructor(
    private readonly random: () => number,
    private readonly sounds: readonly Sound[],
  ) {
    // (au départ, chacun est quelque part dans son attente)
    this.waits = sounds.map(({ every: [, max] }) => 2 + random() * max);
  }

  step(dt: number, ear: Ear, roof: boolean): Cue | null {
    this.rest -= dt;
    let due = -1;
    this.sounds.forEach(({ when }, i) => {
      // (celui qui n'a pas lieu d'être ici attend)
      if (when && (when === "in") !== roof) {
        return;
      }
      this.waits[i]! -= dt;
      if (
        this.waits[i]! <= 0 &&
        (due < 0 || this.waits[i]! < this.waits[due]!)
      ) {
        due = i;
      }
    });
    if (due < 0 || this.rest > 0) {
      return null;
    }
    const { name, place, reach = 1, loud, every } = this.sounds[due]!;
    const [min, max] = every;
    this.waits[due] = min + this.random() * (max - min);
    const far = place ? gap(ear, place) / reach : 0;
    const volume = (loud * (roof && place ? 0.6 : 1)) / (1 + far ** 2);
    if (volume <= FAINT) {
      return null;
    }
    this.rest = REST;
    const pan = place ? panOf(ear, place) : this.random() * 1.2 - 0.6;
    return { name, volume, pan };
  }
}
