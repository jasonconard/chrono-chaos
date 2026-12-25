import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Line2NodeMaterial,
  LineBasicNodeMaterial,
  LineSegments,
  Mesh,
  MeshBasicNodeMaterial,
} from "three/webgpu";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { LineSegments2 } from "three/addons/lines/webgpu/LineSegments2.js";
import {
  FREE_WALL,
  HALF,
  OPENINGS,
  type Rect,
  STOREY,
  type Side,
} from "../craft/blueprint";
import { LOW } from "../craft/caps";
import type { Axis } from "../craft/lattice";
import { discard } from "./dispose";

/** Une salle dans la maquette : ses cases, son étage, sa hauteur en étages */
export type Volume = Rect & { readonly level: number; readonly tall: number };

/** Ce qu'on s'apprête à poser */
export interface Ghost {
  readonly rects: readonly Volume[];
  /** Vert si ça se pose, rouge sinon */
  readonly ok: boolean;
  /** Les passages qui s'ouvriront : là où commence chaque ouverture de 2 cases */
  readonly doors: readonly {
    readonly level: number;
    readonly axis: Axis;
    readonly i: number;
    readonly j: number;
  }[];
}

/** La boîte d'un objet : ses quatre coins au sol, et sa hauteur (m) */
export interface Outline {
  readonly floor: readonly (readonly [x: number, z: number])[];
  readonly low: number;
  readonly high: number;
}

/** Les objets qu'on tient ou qu'on a choisis */
export interface Carried {
  readonly outlines: readonly Outline[];
  /** Vrai : ça se pose ; faux : non ; nul : déjà posé, et choisi */
  readonly ok: boolean | null;
  /** Le mur qui l'attire */
  readonly guide: {
    readonly from: { readonly x: number; readonly z: number };
    readonly to: { readonly x: number; readonly z: number };
    readonly level: number;
  } | null;
}

/** Les couleurs des maquettes (design/mobile-arcade-fps.pen, écrans 1 à 3) */
const INK = {
  ...{ yes: "#5dff9b", no: "#ff5a5a", door: "#ffd42a" },
  ...{ chosen: "#35e0ff", grid: "#eafaff" },
} as const;
/** Au ras du sol, sans se confondre avec lui (m) */
const LIFT = 0.03;
/** La grille déborde d'autant autour de ce qu'on pose (cases) */
const AROUND = 2;

type Point = readonly [x: number, y: number, z: number];
type Quad = readonly [Point, Point, Point, Point];
type Polygon = readonly Point[];

const floorOf = ({ x, z, w, d, level }: Volume, up = 0): Quad => {
  const y = level * STOREY + LIFT + up;
  return [
    [x, y, z],
    [x + w, y, z],
    [x + w, y, z + d],
    [x, y, z + d],
  ];
};
const loop = (shape: Polygon): Point[] =>
  shape.flatMap((point, k) => [point, shape[(k + 1) % shape.length]!]);
/** Les douze arêtes d'une salle */
function edgesOf(volume: Volume): Point[] {
  const low = floorOf(volume);
  const high = floorOf(volume, (volume.tall - 1) * STOREY + FREE_WALL);
  return [
    ...[...loop(low), ...loop(high)],
    ...low.flatMap((point, k) => [point, high[k]!]),
  ];
}

/** Un rectangle debout sur une ligne de la grille */
function upright(
  { axis, i, j, level }: Ghost["doors"][number],
  [from, to]: readonly [number, number],
  top: number,
): Quad {
  const [low, high] = [level * STOREY + LIFT, level * STOREY + top];
  const at = (k: number, y: number): Point =>
    axis === "x" ? [i + k, y, j] : [i, y, j + k];
  return [at(from, low), at(to, low), at(to, high), at(from, high)];
}

/**
 * Ce qu'on dessine par-dessus la maquette : la salle à poser et ses passages, la salle
 * choisie et son côté. Toujours visible, même derrière un mur.
 */
export class Marks {
  readonly root = new Group();
  private readonly ghosts = new Group();
  private readonly choice = new Group();
  private readonly held = new Group();

  constructor() {
    this.root.add(this.choice, this.ghosts, this.held);
  }

  carried(carried: Carried | null): void {
    clear(this.held);
    if (!carried) {
      return;
    }
    const { outlines, ok, guide } = carried;
    const ink = ok === null ? INK.chosen : ok ? INK.yes : INK.no;
    const floors = outlines.map(({ floor, low }) => ring(floor, low + LIFT));
    this.held.add(
      fill(floors, ink, 0.25),
      lines(outlines.flatMap(boxOf), ink, 2.5),
    );
    if (guide) {
      const y = guide.level * STOREY + LIFT;
      const [a, b] = [guide.from, guide.to];
      this.held.add(
        lines(
          [
            [a.x, y, a.z],
            [b.x, y, b.z],
          ],
          ...([INK.door, 4] as const),
        ),
      );
    }
  }

