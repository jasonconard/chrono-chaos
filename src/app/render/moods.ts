import type { Room } from "../sim/room";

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

export const MOODS: Record<Room["id"], Mood> = {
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
  // Une carte faite de modules : le soleil se couche, les lampes comptent (craft-view.ts)
  craft: {
    background: "#e8a06a",
    sky: ["#d8b8c0", "#8a5a48", 1.5],
    sun: ["#ffb878", 2.6],
    from: [-13, 10, 9],
    haze: ["#e0986a", 40, 150],
  },
};
