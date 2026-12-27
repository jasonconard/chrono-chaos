import type { GaitId } from "../sim/gait";
import type { CharacterView } from "./character-view";
import { gaitClip } from "./gait-clip";
import { STYLES, paceOf } from "./gaits";
import { Poise } from "./poise";

/** Une façon de courir, prête pour un corps */
export interface GaitRun {
  /** L'animation de ses jambes */
  readonly name: string;
  /** Sa vitesse sans accélérer l'animation (m/s) */
  readonly pace: number;
  readonly poise: Poise;
}

/** L'apprend à ce corps ; nul si son squelette ne le permet pas */
export function learnGait(body: CharacterView, id: GaitId): GaitRun | null {
  const clip = gaitClip(body.root, id);
  const poise = Poise.of(body.root, STYLES[id]);
  if (!clip || !poise) {
    return null;
  }
  body.teach(clip);
  return { name: clip.name, pace: paceOf(STYLES[id]), poise };
}
