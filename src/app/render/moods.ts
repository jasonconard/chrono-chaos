import type { Mood as Setting } from "../craft/blueprint";
import type { Room } from "../sim/room";

export type { Setting };
export type Hour = NonNullable<Setting["hour"]>;
export type Weather = NonNullable<Setting["weather"]>;

/** Le ciel et la lumière d'une arène */
export interface Mood {
  readonly background: string;
  readonly sky: readonly [above: string, below: string, strength: number];
  readonly sun: readonly [color: string, strength: number];
  /** D'où vient le soleil, depuis le centre */
  readonly from: readonly [x: number, y: number, z: number];
  /** Pas d'ombre portée : un soleil ne traverse pas les étages d'une tour */
  readonly flat?: true;
  /** Brume : couleur, début et fin (m) */
  readonly haze?: readonly [color: string, near: number, far: number];
}

type Moods = Readonly<Record<Exclude<Room["id"], "craft">, Mood>> & {
  /** Une carte faite de modules, heure par heure, par temps clair */
  readonly craft: Readonly<Record<Hour, Mood>>;
};

export const MOODS: Moods = {
  hall: {
    background: "#1c1420",
    sky: ["#ffe9cf", "#6b5a66", 2],
    sun: ["#ffe0b0", 2.4],
    from: [-4, 12, 6],
  },
  // Fin d'après-midi
  town: {
    background: "#f3c48a",
    sky: ["#ffe3c2", "#a8765a", 1.9],
    sun: ["#ffd699", 2.9],
    from: [-9, 14, 8],
    haze: ["#f6c994", 40, 150],
  },
  // Pleine lune
  castle: {
    background: "#1b2446",
    sky: ["#a9b8f0", "#6d5a66", 2.6],
    sun: ["#c4d4ff", 2.6],
    from: [10, 10, 8],
    haze: ["#27325c", 45, 150],
  },
  // Nuit, au soixantième étage
  tower: {
    background: "#0c1230",
    sky: ["#dfe8ff", "#8a8494", 2.4],
    sun: ["#c4d4ff", 1.4],
    from: [8, 14, 6],
    flat: true,
  },
  // Nuit après la pluie
  alley: {
    background: "#141a30",
    sky: ["#b4bfe8", "#6d5a5c", 2.3],
    sun: ["#c0ccf4", 1.8],
    from: [-8, 14, 9],
    haze: ["#1f2745", 40, 140],
  },
  // Deux soleils couchants derrière la poussière
  planet: {
    background: "#d99a54",
    sky: ["#ffdca8", "#9a6048", 2],
    sun: ["#ffc986", 2.7],
    from: [12, 12, 9],
    haze: ["#dba163", 34, 135],
  },
  // Une nuit d'orage : la lune est au nord, derrière le toit, et dans le couloir vitré
  manor: {
    background: "#10141f",
    sky: ["#a4b2dc", "#6a5a58", 2.3],
    sun: ["#b8c8f0", 1.6],
    from: [8, 13, -11],
    haze: ["#1d2436", 34, 125],
  },
  // Une nuit de néons : provisoire, assez claire pour juger les volumes
  karaoke: {
    background: "#1c1c3c",
    sky: ["#d8d4ff", "#8a7890", 2.6],
    sun: ["#ffd8ec", 1.5],
    from: [-7, 14, 8],
    haze: ["#2a2650", 45, 150],
  },
  craft: {
    // Un grand ciel bleu, le soleil presque au-dessus
    day: {
      background: "#8fc4ea",
      sky: ["#dcebff", "#c0987a", 2],
      sun: ["#fff3dc", 2.8],
      from: [-7, 15, 6],
      haze: ["#d6e2e2", 50, 170],
    },
    // Le soleil se couche, les lampes comptent
    dusk: {
      background: "#e8a06a",
      sky: ["#d8b8c0", "#8a5a48", 1.5],
      sun: ["#ffb878", 2.6],
      from: [-13, 10, 9],
      haze: ["#e0986a", 40, 150],
    },
    // Pleine lune : on y voit encore quelqu'un d'un bout à l'autre de la rue
    night: {
      background: "#1b2446",
      sky: ["#8ea2ec", "#4f4a68", 1.9],
      sun: ["#a9bfff", 2],
      from: [9, 12, 10],
      haze: ["#2c3866", 45, 150],
    },
  },
};

