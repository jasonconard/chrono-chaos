import {
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  SRGBColorSpace,
  Shape,
  ShapeGeometry,
} from "three/webgpu";
import { eyeIn } from "./eye-in";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Camp } from "../sim/fighter";
import { Area, LETTERS, QUEST } from "../sim/quests";
import type { World } from "../sim/world";
import { disposeTree } from "./dispose";

const GOLD = "#ffc53a";
/** Mon camp, l'autre, personne : les couleurs du haut de l'écran */
const OURS = new Color("#35e0ff");
const THEIRS = new Color("#ff8a1a");
const NOBODY = new Color("#dfe8ee");
/** Le sablier flotte au-dessus de son porteur (m) */
const ABOVE = 2.25;
/** Un repère grossit avec la distance, pour rester lisible au loin */
const GROW = 0.055;
/** Plus près, on voit le sablier lui-même (m) */
const PLAIN = 8;

/** Ce qu'on se dispute : le sablier, ou les zones */
export class QuestView {
  readonly root = new Group();
  private readonly glass: Mesh | null = null;
  private readonly sign: Mesh | null = null;
  private readonly zones: readonly ZoneView[];
  private time = 0;

  constructor(private readonly world: World) {
    if (world.sand) {
      this.glass = new Mesh(
        hourglass(),
        new MeshLambertMaterial({ vertexColors: true, emissive: "#4a3408" }),
      );
      this.glass.castShadow = true;
      this.sign = new Mesh(new ShapeGeometry(emblem()), through(GOLD));
      this.sign.renderOrder = 6;
      this.root.add(this.glass, this.sign);
    }
    this.zones = world.areas.map((area, i) => new ZoneView(area, LETTERS[i]!));
    for (const { root } of this.zones) {
      this.root.add(root);
    }
  }

  update(dt: number, camera: Object3D): void {
    this.time += dt;
    const { sand, me, match } = this.world;
    const { glass, sign, time } = this;
    if (sand && glass && sign) {
      const { holder } = sand;
      const at = holder?.body ?? sand;
      const lift = holder ? ABOVE : 0.55 + Math.sin(time * 2.4) * 0.08;
      glass.position.set(at.x, at.y + lift, at.z);
      glass.rotation.y = time * 1.8;
      glass.scale.setScalar(holder ? 0.7 : 1);
      // (le mien me boucherait la vue ; il est annoncé en haut de l'écran)
      glass.visible = holder !== me;
      sign.visible = glass.visible && !match?.over;
      sign.position.set(at.x, at.y + lift + 0.75, at.z);
      sign.visible &&= face(sign, camera) > PLAIN;
    }
    for (const zone of this.zones) {
      zone.update(me.camp, camera, !match?.over);
    }
  }

  /** Le ralenti ne montre pas les repères */
  hide(): void {
    this.root.visible = false;
  }

  show(): void {
    this.root.visible = true;
  }

  dispose(): void {
    disposeTree(this.root);
  }
}

/** Un disque au sol, un halo tout autour, et sa lettre visible de partout */
class ZoneView {
  readonly root = new Group();
  private readonly edge: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly fill: Mesh<BufferGeometry, MeshBasicMaterial>;
  private readonly letter: Mesh<BufferGeometry, MeshBasicMaterial>;

  constructor(
    private readonly area: Area,
    name: string,
  ) {
    const { radius } = QUEST;
    const glow = (opacity: number) =>
      new MeshBasicMaterial({
        ...{ transparent: true, opacity, depthWrite: false, side: DoubleSide },
        vertexColors: true,
      });
    // Le bord au sol, et une paroi de lumière qui s'efface vers le haut
    this.edge = new Mesh(
      mergeGeometries([
        fade(flat(new RingGeometry(radius - 0.12, radius, 48)), 1),
        fade(
          new CylinderGeometry(radius, radius, 0.9, 48, 1, true).translate(
            ...([0, 0.45, 0] as const),
          ),
          0.55,
        ),
      ]),
      glow(0.9),
    );
    this.fill = new Mesh(
      fade(flat(new CircleGeometry(radius - 0.12, 40)), 1),
      glow(0.28),
    );
    this.letter = new Mesh(new PlaneGeometry(1, 1), through("#fff"));
    this.letter.material.map = stamp(name);
    this.letter.renderOrder = 5;
    this.root.add(this.edge, this.fill, this.letter);
    this.root.position.set(area.x, area.y + 0.05, area.z);
  }

