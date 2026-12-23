import type { Block } from "../sim/room";
import { castRay } from "../sim/ray";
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
  readonly insects: number;
  readonly piano: Bed;
  readonly crowd: Bed;
  /** À l'abri d'un toit */
  readonly roof: boolean;
}

/** L'intérieur du saloon (sim/town.ts), le piano et le comptoir */
const SALOON = { min: [-13.6, 0, -14], max: [-1.6, 7, -6] } as const;
const PIANO: Place = { x: -2.4, y: 1.2, z: -12.5 };
const BAR: Place = { x: -9.5, y: 1.5, z: -9.6 };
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
    insects: roof
      ? 0.15
      : 0.45 + 0.55 * clamp((Math.abs(ear.z) - 4) / 10, 0, 1),
    piano: bed(PIANO, 9),
    crowd: bed(BAR, 6),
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
  /** Plusieurs prises : une au hasard */
  readonly names: readonly AirName[];
  /** D'où il peut venir ; nulle part : du vent, de tous côtés */
  readonly places?: readonly Place[];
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
  { names: ["gust"], loud: 0.8, every: [14, 30], when: "out" },
  {
    names: ["sign1", "sign2"],
    // Saloon, banque, hôtel, shérif, barbier
    places: [
      ...[at(-7.6, 4, -5.8), at(5.8, 4, -6), at(18.7, 3.2, 6)],
      ...[at(-3.4, 4.4, 6.3), at(28.5, 4, -6)],
    ],
    ...{ reach: 9, loud: 0.7, every: [9, 22] },
  },
  { names: ["wood"], loud: 0.55, every: [8, 20], when: "in" },
  {
    ...{ names: ["horse"], places: [at(-15.8, 1.5, 11)] },
    ...{ reach: 14, loud: 0.8, every: [35, 70] },
  },
  {
    names: ["crow"],
    places: [at(16.3, 9, -9), at(30.7, 7, 13.7), at(-16, 8, 10.5)],
    ...{ reach: 18, loud: 0.6, every: [22, 50] },
  },
  {
    names: ["coyote"],
    places: [at(-70, 0, -60), at(80, 0, -50), at(60, 0, 80)],
    ...{ reach: 130, loud: 0.55, every: [55, 110] },
  },
  {
    ...{ names: ["bell"], places: [at(16.3, 7, -6.5)] },
    ...{ reach: 28, loud: 0.8, every: [70, 120] },
  },
  {
    ...{ names: ["train"], places: [at(-22, 2, 55)] },
    ...{ reach: 90, loud: 0.65, every: [80, 140] },
  },
];
/** Jamais deux bruits plus rapprochés (s) */
const REST = 2.5;
const FAINT = 0.05;

/** Tire au sort les bruits de passage : quand, lequel et d'où */
export class Chance {
  private readonly waits: number[];
  private rest = REST;
  private last: AirName | null = null;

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
    const sound = SOUNDS[due]!;
    const [min, max] = sound.every;
    this.waits[due] = min + this.random() * (max - min);
    const names = sound.names.filter((name) => name !== this.last);
    const name = this.pick(names);
    if (!name) {
      return null;
    }
    const place = sound.places && this.pick(sound.places);
    const far = place ? gap(ear, place) / (sound.reach ?? 1) : 0;
    const volume = (sound.loud * (roof && place ? 0.6 : 1)) / (1 + far ** 2);
    if (volume <= FAINT) {
      return null;
    }
    this.rest = REST;
    this.last = name;
    const pan = place ? panOf(ear, place) : this.random() * 1.2 - 0.6;
    return { name, volume, pan };
  }

  private pick<T>(list: readonly T[]): T | undefined {
    return list[Math.floor(this.random() * list.length)];
  }
}