  ghost(ghost: Ghost | null): void {
    clear(this.ghosts);
    if (!ghost) {
      return;
    }
    const { rects, ok, doors } = ghost;
    const ink = ok ? INK.yes : INK.no;
    const quads = doors.map((door) =>
      upright(door, [HALF, 2 - HALF], OPENINGS.door.high),
    );
    this.ghosts.add(
      grid(rects.flatMap(gridOf)),
      fill(
        rects.map((rect) => floorOf(rect)),
        ink,
        0.2,
      ),
      lines(rects.flatMap(edgesOf), ink, 2.5),
      fill(quads, INK.door, 0.5),
      lines(quads.flatMap(loop), INK.door, 2),
    );
  }

  picked(rect: Volume | null, side?: Side): void {
    clear(this.choice);
    if (!rect) {
      return;
    }
    const floor = floorOf(rect);
    this.choice.add(
      fill([floor], INK.chosen, 0.08),
      lines(loop(floor), INK.chosen, 2.5),
    );
    if (side) {
      const { x, z, w, d, level } = rect;
      const along = side === "n" || side === "s";
      const wall = upright(
        {
          ...{ level, axis: along ? "x" : "z" },
          ...{ i: side === "e" ? x + w : x, j: side === "s" ? z + d : z },
        },
        [0, along ? w : d],
        LOW,
      );
      this.choice.add(
        fill([wall], INK.door, 0.35),
        lines(loop(wall), INK.door, 2.5),
      );
    }
  }

  dispose(): void {
    clear(this.ghosts);
    clear(this.choice);
    clear(this.held);
  }
}

const ring = (floor: Outline["floor"], y: number): Polygon =>
  floor.map(([x, z]) => [x, y, z] as const);

/** Les douze arêtes de sa boîte */
function boxOf({ floor, low, high }: Outline): Point[] {
  const [under, over] = [ring(floor, low + LIFT), ring(floor, high)];
  return [
    ...[...loop(under), ...loop(over)],
    ...under.flatMap((point, k) => [point, over[k]!]),
  ];
}

/** La grille de 1 m autour de la salle à poser */
function gridOf({ x, z, w, d, level }: Volume): Point[] {
  const y = level * STOREY + LIFT;
  const [x0, x1] = [x - AROUND, x + w + AROUND];
  const [z0, z1] = [z - AROUND, z + d + AROUND];
  const points: Point[] = [];
  for (let i = x0; i <= x1; i++) {
    points.push([i, y, z0], [i, y, z1]);
  }
  for (let j = z0; j <= z1; j++) {
    points.push([x0, y, j], [x1, y, j]);
  }
  return points;
}

/**
 * Des traits d'une épaisseur constante à l'écran (pixels). Opaques : transparents, three
 * recopierait toute l'image à chaque fois pour les mélanger.
 */
function lines(
  points: readonly Point[],
  color: string,
  linewidth: number,
): Mesh {
  const material = new Line2NodeMaterial({
    ...{ color, linewidth, depthTest: false, depthWrite: false },
  });
  const geometry = new LineSegmentsGeometry();
  if (points.length > 0) {
    geometry.setPositions(points.flat());
  }
  return over(new LineSegments2(geometry, material), points.length > 0);
}

/** La grille, en traits d'un pixel */
function grid(points: readonly Point[]): LineSegments {
  const material = new LineBasicNodeMaterial({
    ...{ color: INK.grid, opacity: 0.4 },
    ...{ transparent: true, depthTest: false, depthWrite: false },
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(points.flat(), 3),
  );
  return over(new LineSegments(geometry, material), points.length > 0);
}

function fill(
  shapes: readonly Polygon[],
  color: string,
  opacity: number,
): Mesh {
  const material = new MeshBasicNodeMaterial({
    ...{ color, opacity, side: DoubleSide },
    ...{ transparent: true, depthTest: false, depthWrite: false },
  });
  const geometry = new BufferGeometry();
  // (en éventail depuis le premier point : elles sont toutes bombées)
  const corners = shapes.flatMap((shape) =>
    shape.slice(2).flatMap((point, k) => [shape[0]!, shape[k + 1]!, point]),
  );
  geometry.setAttribute(
    "position",
    new Float32BufferAttribute(corners.flat(), 3),
  );
  return over(new Mesh(geometry, material), shapes.length > 0);
}

/** Dans l'ordre où on l'ajoute, après toute la maquette */
let order = 1;
function over<T extends Mesh | LineSegments>(mesh: T, visible: boolean): T {
  mesh.renderOrder = order++;
  mesh.frustumCulled = false;
  mesh.visible = visible;
  return mesh;
}

function clear(group: Group): void {
  for (const child of [...group.children] as Mesh[]) {
    discard(child);
    (child.material as MeshBasicNodeMaterial).dispose();
  }
}
