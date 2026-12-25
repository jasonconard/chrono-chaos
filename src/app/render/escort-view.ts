import {
  BoxGeometry,
  type BufferGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  Quaternion,
  Shape,
  SphereGeometry,
  Vector3,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { eyeHeight } from "../sim/player";
import type { World } from "../sim/world";
import { Beacons } from "./beacon";
import { disposeTree } from "./dispose";

const OURS = new Color("#35e2ff");
const THEIRS = new Color("#ff6a2a");
/** Plus près, on le voit bien assez (m) */
const PLAIN = 6;
/** Tours du gyrophare par seconde */
const SPIN = 1.1;

/** Le protégé : un casque de chantier avec son gyrophare, et un bouclier à travers les murs */
export class EscortView {
  readonly root = new Group();
  private readonly sign = new Beacons(shield(), 1);
  private readonly helmet = new Group();
  private readonly lamp: Mesh;
  private time = 0;
  private readonly turn = new Quaternion();
  private readonly up = new Vector3();

  constructor(
    private readonly world: World,
    /** Sa tête, telle qu'on la voit ; nulle pour soi */
    private readonly headOf: (id: number) => Object3D | null,
  ) {
    const shell = new Mesh(
      hat(),
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 }),
    );
    this.lamp = new Mesh(
      beam(),
      new MeshBasicMaterial({ vertexColors: true, fog: false }),
    );
    this.lamp.position.y = 0.235;
    this.helmet.add(shell, this.lamp);
    this.helmet.visible = false;
    this.root.add(this.helmet, this.sign.root);
  }

  update(dt: number, camera: PerspectiveCamera): void {
    const { escort, me, match } = this.world;
    this.sign.look(camera);
    const vip = escort!.vips[escort!.camp];
    const head = vip === me ? null : this.headOf(vip.id);
    this.time += dt;
    this.helmet.visible = head !== null;
    if (head) {
      const { position, quaternion } = this.helmet;
      head.getWorldPosition(position);
      head.getWorldQuaternion(this.turn);
      // (un peu au-dessus de l'os : le sommet du crâne, chapeau compris)
      position.add(this.up.set(0, LIFT, 0).applyQuaternion(this.turn));
      quaternion.copy(this.turn);
      this.lamp.rotation.y = this.time * SPIN * Math.PI * 2;
    }
    if (vip === me || !vip.alive || match?.over) {
      this.sign.set(0, null, OURS);
      return;
    }
    const { x, z } = vip.body;
    this.sign.set(
      0,
      { x, y: eyeHeight(vip.body) + 0.95, z },
      vip.camp === me.camp ? OURS : THEIRS,
      { plain: PLAIN },
    );
  }

  dispose(): void {
    disposeTree(this.root);
  }
}

/** De l'os de la tête au bord du casque (m) */
const LIFT = 0.2;

const tinted = (geometry: BufferGeometry, color: string): BufferGeometry => {
  const { r, g, b } = new Color(color);
  const plain = geometry.index ? geometry.toNonIndexed() : geometry;
  const { count } = plain.getAttribute("position");
  const colors = Array.from({ length: count }, () => [r, g, b]).flat();
  plain.setAttribute("color", new Float32BufferAttribute(colors, 3));
  plain.deleteAttribute("uv");
  return plain;
};

/** Un casque de chantier trop grand, avec sa visière et le socle du gyrophare */
function hat(): BufferGeometry {
  const yellow = "#ffc21a";
  const dome = new SphereGeometry(0.2, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  return mergeGeometries([
    tinted(dome, yellow),
    tinted(new CylinderGeometry(0.235, 0.235, 0.022, 14), yellow),
    tinted(new BoxGeometry(0.05, 0.03, 0.34).translate(0, 0.19, 0), "#e8a800"),
    tinted(new BoxGeometry(0.2, 0.022, 0.12).translate(0, 0, 0.22), yellow),
    tinted(
      new CylinderGeometry(0.06, 0.07, 0.03, 10).translate(0, 0.21, 0),
      "#2b2f3a",
    ),
  ]);
}

/** La lampe : une moitié éblouit, l'autre non, donc elle clignote en tournant */
function beam(): BufferGeometry {
  const half = (from: number, color: string) =>
    tinted(
      new CylinderGeometry(
        0.045,
        0.05,
        0.085,
        10,
        1,
        false,
        from,
        Math.PI,
      ).translate(...([0, 0.03, 0] as const)),
      color,
    );
  return mergeGeometries([half(0, "#ff5a1f"), half(Math.PI, "#ffe9b0")]);
}

/** Un écusson */
function shield(): Shape {
  const shape = new Shape();
  shape.moveTo(0, 0.5);
  shape.lineTo(0.42, 0.34);
  shape.lineTo(0.38, -0.08);
  shape.lineTo(0, -0.5);
  shape.lineTo(-0.38, -0.08);
  shape.lineTo(-0.42, 0.34);
  shape.closePath();
  return shape;
}
