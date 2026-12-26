import { castRay } from "../sim/ray";
import { type Block, type Spot, facing } from "../sim/room";

/** Les yeux (m), et jusqu'où l'on veut voir : plus loin ne compte pas */
const EYES = 1.5;
const FAR = 14;
/** On essaie tout autour, du centre de la carte vers le dos */
const STEPS = 8;
/** Se détourner du centre coûte (m de vue, par demi-tour) */
const DETOUR = 6;

/** Le même départ, tourné vers une vue dégagée, le plus possible vers le centre */
export function outlook(spot: Spot, blocks: readonly Block[]): Spot {
  const { x, y, z } = spot;
  const straight = facing(x, y, z).yaw;
  let best = { yaw: straight, worth: -Infinity };
  for (let k = 0; k <= STEPS; k++) {
    for (const side of k % STEPS === 0 ? [1] : [1, -1]) {
      const yaw = straight + (side * k * Math.PI) / STEPS;
      const worth = view(spot, yaw, blocks) - (DETOUR * k) / STEPS;
      if (worth > best.worth) {
        best = { yaw, worth };
      }
    }
  }
  return { x, y, z, yaw: best.yaw };
}

/** Ce qu'on voit devant soi (m) : trois regards, pour ne pas viser une fente */
function view(
  { x, y, z }: Spot,
  yaw: number,
  blocks: readonly Block[],
): number {
  const seen = [-0.3, 0, 0.3].map((off) => {
    const [dx, dz] = [-Math.sin(yaw + off), -Math.cos(yaw + off)];
    const ray = { x, y: y + EYES, z, dx, dy: 0, dz };
    return castRay(ray, blocks, [], FAR)?.t ?? FAR;
  });
  return seen.reduce((sum, far) => sum + far, 0) / seen.length;
}
