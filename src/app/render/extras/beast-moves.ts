import { type BeastId } from "../../craft/extras";
import { isBird } from "../../craft/startle";

/** Ce que fait une bête à un instant, à partir de sa place et de sa pose de repos */
export interface Motion {
  /** Plus haut que sa place (m) */
  hop: number;
  /** Le corps : tourné, penché en avant (rad) */
  yaw: number;
  pitch: number;
  /** 1 : debout ; moins : tassée */
  squat: number;
  /** La tête : de côté, et vers le bas (rad) */
  look: number;
  nod: number;
  /** Les ailes et la queue, écartées du corps (rad) */
  wings: number;
  tail: number;
  /** Un oiseau envolé : 0 posé, 1 au plus loin */
  away: number;
}

export const still = (): Motion => ({
  ...{ hop: 0, yaw: 0, pitch: 0, squat: 1, look: 0, nod: 0 },
  ...{ wings: 0, tail: 0, away: 0 },
});

/** Ses nerfs (craft/startle.ts) : sa peur de 0 à 1, et depuis quand (s) */
export interface Mood {
  readonly fear: number;
  readonly since: number;
}

/** Le bond de surprise : sa durée (s), sa hauteur (m), puis combien elle reste tassée */
const FRIGHT = {
  poule: { time: 0.5, high: 0.35, squat: 0.68 },
  chat: { time: 0.45, high: 0.4, squat: 0.62 },
  chien: { time: 0.35, high: 0.14, squat: 0.78 },
  rat: { time: 0.32, high: 0.16, squat: 0.6 },
} as const;

const { PI, sin, max, min, floor } = Math;
/** De -1 à 1, au hasard mais toujours pareil, un nouveau nombre à chaque temps */
const pick = (beat: number, rank: number): number =>
  sin(floor(beat) * 12.9 + rank * 4.1);
/** De 0 à 1 et retour, une partie du temps */
const spell = (time: number, rate: number, rank: number, share: number) =>
  min(1, max(0, (sin(time * rate + rank * 2.3) - 1 + 2 * share) * 4));

/**
 * Le mouvement de cette bête à cet instant, écrit dans `out`. `rank` : son rang dans la
 * carte, pour que deux poules ne picorent pas ensemble.
 */
export function moveBeast(
  out: Motion,
  id: BeastId,
  time: number,
  rank: number,
  { fear, since }: Mood,
): void {
  out.hop = out.yaw = out.pitch = out.look = out.nod = 0;
  out.wings = out.tail = out.away = 0;
  // (tout le monde respire)
  out.squat = 1 + 0.012 * sin(time * 2.1 + rank);
  // Effrayée, elle oublie ce qu'elle faisait
  const calm = 1 - fear;
  switch (id) {
    case "poule": {
      const pecks = spell(time, 0.55, rank, 0.6);
      const peck = max(0, sin(time * 7 + rank * 1.7));
      out.nod = calm * pecks * (0.35 + 0.85 * peck);
      out.pitch = calm * pecks * (0.1 + 0.2 * peck);
      out.look = calm * (1 - pecks) * pick(time * 1.7 + rank * 0.6, rank) * 0.8;
      out.yaw = pick(time * 0.3 + rank * 0.37, rank) * 2.4;
      break;
    }
    case "corbeau":
    case "pigeon": {
      const pace = id === "corbeau" ? 1.1 : 1.6;
      out.look = calm * pick(time * pace + rank * 0.7, rank) * 0.95;
      out.nod = calm * 0.12 * pick(time * pace * 0.7 + rank * 0.3, rank);
      // (de temps en temps, elle se tourne un peu sur son perchoir)
      out.yaw = calm * pick(time * 0.16 + rank * 0.53, rank) * 0.45;
      break;
    }
    case "chat":
      out.look = calm * pick(time * 0.4 + rank, rank) * 0.7;
      out.tail = sin(time * (1.3 + 3 * fear) + rank * 2) * 0.45;
      break;
    case "chien": {
      const awake = max(fear, spell(time, 0.31, rank, 0.3));
      out.squat = 1 + 0.035 * sin(time * 1.7 + rank);
      out.nod = -0.32 * awake;
      out.look = calm * awake * sin(time * 0.9 + rank) * 0.5;
      break;
    }
    case "rat": {
      const sniffs = calm * spell(time, 0.8, rank, 0.55);
      out.pitch = sniffs * (-0.16 + 0.05 * sin(time * 15));
      out.yaw = pick(time * 0.45 + rank * 0.29, rank) * 0.8;
      out.tail = sin(time * 1.9 + rank) * 0.35;
      break;
    }
  }
  if (isBird({ id })) {
    out.away = fear;
    // (repliées juste avant de se poser)
    const open = min(1, fear * 8);
    out.wings = open * (0.65 + 0.8 * sin(time * 24 + rank));
    out.pitch += -0.25 * open;
    return;
  }
  const { time: long, high, squat } = FRIGHT[id as keyof typeof FRIGHT];
  const leap = since < long ? sin((PI * since) / long) : 0;
  out.hop = leap * high;
  if (id === "poule") {
    // (elle bat des ailes, puis les garde un peu ouvertes)
    out.wings = leap * (0.6 + 0.6 * sin(time * 34)) + fear * 0.12;
  }
  // (le bond d'abord : elle se tasse en retombant ; puis elle tremble)
  const down = fear * (1 - leap);
  out.squat += down * (squat - 1 + 0.015 * sin(time * 41));
}
