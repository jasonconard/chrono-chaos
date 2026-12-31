import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  SphereGeometry,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { type Ray, castRay } from "../sim/ray";
import type { Block } from "../sim/room";
import { LENS, type Lamp, type Lens, lampOf, lensAt } from "../sim/watchers";
import { disposeTree } from "./dispose";
import { tintedBox } from "./tint";

type Box = Parameters<typeof tintedBox>;
const weld = (boxes: readonly Box[]) =>
  mergeGeometries(boxes.map((box) => tintedBox(...box)));

/** Elle est plus grosse que nature : on doit la voir du bout de la pièce */
const BIG = 1.6;
/** Autour de quoi tourne la tête, devant le mur (m) */
const PIVOT = 0.2;
/** Aveuglée, elle pend (rad) */
const HANG = -0.75;
const COLORS: Readonly<Record<Lamp, string>> = {
  ...{ green: "#4dff8a", orange: "#ffa02e", red: "#ff3a2a", off: "#26323a" },
};
/** Ce qu'on voit du faisceau */
const BEAM: Readonly<Record<Lamp, number>> = {
  ...{ green: 0.13, orange: 0.24, red: 0.3, off: 0 },
};

/** L'équerre, contre le mur ; elle regarde vers les z négatifs */
const MOUNT: readonly Box[] = [
  [[-0.07, 0.07], [-0.04, 0.22], [-0.03, 0], "#6d7982"],
  [[-0.022, 0.022], [0.12, 0.17], [-0.14, -0.02], "#505b63"],
  [[-0.022, 0.022], [0.05, 0.17], [-0.15, -0.1], "#505b63"],
];
/** Le boîtier, sa casquette, et l'objectif au bout */
const HEAD: readonly Box[] = [
  [[-0.06, 0.06], [-0.055, 0.055], [-0.12, 0.13], "#e6e9e4"],
  [[-0.074, 0.074], [0.055, 0.072], [-0.17, 0.14], "#77838c"],
  [[-0.0615, 0.0615], [-0.03, -0.008], [-0.06, 0.1], "#e0ad2c"],
  [[-0.045, 0.045], [-0.045, 0.045], [-0.165, -0.12], "#232b31"],
  [[-0.03, 0.03], [-0.03, 0.03], [-0.17, -0.165], "#7fc8e8"],
];

interface Rig {
  readonly head: Group;
  readonly lamp: MeshBasicMaterial;
  readonly beam: Mesh;
  readonly haze: MeshBasicMaterial;
  /** Vers où son faisceau est dessiné (rad) */
  cast: number;
  shown: Lamp | null;
  droop: number;
}

/** Le tour du faisceau, et la clarté de ses bords puis de la tache qu'il fait */
const TURN = 28;
const [RIM, POOL] = [0.35, 1.5];
/** Il s'arrête juste avant ce qu'il touche (m) */
const SHY = 0.04;

/** La pointe et le bord ; puis la tache : son milieu, un anneau, son bord */
function sheet(): BufferGeometry {
  const [edge, heart] = [1, TURN + 1];
  const [ring, rim] = [heart + 1, heart + 1 + TURN];
  const faces: number[] = [];
  for (let i = 0; i < TURN; i++) {
    const j = (i + 1) % TURN;
    faces.push(0, edge + i, edge + j, heart, ring + i, ring + j);
    faces.push(ring + i, rim + i, rim + j, ring + i, rim + j, ring + j);
  }
  const shape = new BufferGeometry();
  for (const name of ["position", "color"]) {
    const room = new Float32Array((rim + TURN) * 3);
    shape.setAttribute(name, new BufferAttribute(room, 3));
  }
  return shape.setIndex(faces);
}

const ray: Ray = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: 0 };

