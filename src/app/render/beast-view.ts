import {
  BufferGeometry,
  ConeGeometry,
  Group,
  IcosahedronGeometry,
  Mesh,
  MeshBasicMaterial,
  Object3D,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { PaneSpot } from "../sim/glass";
import type { Decor } from "./decor";
import { tint } from "./tint";

/** Le bond, l'arrêt, puis le bond en arrière (s) */
const [LEAP, STAY] = [0.38, 0.55];
/** Où elle s'arrête, perchée sur l'appui : à cette distance de la vitre (m) */
const REACH = 0.25;
const SHOULDER = 0.16;

/**
 * Une bête maigre qui bondit sur l'appui de la fenêtre, gronde et repart d'où elle vient. Elle
 * ne touche personne.
 */
export class BeastView {
  readonly root = new Group();
  private pane: PaneSpot | null = null;
  private since = 0;

  /** Ses deux ailes, l'épaule à l'origine de chacune */
  private readonly wings: readonly Object3D[];

  /** `parts` : le modèle du décor ; à défaut, une silhouette */
  constructor({ beast, wing }: NonNullable<Decor["parts"]> = {}) {
    const ink = new MeshBasicMaterial({ vertexColors: true });
    this.root.add(beast ?? new Mesh(silhouette(), ink));
    this.wings = wing ? [wing, mirrored(wing)] : [];
    this.wings.forEach((one, i) => {
      one.position.set(i === 0 ? SHOULDER : -SHOULDER, 0.78, -0.12);
      this.root.add(one);
    });
    this.root.visible = false;
  }

  leap(pane: PaneSpot): void {
    this.pane = pane;
    this.since = 0;
    this.root.visible = true;
  }

  update(dt: number): void {
    const { pane, root } = this;
    if (!pane) {
      return;
    }
    this.since += dt;
    const back = this.since - LEAP - STAY;
    if (back > LEAP) {
      this.pane = null;
      root.visible = false;
      return;
    }
    // (de 0 dehors à 1 dans la pièce)
    const k = back > 0 ? 1 - back / LEAP : Math.min(1, this.since / LEAP);
    const { x, y, z, along, high, haunt = 1 } = pane;
    const out = haunt * (k * (REACH + 1.8) - 1.8);
    const foot = y - high / 2;
    const arc = foot * k + Math.sin(k * Math.PI) * 0.35;
    root.position.set(
      x + (along === "x" ? 0 : out),
      arc,
      z + (along === "x" ? out : 0),
    );
    // (elle repart en se retournant)
    const face =
      along === "x" ? (haunt > 0 ? 0 : Math.PI) : haunt * (Math.PI / 2);
    root.rotation.set(
      k < 1 ? -0.35 * Math.cos(k * Math.PI) : 0,
      face + (back > 0 ? Math.PI : 0),
      0,
    );
    const breath = k === 1 ? 1 + Math.sin(this.since * 34) * 0.03 : 1;
    root.scale.set(1, breath, k < 1 ? 1.15 : 1);
    // (en vol elle bat des ailes ; perchée, elle les ouvre toutes grandes)
    const flap = k < 1 ? Math.sin(this.since * 42) * 0.7 : 0.35;
    const [right, left] = this.wings;
    right?.rotation.set(0, 0, flap + Math.sin(this.since * 60) * 0.06);
    left?.rotation.set(0, 0, -flap - Math.sin(this.since * 60) * 0.06);
  }
}

/** L'autre aile : la même, retournée (et ses faces avec elle) */
function mirrored({ geometry, material }: Mesh): Mesh {
  const other = geometry.clone().scale(-1, 1, 1);
  const flat = other.index ? other.toNonIndexed() : other;
  for (const { array, itemSize } of Object.values(flat.attributes)) {
    for (let v = 0; v < array.length; v += itemSize * 3) {
      for (let k = 0; k < itemSize; k++) {
        const [b, c] = [v + itemSize + k, v + itemSize * 2 + k];
        [array[b], array[c]] = [array[c]!, array[b]!];
      }
    }
  }
  flat.computeBoundingSphere();
  return new Mesh(flat, material);
}

/** Le dos rond, les pattes, la gueule et deux yeux ; elle regarde vers +z */
function silhouette(): BufferGeometry {
  const blob = (
    [w, h, d]: readonly [number, number, number],
    [x, y, z]: readonly [number, number, number],
    hex = "#141018",
  ) =>
    tint(new IcosahedronGeometry(1, 0).scale(w, h, d).translate(x, y, z), hex);
  const fang = (x: number, z: number, long: number, y: number, up = false) => {
    const cone = new ConeGeometry(0.05, long, 4).toNonIndexed();
    return tint(
      cone.rotateX(up ? 0 : Math.PI).translate(x, y, z),
      up ? "#141018" : "#d8d2c0",
    );
  };
  return mergeGeometries([
    blob([0.26, 0.28, 0.62], [0, 0.72, -0.1]),
    blob([0.3, 0.33, 0.32], [0, 0.82, 0.28], "#1c1622"),
    blob([0.19, 0.18, 0.3], [0, 0.86, 0.72], "#1c1622"),
    ...[-1, 1].flatMap((side) => [
      blob([0.08, 0.42, 0.1], [side * 0.24, 0.4, 0.42]),
      blob([0.09, 0.42, 0.12], [side * 0.24, 0.4, -0.52]),
      blob([0.035, 0.028, 0.03], [side * 0.09, 0.94, 0.95], "#ffd23a"),
      fang(side * 0.07, 0.92, 0.12, 0.73),
      fang(side * 0.12, 0.58, 0.22, 1.08, true),
    ]),
    blob([0.04, 0.04, 0.4], [0, 0.86, -0.85]),
  ]);
}