  update(mine: Camp | null, camera: Object3D, lit: boolean): void {
    const { owner, taker, taken } = this.area;
    const tint = (camp: Camp | null) =>
      camp === null ? NOBODY : camp === mine ? OURS : THEIRS;
    const held = tint(owner);
    this.edge.material.color.copy(held);
    this.letter.material.color.copy(held);
    // (le disque de ceux qui la prennent grandit depuis le centre)
    this.fill.material.color.copy(taken > 0 ? tint(taker) : held);
    this.fill.scale.setScalar(taken > 0 ? Math.max(0.05, taken) : 1);
    this.fill.material.opacity = taken > 0 ? 0.6 : owner === null ? 0.1 : 0.28;
    this.letter.visible = lit;
    this.letter.position.set(0, 2.7, 0);
    face(this.letter, camera, this.area);
  }
}

function face(
  sign: Mesh,
  camera: Object3D,
  at: { x: number; y: number; z: number } = sign.position,
): number {
  const { x, y, z } = eyeIn(camera);
  const far = Math.hypot(at.x - x, at.y - y, at.z - z);
  sign.scale.setScalar(Math.max(0.6, far * GROW));
  camera.getWorldQuaternion(sign.quaternion);
  return far;
}

/** Visible à travers les murs */
const through = (color: string) =>
  new MeshBasicMaterial({
    ...{ color, depthTest: false, depthWrite: false },
    ...{ transparent: true, fog: false },
  });

const flat = (shape: BufferGeometry) => shape.rotateX(-Math.PI / 2);

/** Blanc au pied, transparent à 0,9 m : la couleur vient du camp */
function fade(shape: BufferGeometry, strength: number): BufferGeometry {
  const at = shape.getAttribute("position");
  const all: number[] = [];
  for (let i = 0; i < at.count; i++) {
    all.push(1, 1, 1, strength * Math.max(0, 1 - at.getY(i) / 0.9));
  }
  shape.setAttribute("color", new Float32BufferAttribute(all, 4));
  return shape;
}

/** Une lettre dans une plaque penchée, comme dans les menus */
function stamp(letter: string): CanvasTexture<OffscreenCanvas> {
  const canvas = new OffscreenCanvas(128, 128);
  const pen = canvas.getContext("2d")!;
  pen.beginPath();
  pen.moveTo(34, 16);
  pen.lineTo(122, 16);
  pen.lineTo(94, 112);
  pen.lineTo(6, 112);
  pen.closePath();
  pen.fillStyle = "#fff";
  pen.fill();
  pen.fillStyle = "#04101c";
  pen.font = "italic 900 84px sans-serif";
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.fillText(letter, 62, 69);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Deux triangles pointe à pointe entre deux barres : le sablier, vu de loin */
function emblem(): Shape {
  const shape = new Shape();
  shape.moveTo(-0.4, 0.55);
  shape.lineTo(0.4, 0.55);
  shape.lineTo(0.4, 0.42);
  shape.lineTo(0.06, 0);
  shape.lineTo(0.4, -0.42);
  shape.lineTo(0.4, -0.55);
  shape.lineTo(-0.4, -0.55);
  shape.lineTo(-0.4, -0.42);
  shape.lineTo(-0.06, 0);
  shape.lineTo(-0.4, 0.42);
  shape.closePath();
  return shape;
}

function paint(shape: BufferGeometry, color: string): BufferGeometry {
  const { r, g, b } = new Color(color);
  const { count } = shape.getAttribute("position");
  const all = Array.from({ length: count }, () => [r, g, b]).flat();
  shape.setAttribute("color", new Float32BufferAttribute(all, 3));
  return shape;
}

/** Cadre doré, verre pâle, sable ambré ; 0,8 m de haut, centré */
function hourglass(): BufferGeometry {
  const cone = (
    color: string,
    [top, bottom, height]: readonly [number, number, number],
    y: number,
  ) =>
    paint(
      new CylinderGeometry(top, bottom, height, 12).translate(0, y, 0),
      color,
    );
  const posts = [0, 1, 2].map((i) => {
    const turn = (i / 3) * Math.PI * 2;
    return paint(
      new CylinderGeometry(0.025, 0.025, 0.7, 6).translate(
        ...([Math.cos(turn) * 0.25, 0, Math.sin(turn) * 0.25] as const),
      ),
      "#b87a1e",
    );
  });
  return mergeGeometries([
    cone("#f2b632", [0.3, 0.3, 0.07], 0.37),
    cone("#f2b632", [0.3, 0.3, 0.07], -0.37),
    cone("#cfeef5", [0.21, 0.04, 0.32], 0.17),
    cone("#cfeef5", [0.04, 0.21, 0.32], -0.17),
    // (le sable dépasse un peu du verre, qui n'est pas transparent)
    cone("#ff9d2a", [0.13, 0.045, 0.15], 0.085),
    cone("#ff9d2a", [0.08, 0.225, 0.17], -0.25),
    ...posts,
  ]);
}