/** Dans le vide, ou contre ce qui l'arrête : on voit ce qu'elle voit, pas plus */
function spread(
  lens: Lens,
  blocks: readonly Block[],
  shape: BufferGeometry,
): void {
  const place = shape.getAttribute("position") as BufferAttribute;
  const light = shape.getAttribute("color") as BufferAttribute;
  lensAt(lens, ray);
  const [sin, cos] = [Math.sin(lens.yaw), Math.cos(lens.yaw)];
  const [up, flat] = [Math.sin(LENS.pitch), Math.cos(LENS.pitch)];
  place.setXYZ(0, ray.x, ray.y, ray.z);
  light.setXYZ(0, 1, 1, 1);
  const put = (at: number, wide: number, turn: number, edge = -1) => {
    const ahead = Math.cos(wide);
    const [side, rise] = [
      Math.sin(wide) * Math.cos(turn),
      Math.sin(wide) * Math.sin(turn),
    ];
    const along = ahead * flat - rise * up;
    ray.dx = -sin * along + cos * side;
    ray.dy = ahead * up + rise * flat;
    ray.dz = -cos * along - sin * side;
    const hit = castRay(ray, blocks, [], LENS.far);
    const far = (hit?.t ?? LENS.far) - SHY;
    const x = ray.x + ray.dx * far;
    const y = ray.y + ray.dy * far;
    const z = ray.z + ray.dz * far;
    place.setXYZ(at, x, y, z);
    const pool = hit ? POOL : 0;
    light.setXYZ(at, pool, pool, pool);
    if (edge >= 0) {
      place.setXYZ(edge, x, y, z);
      light.setXYZ(edge, RIM, RIM, RIM);
    }
  };
  const heart = TURN + 1;
  put(heart, 0, 0);
  for (let i = 0; i < TURN; i++) {
    const turn = (i / TURN) * 2 * Math.PI;
    put(heart + 1 + i, LENS.half * 0.55, turn);
    put(heart + 1 + TURN + i, LENS.half, turn, 1 + i);
  }
  place.needsUpdate = light.needsUpdate = true;
}

/** Les caméras de l'infiltration : leur tête, leur voyant, et le faisceau de ce qu'elles voient */
export class LensView {
  readonly root = new Group();
  private readonly rigs: readonly Rig[];

  constructor(
    private readonly lenses: readonly Lens[],
    private readonly blocks: readonly Block[],
  ) {
    const metal = new MeshLambertMaterial({ vertexColors: true });
    const [mount, body] = [weld(MOUNT), weld(HEAD)];
    const bulb = new SphereGeometry(0.026, 8, 6);
    this.rigs = lenses.map(({ spot }) => {
      const at = new Group();
      at.position.set(spot.x, spot.y, spot.z);
      at.rotation.y = spot.yaw;
      const foot = new Mesh(mount, metal);
      foot.scale.setScalar(BIG);
      const head = new Group();
      head.position.z = -PIVOT;
      head.rotation.order = "YXZ";
      const box = new Mesh(body, metal);
      box.scale.setScalar(BIG);
      const lamp = new MeshBasicMaterial({ fog: false });
      const light = new Mesh(bulb, lamp);
      light.scale.setScalar(BIG);
      light.position.set(0, 0.14, -0.02);
      const haze = new MeshBasicMaterial({
        ...{ transparent: true, depthWrite: false, fog: false },
        ...{ side: DoubleSide, blending: AdditiveBlending },
        ...{ vertexColors: true, polygonOffset: true },
        ...{ polygonOffsetFactor: -2, polygonOffsetUnits: -2 },
      });
      const beam = new Mesh(sheet(), haze);
      beam.renderOrder = 4;
      beam.frustumCulled = false;
      head.add(box, light);
      at.add(foot, head);
      this.root.add(at, beam);
      return { head, lamp, beam, haze, shown: null, droop: 0, cast: NaN };
    });
  }

  update(dt: number): void {
    this.rigs.forEach((rig, i) => {
      const lens = this.lenses[i]!;
      const { yaw, spot, blind, sees } = lens;
      const now = lampOf(lens);
      // (elle se redresse un peu avant de revoir)
      const down = blind > 0.5 ? 1 : 0;
      rig.droop += (down - rig.droop) * (1 - Math.exp(-9 * dt));
      rig.head.rotation.set(
        LENS.pitch + (HANG - LENS.pitch) * rig.droop,
        yaw - spot.yaw,
        0.35 * rig.droop,
      );
      if (now !== rig.shown) {
        rig.shown = now;
        rig.lamp.color = new Color(COLORS[now]);
        rig.haze.color = new Color(COLORS[now]);
        rig.beam.visible = now !== "off";
      }
      if (rig.cast !== yaw) {
        rig.cast = yaw;
        spread(lens, this.blocks, rig.beam.geometry);
      }
      rig.haze.opacity = BEAM[now] + (sees ? 0.06 : 0);
    });
  }

  dispose(): void {
    disposeTree(this.root);
  }
}