type Change = Omit<Mood, "from">;

/** Ce que le mauvais temps change ; le soleil, lui, reste où il est */
const WEATHERS: Readonly<
  Record<Exclude<Weather, "clear">, Readonly<Record<Hour, Change>>>
> = {
  // Des nuages bas : presque plus d'ombres, et le lointain s'efface
  rain: {
    day: {
      background: "#9aa8b2",
      sky: ["#c6d2de", "#8f7c6c", 2.1],
      sun: ["#dfe6ea", 0.9],
      haze: ["#9aa8b2", 22, 115],
    },
    dusk: {
      background: "#94798a",
      sky: ["#b9a9bb", "#75584f", 1.6],
      sun: ["#e8b48c", 0.8],
      haze: ["#94798a", 22, 115],
    },
    night: {
      background: "#1c2338",
      sky: ["#93a3d8", "#585268", 2.3],
      sun: ["#a9b8e0", 0.9],
      haze: ["#1f273e", 26, 115],
    },
  },
  // Entre deux tempêtes, la poussière reste en l'air
  sand: {
    day: {
      background: "#dfc08e",
      sky: ["#f2dfc0", "#b98a5e", 2],
      sun: ["#ffe6b4", 2.6],
      haze: ["#dcb983", 34, 135],
    },
    dusk: {
      background: "#d99a5c",
      sky: ["#e2bca4", "#8f5c44", 1.6],
      sun: ["#ffb46c", 2.4],
      haze: ["#d48f55", 34, 135],
    },
    night: {
      background: "#40353c",
      sky: ["#a8a0c4", "#64504c", 2.1],
      sun: ["#c8c4e0", 1.8],
      haze: ["#4a3e44", 34, 130],
    },
  },
};

/** Le ciel et la lumière d'une carte faite de modules ; rien de réglé : un soir clair */
export function craftMood({
  hour = "dusk",
  weather = "clear",
}: Setting = {}): Mood {
  const clear = MOODS.craft[hour];
  return weather === "clear" ? clear : { ...clear, ...WEATHERS[weather][hour] };
}

/** Combien les lampes d'une carte éclairent : la nuit, l'œil s'y habitue */
export const LAMPLIGHT: Readonly<Record<Hour, number>> = {
  ...{ day: 0.75, dusk: 1, night: 1.2 },
};

/** Les fenêtres du lointain (horizon.ts) : combien elles brillent, et leur vitre le jour */
export function windowsOf({ hour = "dusk", weather = "clear" }: Setting = {}): {
  readonly glow: number;
  readonly glass: readonly [color: string, share: number];
} {
  // (par mauvais temps, on allume plus tôt)
  const early = weather === "clear" ? 0 : 0.3;
  return {
    day: { glow: early, glass: ["#5f7f9c", 0.92 - early] as const },
    dusk: { glow: 0.85 + early, glass: ["#5a5470", 0] as const },
    night: { glow: 1.25, glass: ["#2c3866", 0] as const },
  }[hour];
}

/** La lumière de la maquette de l'éditeur (scale-model.ts) */
export interface ModelLight extends Pick<Mood, "sky" | "sun" | "from"> {
  /** Combien ses lampes ressortent */
  readonly lamps: number;
}

/** La maquette suit l'heure, mais reste un plan de travail : la nuit, on y voit bien */
export const MODEL_LIGHTS: Readonly<Record<Hour, ModelLight>> = {
  day: {
    sky: ["#eef4ff", "#c9a27c", 2.2],
    sun: ["#fff1d6", 3.4],
    from: [-5, 11, 5],
    lamps: 0.35,
  },
  dusk: {
    sky: ["#dfe2ff", "#c08a62", 1.9],
    sun: ["#ffcb8c", 3.3],
    from: [-7, 9, 6],
    lamps: 0.8,
  },
  night: {
    sky: ["#a9b9f2", "#6f6076", 2],
    sun: ["#b9caff", 1.9],
    from: [6, 10, 7],
    lamps: 1.5,
  },
};
