import {
  BufferGeometry,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  OctahedronGeometry,
  PerspectiveCamera,
  Shape,
  ShapeGeometry,
  TorusGeometry,
  Vector3,
} from "three/webgpu";
import { Drill, type Place, RACE, RANGE, SMASH, aimsOf } from "../sim/drill";
import type { Target } from "../sim/targets";
import type { World } from "../sim/world";
import { cardShape, drawCards } from "./cards";
import { disposeTree } from "./dispose";
import { edgeOf } from "./edge-arrow";

const GOLD = "#ffd23a";
const CYAN = "#35e0ff";
/** Un carton surgit d'un coup, et retombe plus vite encore (s) */
const RISE = 0.13;
const FALL = 0.16;
const LAID = -1.5;

/** Ce que montre un défi : cartons, anneaux, derniers objets, et la flèche du bord */
export class DrillView {
  readonly root = new Group();
  private readonly cards: CardsView | null;
  private readonly rings: RingsView | null;
  private readonly gems: readonly Mesh[];
  private readonly arrow = new Mesh(new ShapeGeometry(chevron()), over(GOLD));
  private readonly aims: Place[] = [];
  private readonly spot = new Vector3();
  private time = 0;

  constructor(
    private readonly world: World,
    drill: Drill,
  ) {
    const { kind } = drill.plan;
    this.cards = kind === "range" ? new CardsView(world) : null;
    this.rings = kind === "race" ? new RingsView(drill) : null;
    const gem = new OctahedronGeometry(0.09).scale(1, 1.5, 1);
    const glow = over(GOLD);
    this.gems = Array.from({ length: kind === "smash" ? SMASH.last : 0 }, () =>
      still(new Mesh(gem, glow)),
    );
    still(this.arrow).renderOrder = 9;
    this.root.add(this.arrow, ...this.gems);
    for (const view of [this.cards, this.rings]) {
      if (view) {
        this.root.add(view.root);
      }
    }
  }

  /** `ahead` : temps écoulé depuis le dernier pas de simulation (s) */
  update(dt: number, ahead: number, camera: PerspectiveCamera): void {
    this.time += dt;
    const aims = aimsOf(this.world, this.aims);
    const live = !this.world.match?.over;
    this.cards?.update(ahead);
    this.rings?.update(this.time, live);
    this.gems.forEach((gem, i) => {
      const at = aims[i];
      gem.visible = at !== undefined && live;
      if (at) {
        const lift = 0.42 + Math.sin(this.time * 5) * 0.05;
        gem.position.set(at.x, at.y + lift, at.z);
        gem.rotation.y = this.time * 3;
      }
    });
    this.point(live ? aims : [], camera);
  }

  /** La flèche, au bord de l'image, quand rien de ce qu'on cherche n'y est */
  private point(aims: readonly Place[], camera: PerspectiveCamera): void {
    const { arrow, spot } = this;
    const lift = this.gems.length > 0 ? 0 : 1.1;
    let edge: ReturnType<typeof edgeOf> = null;
    let least = Infinity;
    camera.updateMatrixWorld();
    const view = {
      tan: Math.tan((camera.fov * Math.PI) / 360) / camera.zoom,
      aspect: camera.aspect,
    };
    for (const { x, y, z } of aims) {
      camera.worldToLocal(spot.set(x, y + lift, z));
      const far = spot.length();
      const here = edgeOf(spot, view);
      if (!here) {
        edge = null;
        break;
      }
      if (far < least) {
        least = far;
        edge = here;
      }
    }
    arrow.visible = edge !== null;
    if (edge) {
      camera.localToWorld(spot.set(edge.x, edge.y, -1));
      arrow.position.copy(spot);
      camera.getWorldQuaternion(arrow.quaternion);
      arrow.rotateZ(edge.turn);
      arrow.scale.setScalar(view.tan * (0.14 + 0.02 * Math.sin(this.time * 9)));
    }
  }

  dispose(): void {
    disposeTree(this.root);
  }
}

/** Les cartons, dessinés une fois pour toutes sur une seule planche */
class CardsView {
  readonly root = new Group();
  private readonly shapes: readonly BufferGeometry[];
  private readonly boards: readonly Mesh[];

