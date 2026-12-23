import type { Block } from "../sim/room";
import { castRay } from "../sim/ray";
import { SALOON } from "../sim/town";
import type { AirName } from "./ambience-bank";

/** Où l'on écoute, et vers où l'on regarde */
export interface Ear {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
}
type Place = Pick<Ear, "x" | "y" | "z">;

interface Bed {
  readonly volume: number;
  readonly pan: number;
  /** Au-dessus, plus rien ne passe (Hz) : un mur étouffe */
  readonly bright: number;
}

/** Ce qu'on entend sans arrêt, ici */
export interface Soundscape {
  readonly wind: number;
  readonly piano: Bed;
  /** Les clients du saloon */
  readonly crowd: Bed;
  /** À l'abri d'un toit */
  readonly roof: boolean;
}

/** Dans le saloon */
const PIANO: Place = { x: -2.4, y: 1.2, z: -12.5 };
const TABLES: Place = { x: -7.5, y: 1.2, z: -8.5 };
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

export function soundscape(ear: Ear, blocks: readonly Block[]): Soundscape {
  const up = { x: ear.x, y: ear.y, z: ear.z, dx: 0, dy: 1, dz: 0 };
  const roof = castRay(up, blocks, [], 9) !== null;
  const { min, max } = SALOON;
  const near = {
    x: clamp(ear.x, min[0], max[0]),
    y: clamp(ear.y, min[1], max[1]),
    z: clamp(ear.z, min[2], max[2]),
  };
  const away = gap(ear, near);
  // 1 dans la salle, 0 dès qu'on en est sorti
  const depth = Math.min(
    ...[ear.x - min[0], max[0] - ear.x, ear.z - min[2], max[2] - ear.z],
  );
  const inside = away > 0 ? 0 : clamp(depth / SILL, 0, 1);
  const bed = (at: Place, reach: number): Bed => {
    const wall = mix(0.4, 1, inside);
    const room = 1 / (1 + (gap(ear, at) / reach) ** 2);
    return {
      volume: wall * room,
      pan: panOf(ear, at),
      bright: MUFFLED * (CLEAR / MUFFLED) ** inside,
    };
  };
  return {
    wind: roof ? 0.35 : 1,
    piano: bed(PIANO, 9),
    crowd: bed(TABLES, 6),
    roof,
  };
}

/** Un bruit de passage */
export interface Cue {
  readonly name: AirName;
  readonly volume: number;
  readonly pan: number;
}

interface Sound {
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

const at = (x: number, y: number, z: number): Place => ({ x, y, z });
const SOUNDS: readonly Sound[] = [
  { name: "gust", loud: 0.8, every: [18, 36], when: "out" },
  { name: "crow", loud: 0.45, every: [40, 80], when: "out" },
  { name: "wood", loud: 0.55, every: [8, 20], when: "in" },
  {
    ...{ name: "bell", place: at(16.3, 7, -6.5), reach: 28 },
    ...{ loud: 0.8, every: [55, 100] },
  },
  {
    ...{ name: "train", place: at(-22, 2, 55), reach: 90 },
    ...{ loud: 0.65, every: [65, 120] },
  },
  // L'enseigne de l'épicerie : à peine, et seulement à côté
  {
    ...{ name: "sign", place: at(-17, 3, -6.5), reach: 9 },
    ...{ loud: 0.38, every: [40, 80], when: "out" },
  },
  // La ferme, au-delà du portique
  {
    ...{ name: "horse", place: at(46, 1.5, 2), reach: 45 },
    ...{ loud: 0.75, every: [50, 95] },
  },
];
/** Jamais deux bruits plus rapprochés (s) */
const REST = 2.5;
const FAINT = 0.05;

/** Tire au sort les bruits de passage : quand, lequel et d'où */
export class Chance {
  private readonly waits: number[];
  private rest = REST;

  constructor(private readonly random: () => number) {
    // (au départ, chacun est quelque part dans son attente)
    this.waits = SOUNDS.map(({ every: [, max] }) => 2 + random() * max);
  }

  step(dt: number, ear: Ear, roof: boolean): Cue | null {
    this.rest -= dt;
    let due = -1;
    SOUNDS.forEach(({ when }, i) => {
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
    const { name, place, reach = 1, loud, every } = SOUNDS[due]!;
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
