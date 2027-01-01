import {
  BoxGeometry,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { World } from "../sim/world";
import { Turret, TurretSpot, heatOf } from "../sim/turret";

/** Personne : elle pique du nez (rad) */
const SLUMP = -0.32;

const tinted = (geometry: BufferGeometry, hex: string): BufferGeometry => {
  const { r, g, b } = new Color(hex);
  const { count } = geometry.getAttribute("position");
  const color = Array.from({ length: count }, () => [r, g, b]).flat();
  geometry.setAttribute("color", new Float32BufferAttribute(color, 3));
  geometry.deleteAttribute("uv");
  return geometry;
};

const box = (
  size: readonly [number, number, number],
  at: readonly [number, number, number],
  hex: string,
) => tinted(new BoxGeometry(...size).translate(...at), hex);

const tube = (radius: number, long: number, x: number, y: number, z: number) =>
  tinted(
    new CylinderGeometry(radius, radius, long, 8)
      .rotateX(Math.PI / 2)
      .translate(x, y, z),
    "#3a3f46",
  );

/** Le canon : il pointe vers -z, le pivot à l'origine */
const barrels = (): BufferGeometry =>
  mergeGeometries([
    ...[0, 1, 2, 3, 4, 5].map((i) => {
      const a = (i * Math.PI) / 3;
      return tube(0.035, 1.3, Math.cos(a) * 0.09, Math.sin(a) * 0.09, -0.85);
    }),
    tube(0.16, 0.1, 0, 0, -0.55),
    tube(0.15, 0.08, 0, 0, -1.4),
    box([0.34, 0.3, 0.62], [0, 0, 0], "#6f7d5a"),
    box([0.3, 0.34, 0.34], [0.32, -0.04, 0.05], "#8d6a3c"),
  ]);

/** Ce qui tourne sans se pencher : la fourche et les deux plaques du bouclier */
const yoke = (): BufferGeometry =>
  mergeGeometries([
    box([0.1, 0.5, 0.2], [-0.24, -0.1, 0], "#4b5344"),
    box([0.1, 0.5, 0.2], [0.54, -0.1, 0], "#4b5344"),
    box([0.9, 0.08, 0.3], [0.15, -0.3, 0], "#4b5344"),
    box([0.42, 0.5, 0.05], [-0.5, -0.02, -0.3], "#6f7d5a"),
    box([0.42, 0.5, 0.05], [0.8, -0.02, -0.3], "#6f7d5a"),
  ]);

/** La tourelle du bunker : elle suit le regard de son servant */
export class TurretView {
  readonly root = new Group();
  private readonly gun: Mesh<BufferGeometry, MeshLambertMaterial>;
  private readonly red = new Color("#ff3a12");

  constructor({ gun: at, yaw }: TurretSpot) {
    const make = (geometry: BufferGeometry) => {
      const mesh = new Mesh(
        geometry,
        new MeshLambertMaterial({ vertexColors: true, flatShading: true }),
      );
      mesh.castShadow = true;
      return mesh;
    };
    this.gun = make(barrels());
    this.gun.rotation.x = SLUMP;
    this.root.add(make(yoke()), this.gun);
    this.root.position.set(...at);
    this.root.rotation.y = yaw;
  }

  /** `apart` : au casque, le mien reste sur son pied au lieu d'être dans mes mains */
  update(turret: Turret | null, { me }: World, apart = false): void {
    if (!turret) {
      return;
    }
    const { by } = turret;
    if (by) {
      this.root.rotation.y = by.body.yaw;
    }
    this.gun.rotation.x = by ? by.body.pitch : SLUMP;
    // (la mienne est dans mes mains)
    this.gun.visible = apart || by !== me;
    const heat = heatOf(turret);
    this.gun.material.emissive
      .copy(this.red)
      .multiplyScalar(Math.max(0, heat - 0.5) * 0.9);
  }
}