  constructor(private readonly world: World) {
    const { id } = world.room;
    // (de la couleur pure : visible de loin, même dans une ruelle la nuit)
    const paint = new MeshBasicMaterial({
      ...{
        map: drawCards(id === "hall" || id === "craft" ? "town" : id),
        alphaTest: 0.5,
      },
      ...{ side: DoubleSide, fog: false },
    });
    this.shapes = Array.from({ length: RANGE.looks + 1 }, (_, i) =>
      cardShape(i),
    );
    this.boards = world.targets.map(({ x, y, z, yaw }) => {
      const board = new Mesh(this.shapes[0], paint);
      board.rotation.order = "YXZ";
      board.rotation.y = yaw;
      board.position.set(x, y, z);
      return board;
    });
    this.root.add(...this.boards);
  }

  update(ahead: number): void {
    this.boards.forEach((board, i) => {
      const target = this.world.targets[i]!;
      const { friend, look } = target.card!;
      board.geometry = this.shapes[friend ? RANGE.looks : look]!;
      board.visible = target.up || target.since + ahead < FALL;
      board.rotation.x = tilt(target, ahead);
    });
  }
}

function tilt({ up, since }: Target, ahead: number): number {
  const t = since + ahead;
  return up
    ? LAID * Math.max(0, 1 - t / RISE) ** 2
    : LAID * Math.min(1, t / FALL) ** 2;
}

/** L'anneau à passer, vu à travers les murs, et celui d'après, plus discret */
class RingsView {
  readonly root = new Group();
  private readonly next: Group;
  private readonly after: Mesh;

  constructor(private readonly drill: Drill) {
    const { radius } = RACE;
    const thick = new TorusGeometry(radius, 0.085, 8, 40);
    const halo = new TorusGeometry(radius, 0.16, 6, 40);
    this.next = new Group().add(
      still(new Mesh(halo, over(GOLD, 0.3))),
      still(new Mesh(thick, solid(GOLD))),
    );
    this.after = still(
      new Mesh(new TorusGeometry(radius, 0.05, 6, 32), solid(CYAN, 0.55)),
    );
    this.root.add(this.next, this.after);
  }

  update(time: number, live: boolean): void {
    const { next } = this.drill;
    this.place(this.next, next, live);
    this.place(this.after, next + 1, live);
    this.next.scale.setScalar(1 + Math.sin(time * 6) * 0.04);
  }

  /** Face à celui qui arrive de l'anneau d'avant */
  private place(ring: Group | Mesh, at: number, live: boolean): void {
    const { rings, plan } = this.drill;
    const spot = rings[at];
    ring.visible = spot !== undefined && live;
    if (spot) {
      const from = rings[at - 1] ?? plan.start;
      ring.position.set(spot.x, spot.y + RACE.up, spot.z);
      ring.rotation.y = Math.atan2(from.x - spot.x, from.z - spot.z);
    }
  }
}

/** Toujours à l'écran quand elle est montrée, sans ombre */
function still<T extends Mesh>(mesh: T): T {
  mesh.castShadow = mesh.receiveShadow = mesh.frustumCulled = false;
  return mesh;
}

const solid = (color: string, opacity = 1) =>
  new MeshBasicMaterial({
    ...{ color, opacity, transparent: opacity < 1, fog: false },
  });

/** Visible à travers les murs */
const over = (color: string, opacity = 0.95) =>
  new MeshBasicMaterial({
    ...{ color, opacity, depthTest: false, depthWrite: false },
    ...{ transparent: true, fog: false, side: DoubleSide },
  });

/** Une pointe vers la droite, haute de 1 */
function chevron(): Shape {
  const shape = new Shape();
  shape.moveTo(0.5, 0);
  shape.lineTo(-0.15, 0.5);
  shape.lineTo(-0.4, 0.5);
  shape.lineTo(-0.1, 0);
  shape.lineTo(-0.4, -0.5);
  shape.lineTo(-0.15, -0.5);
  shape.closePath();
  return shape;
}
