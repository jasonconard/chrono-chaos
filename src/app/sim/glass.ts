import type { Fighter } from "./fighter";
import type { Ray } from "./ray";
import type { World, WorldEvent } from "./world";

/** Une vitre au milieu de son mur : son centre, sa largeur et sa hauteur (m) */
export interface PaneSpot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly along: "x" | "z";
  readonly wide: number;
  readonly high: number;
  /** Donne sur le vide : intacte, elle arrête les corps ; seul un tir ou un souffle la casse */
  readonly firm?: true;
  /** Un grand carreau, sans petits bois */
  readonly bare?: true;
  /**
   * Au château, des plombs ou un vitrail ; à la villa, une guillotine ou une verrière de
   * cuivre ; à Bourbon Alley, deux guillotines jumelles ou une devanture ; à la Planète K, une
   * meurtrière ou une verrière d'acier, et au vaisseau un hublot ou une verrière d'os ;
   * à Karaoké-chō, un châssis coulissant ou une vitrine
   */
  readonly look?:
    | ("lead" | "stain" | "sash" | "iron" | "hung" | "shop")
    | ("slit" | "truss" | "eye" | "ribs")
    | ("slide" | "front");
  /** Éclate au passage d'un joueur (haunt.ts) : vers où la bête bondit, en travers */
  readonly haunt?: -1 | 1;
}

/**
 * Le verre laisse passer les regards, les balles et les corps ; il éclate au premier
 * passage, et ne revient qu'à la partie suivante. Il ne change donc rien à la partie :
 * chaque appareil le casse de lui-même, et l'hôte raconte ce qu'un autre a pu manquer.
 */
export interface Pane extends PaneSpot {
  broken: boolean;
}

type Emit = (event: WorldEvent) => void;

/** Un corps casse la vitre quand son centre en est à moins que cela (m) */
const BODY_GAP = 0.3;
const TALL = 1.7;
/** On s'arrête avant une vitre qui tient (m) */
const FIRM_GAP = 0.4;

export const createPanes = (spots: readonly PaneSpot[] = []): Pane[] =>
  spots.map((spot) => ({ ...spot, broken: false }));

export const mendPanes = (panes: readonly Pane[]): void =>
  panes.forEach((pane) => (pane.broken = false));

/** `dx`, `dz` : vers où partent les éclats. Rend faux si elle l'était déjà. */
export function shatter(
  world: World,
  at: number,
  dx: number,
  dz: number,
  emit: Emit,
  by?: Fighter,
): boolean {
  const pane = world.panes[at];
  if (!pane || pane.broken) {
    return false;
  }
  pane.broken = true;
  emit({ type: "shatter", at, dx, dz, ...(by && { by }) });
  return true;
}

/** Un tir est passé par là, avant de s'arrêter à `far` mètres */
export function shootGlass(
  world: World,
  by: Fighter,
  ray: Ray,
  far: number,
  emit: Emit,
): void {
  world.panes.forEach((pane, at) => {
    if (pane.broken) {
      return;
    }
    const alongX = pane.along === "x";
    const speed = alongX ? ray.dz : ray.dx;
    const t = (alongX ? pane.z - ray.z : pane.x - ray.x) / (speed || 1e-9);
    const side = alongX
      ? ray.x + ray.dx * t - pane.x
      : ray.z + ray.dz * t - pane.z;
    const up = ray.y + ray.dy * t - pane.y;
    const inside =
      Math.abs(side) <= pane.wide / 2 && Math.abs(up) <= pane.high / 2;
    if (t >= 0 && t <= far && inside) {
      shatter(world, at, ray.dx, ray.dz, emit, by);
    }
  });
}

/** Une explosion souffle les vitres alentour */
export function blastGlass(
  world: World,
  by: Fighter,
  { x, y, z }: { x: number; y: number; z: number },
  reach: number,
  emit: Emit,
): void {
  world.panes.forEach((pane, at) => {
    const [dx, dy, dz] = [pane.x - x, pane.y - y, pane.z - z];
    const far = Math.hypot(dx, dy, dz);
    if (far <= reach) {
      shatter(world, at, dx / (far || 1), dz / (far || 1), emit, by);
    }
  });
}

/** Quelqu'un passe par la fenêtre */
export function crossGlass(world: World, emit: Emit): void {
  world.panes.forEach((pane, at) => {
    if (pane.broken || pane.firm) {
      return;
    }
    for (const one of world.fighters) {
      const { alive, body } = one;
      const [dx, dz] = [body.x - pane.x, body.z - pane.z];
      const [out, side] = pane.along === "x" ? [dz, dx] : [dx, dz];
      if (
        alive &&
        Math.abs(out) < BODY_GAP &&
        Math.abs(side) < pane.wide / 2 &&
        body.y < pane.y + pane.high / 2 &&
        body.y + TALL > pane.y - pane.high / 2
      ) {
        const far = Math.hypot(body.vx, body.vz) || 1;
        shatter(world, at, body.vx / far, body.vz / far, emit, one);
        return;
      }
    }
  });
}

/** Une vitre intacte qui donne sur le vide retient celui qui s'y appuie */
export function holdBack(
  panes: readonly Pane[],
  body: { x: number; y: number; z: number; vx: number; vz: number },
): void {
  for (const pane of panes) {
    if (!pane.firm || pane.broken) {
      continue;
    }
    const alongX = pane.along === "x";
    const out = alongX ? body.z - pane.z : body.x - pane.x;
    const side = alongX ? body.x - pane.x : body.z - pane.z;
    const close =
      Math.abs(out) < FIRM_GAP &&
      Math.abs(side) < pane.wide / 2 + 0.1 &&
      body.y < pane.y + pane.high / 2 &&
      body.y + TALL > pane.y - pane.high / 2;
    if (!close) {
      continue;
    }
    const way = out < 0 ? -1 : 1;
    const [at, speed] = alongX
      ? (["z", "vz"] as const)
      : (["x", "vx"] as const);
    body[at] = pane[at] + way * FIRM_GAP;
    body[speed] = way < 0 ? Math.min(0, body[speed]) : Math.max(0, body[speed]);
  }
}
