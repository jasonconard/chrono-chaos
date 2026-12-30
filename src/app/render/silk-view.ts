import {
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicNodeMaterial,
  type Object3D,
  Vector3,
} from "three/webgpu";
import {
  color,
  length,
  mix,
  positionLocal,
  sin,
  smoothstep,
  uniform,
} from "three/tsl";
import type { Fighter } from "../sim/fighter";
import { UP } from "../sim/surface";
import { WEAVE, plungeOf, shadeOf } from "../sim/widow";
import { disposeTree } from "./dispose";

/** L'ombre, au-dessus du sol (m) */
const LIFT = 0.03;
/** Le fil lancé reste tendu, puis se défait (s) */
const STAY = { caught: 0.75, missed: 0.3, fade: 0.35 } as const;
/** Sa grosseur (m) */
const THICK = { string: 0.022, silk: 0.03 } as const;

/** Un fil de soie, de l'origine vers z ; `fades` : il se perd dans le noir au bout */
function strand(thick: number, fades: boolean) {
  const shown = uniform(1);
  const material = new MeshBasicNodeMaterial({
    ...{ transparent: true, depthWrite: false },
  });
  const along = positionLocal.z;
  // (de petites perles brillent le long du fil)
  const pearl = smoothstep(0.75, 1, sin(along.mul(fades ? 90 : 240)));
  material.colorNode = color("#dfe6ff").mul(pearl.mul(0.9).add(0.95));
  material.opacityNode = fades
    ? shown.mul(smoothstep(1, 0.45, along)).mul(0.95)
    : shown.mul(0.95);
  const pipe = new CylinderGeometry(thick, thick, 1, 5, 1, true)
    .rotateX(Math.PI / 2)
    .translate(0, 0, 0.5);
  return { mesh: new Mesh(pipe, material), shown };
}

/** La soie d'une seule : le fil où elle pend, celui qu'elle lance, l'ombre de sa chute */
class Silk {
  readonly root: Object3D = new Group();
  private readonly string = strand(THICK.string, true);
  private readonly thrown = strand(THICK.silk, false);
  private readonly grown = uniform(0);
  private readonly shade: Mesh;
  private readonly to = new Vector3();
  private readonly from = new Vector3();
  private readonly tip = new Vector3();
  /** Depuis qu'il est lancé (s) ; celle ou celui qu'il a pris */
  private age = Infinity;
  private caught: Fighter | null = null;

  constructor(private readonly who: Fighter) {
    const size = WEAVE.drop.reach;
    const far = length(positionLocal.xz).div(size);
    const { grown } = this;
    const material = new MeshBasicNodeMaterial({
      ...{ transparent: true, depthWrite: false },
      ...{ polygonOffset: true, polygonOffsetFactor: -2 },
    });
    // (un rond noir qui s'étale, et un bord qui dit jusqu'où elle écrase)
    const body = smoothstep(grown, grown.mul(0.6), far);
    const rim = smoothstep(0.9, 0.95, far).mul(smoothstep(1, 0.97, far));
    material.colorNode = mix(color("#12060a"), color("#c3142b"), rim);
    material.opacityNode = body.mul(0.8).max(rim.mul(0.75));
    const disc = new CircleGeometry(size, 36).rotateX(-Math.PI / 2);
    this.shade = new Mesh(disc, material);
    this.shade.renderOrder = 2;
    this.root.add(this.shade, this.string.mesh, this.thrown.mesh);
    this.root.children.forEach((one) => (one.frustumCulled = false));
  }

  launch(to: Fighter["body"] | Vector3): void {
    this.to.set(to.x, to.y, to.z);
    this.age = 0;
    this.caught = null;
  }

  catch(who: Fighter): void {
    this.caught = who;
  }

  show(dt: number, warm: boolean): void {
    const { who, string, thrown, shade, from, tip } = this;
    const { body, alive } = who;
    const phase = alive ? plungeOf(who) : null;
    string.mesh.visible = warm || phase === "swing" || phase === "hang";
    if (string.mesh.visible) {
      // (il part de ses doigts, au-dessus de sa tête)
      string.mesh.position.set(body.x, body.y + 2.85, body.z);
      string.mesh.lookAt(body.x, body.y + 9, body.z);
      string.mesh.scale.set(1, 1, WEAVE.string.long + 1.5);
    }
    const under = alive ? shadeOf(who) : null;
    shade.visible = warm || under !== null;
    if (under) {
      this.grown.value = Math.max(0.12, under.grown);
      shade.position.set(under.x, under.y + LIFT, under.z);
    }
    this.age += dt;
    const { caught } = this;
    const stay = caught ? STAY.caught : STAY.missed;
    const n = body.up ?? UP;
    const [ahead, side] = [-0.4, 1.35];
    from.set(
      body.x + n.x * side - (n.y > 0.5 ? Math.sin(body.yaw) * -ahead : 0),
      body.y + n.y * side,
      body.z + n.z * side - (n.y > 0.5 ? Math.cos(body.yaw) * -ahead : 0),
    );
    if (caught) {
      this.to.set(caught.body.x, caught.body.y + 1.1, caught.body.z);
    }
    const far = from.distanceTo(this.to);
    const flight = far / WEAVE.silk.speed;
    const left = flight + stay - this.age;
    thrown.mesh.visible = warm || (alive && left > 0);
    if (thrown.mesh.visible) {
      const reach = Math.min(1, this.age / Math.max(0.01, flight));
      tip.lerpVectors(from, this.to, reach);
      thrown.mesh.position.copy(from);
      thrown.mesh.lookAt(tip);
      thrown.mesh.scale.set(1, 1, Math.max(0.01, from.distanceTo(tip)));
      thrown.shown.value = Math.min(1, left / STAY.fade);
    }
    if (warm) {
      // (dessinés au départ, trop petits pour se voir)
      this.root.children.forEach((one) => one.scale.setScalar(1e-4));
    } else {
      shade.scale.setScalar(1);
    }
  }
}

/** La soie de chaque Veuve Filandre ; nulle s'il n'y en a pas */
export class SilkView {
  readonly root: Object3D = new Group();
  private readonly silks: ReadonlyMap<Fighter, Silk>;
  private warm = 3;

  static of(fighters: readonly Fighter[]): SilkView | null {
    const all = fighters.filter(({ stunt }) => stunt?.perk === "web");
    return all.length > 0 ? new SilkView(all) : null;
  }

  private constructor(all: readonly Fighter[]) {
    this.silks = new Map(all.map((who) => [who, new Silk(who)]));
    this.silks.forEach(({ root }) => this.root.add(root));
  }

  launch(by: Fighter, to: { x: number; y: number; z: number }): void {
    this.silks.get(by)?.launch(new Vector3(to.x, to.y, to.z));
  }

  catch(by: Fighter, who: Fighter): void {
    this.silks.get(by)?.catch(who);
  }

  update(dt: number): void {
    this.warm = Math.max(0, this.warm - 1);
    this.silks.forEach((silk) => silk.show(dt, this.warm > 0));
  }

  dispose(): void {
    disposeTree(this.root);
  }
}
