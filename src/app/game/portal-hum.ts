import type { Ear } from "../audio/heard";
import { type Works, isLive } from "../sim/works";

/** On ne l'entend plus au-delà (m) */
const REACH = 5;
/** Un étage compte autant de fois qu'un mètre à plat */
const FLOOR = 2.5;
/** Par crans : le son n'est réglé que s'il change */
const STEPS = 24;

const rounded = (value: number): number => Math.round(value * STEPS) / STEPS;

/** Le bourdonnement du téléporteur allumé le plus proche ; rien n'est alloué, à chaque image */
export class PortalHum {
  /** De 0, rien, à 1, dessus */
  level = 0;
  /** De -1, à gauche, à 1, à droite */
  pan = 0;

  listen(works: Works, ear: Ear): void {
    const { portals } = works.spec;
    let best = REACH;
    let pan = 0;
    for (let i = 0; i < portals.length; i++) {
      const { ends, by } = portals[i]!;
      if (!isLive(works, by)) {
        continue;
      }
      for (let k = 0; k < 2; k++) {
        const end = ends[k]!;
        const x = end.x - ear.x;
        const z = end.z - ear.z;
        const far = Math.hypot(x, z, (end.y - ear.y) * FLOOR);
        if (far < best) {
          best = far;
          const right = x * Math.cos(ear.yaw) - z * Math.sin(ear.yaw);
          pan = (0.8 * right) / (Math.hypot(x, z) + 1);
        }
      }
    }
    const share = 1 - best / REACH;
    this.level = rounded(share * share);
    this.pan = this.level > 0 ? rounded(pan) : 0;
  }
}
