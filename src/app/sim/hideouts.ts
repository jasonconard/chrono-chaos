import { Cover, findCover } from "./cover";
import type { Nav } from "./nav";
import { castRay } from "./ray";
import type { Block } from "./room";

/** Une place à couvert de l'arène, et le sol où elle se trouve */
export interface Hideout {
  readonly y: number;
  readonly cover: Cover;
}

interface Point {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Deux places plus proches que cela n'en font qu'une (m) */
const APART = 0.45;
/** Trop près de l'adversaire, un abri ne sert à rien (m) */
const NEAR = 3.5;
const EYE = 1.6;

/** Toutes les places à couvert, trouvées une fois depuis les blocs */
export function findHideouts(nav: Nav, blocks: readonly Block[]): Hideout[] {
  const list: Hideout[] = [];
  nav.eachCell((cell) => {
    const p = { x: nav.x(cell), y: nav.height(cell), z: nav.z(cell) };
    // (un abri ne dépend que des blocs voisins)
    const near = blocks.filter(
      // (on ne s'abrite pas derrière une porte qui va s'ouvrir)
      ({ min, max, sweep }) =>
        !sweep &&
        p.x > min[0] - 3 &&
        p.x < max[0] + 3 &&
        p.z > min[2] - 3 &&
        p.z < max[2] + 3,
    );
    for (let turn = 0; turn < 4; turn++) {
      const cover = findCover({ ...p, yaw: (turn * Math.PI) / 2 }, near);
      const known =
        !cover ||
        list.some(
          ({ y, cover: { x, z } }) =>
            Math.abs(y - p.y) < 0.3 &&
            Math.hypot(x - cover.x, z - cover.z) < APART,
        );
      if (!known) {
        list.push({ y: p.y, cover });
      }
    }
  });
  return list;
}

/**
 * La place la plus proche qui cache de l'adversaire et d'où on peut le viser, à
 * `reach` mètres au plus.
 */
export function pickHideout(
  from: Point,
  enemy: Point,
  hideouts: readonly Hideout[],
  blocks: readonly Block[],
  reach: number,
): Hideout | null {
  let best: Hideout | null = null;
  let least = reach;
  for (const hideout of hideouts) {
    const { cover, y } = hideout;
    const gap = Math.hypot(cover.x - from.x, cover.z - from.z);
    const danger = Math.hypot(cover.x - enemy.x, cover.z - enemy.z);
    if (
      gap < least &&
      danger > NEAR &&
      Math.abs(y - from.y) < 0.5 &&
      shelters(hideout, enemy, blocks)
    ) {
      least = gap;
      best = hideout;
    }
  }
  return best;
}

/** Caché, on n'est pas vu ; en se montrant, on voit */
export function shelters(
  { cover, y }: Hideout,
  enemy: Point,
  blocks: readonly Block[],
): boolean {
  const { x, z, hide, peek, leanX, leanZ } = cover;
  return (
    !clear(enemy, x, y + hide, z, blocks) &&
    clear(enemy, x + leanX, y + peek, z + leanZ, blocks)
  );
}

function clear(
  from: Point,
  x: number,
  y: number,
  z: number,
  blocks: readonly Block[],
): boolean {
  const dx = x - from.x;
  const dy = y - from.y - EYE;
  const dz = z - from.z;
  const far = Math.hypot(dx, dy, dz) || 1;
  const ray = {
    ...{ x: from.x, y: from.y + EYE, z: from.z },
    ...{ dx: dx / far, dy: dy / far, dz: dz / far },
  };
  return !castRay(ray, blocks, [], far);
}
