import {
  AdditiveBlending,
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  type Mesh,
  MeshBasicNodeMaterial,
  type Object3D,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three/webgpu";
import { float, positionWorld, uv, vec3 } from "three/tsl";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { castRay } from "../sim/ray";
import type { Block } from "../sim/room";
import { blockGeometry } from "./room-view";
import { shadowOnly } from "./shadow-only";

/** Une lampe ou un néon d'un quartier de nuit, qui a son halo et son reflet au sol */
export interface Lamp {
  readonly at: readonly [x: number, y: number, z: number];
  readonly size: number;
  readonly tint: string;
  /** Elle grésille avec l'enseigne */
  readonly hums?: boolean;
}

/** Ce que la bascule d'un quartier change à une lampe */
export interface Fate {
  /** Ce qu'il lui reste de courant (0 à 1) */
  glare(lamp: Lamp): number;
  /** De sa couleur (0) au rouge (1) */
  red(lamp: Lamp): number;
}
const RED = new Color("#ff2a1c");

const PUFFS = 6;
/** Un reflet se cherche sur le sol jusqu'à cette distance de sa lampe (m) */
const [NEAR, REACH] = [1, 42];

/** Les ombres viennent des blocs : vingt fois moins de triangles que le décor */
export function shade(blocks: readonly Block[]): Mesh {
  const solid = blocks.filter(({ open, edge }) => !open && !edge);
  const boxes = solid.map((block) => blockGeometry(block));
  const mesh = shadowOnly(mergeGeometries(boxes));
  boxes.forEach((box) => box.dispose());
  return mesh;
}

export const additive = {
  ...{ blending: AdditiveBlending, transparent: true },
  ...{ depthWrite: false, fog: false },
} as const;

/** Ce qu'on sait du reflet d'une lampe sur le sol, revu quelques fois par seconde */
interface Gleam {
  readonly light: Lamp;
  readonly tint: Color;
  /** Rien ne le cache, et où il en est (0 à 1) */
  seen: boolean;
  strength: number;
}

/**
 * La houle d'un sol mouillé, de -1 à 1. Des vagues de biais, tordues par d'autres :
 * deux vagues droites multipliées dessineraient un damier.
 */
export function swell() {
  const { x, z } = positionWorld;
  const twist = z.mul(2.7).sub(x.mul(1.6)).sin().mul(2.1);
  const bend = x.mul(1.9).add(z.mul(0.8)).sin().mul(2.6);
  const broad = x.mul(3.1).add(z.mul(4.3)).add(twist).sin();
  const fine = z.mul(7.9).sub(x.mul(4.7)).add(bend).add(broad).sin();
  return broad.mul(0.55).add(fine.mul(0.45));
}

/** Les halos des lampes, et leurs reflets couchés vers nous : deux draw calls */
export class Glows {
  readonly root = new Group();
  private readonly halos: InstancedMesh;
  private readonly streaks: InstancedMesh;
  private readonly gleams: readonly Gleam[];
  private readonly matrix = new Matrix4();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();
  private readonly turn = new Quaternion();
  private readonly tint = new Color();
  private readonly up = new Vector3(0, 1, 0);
  private next = 0;

  constructor(
    lights: readonly Lamp[],
    private readonly blocks: readonly Block[],
    /** La hauteur du sol à cet endroit */
    private readonly floorAt: (x: number, z: number) => number,
  ) {
    this.gleams = lights.map((light) => ({
      ...{ light, tint: new Color(light.tint) },
      ...{ seen: false, strength: 0 },
    }));
    const halo = new MeshBasicNodeMaterial(additive);
    const at = uv();
    const far = at.sub(0.5).length().mul(2).oneMinus().max(0);
    halo.colorNode = vec3(far.mul(far).mul(0.55));
    const streak = new MeshBasicNodeMaterial(additive);
    // (large au milieu, brouillé par l'eau)
    const side = at.x.sub(0.5).abs().mul(2).oneMinus();
    const along = at.y.mul(Math.PI).sin();
    streak.colorNode = vec3(
      side.mul(side).mul(along).mul(swell().mul(0.24).add(0.62)),
    );
    const flat = new PlaneGeometry(1, 1);
    const lying = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.halos = new InstancedMesh(flat, halo, lights.length);
    this.streaks = new InstancedMesh(lying, streak, lights.length);
    for (const mesh of [this.halos, this.streaks]) {
      mesh.frustumCulled = false;
      this.gleams.forEach(({ tint }, i) => mesh.setColorAt(i, tint));
      this.root.add(mesh);
    }
  }

  update(dt: number, eye: Object3D, hum: number, fate?: Fate): void {
    const { x, y, z } = eye.position;
    // (trois lampes par image : tout est revu en un quart de seconde)
    for (let i = 0; i < 3; i++) {
      this.next = (this.next + 1) % this.gleams.length;
      this.look(this.gleams[this.next]!, x, y, z);
    }
    const { matrix, spot, size, turn, tint, up } = this;
    this.gleams.forEach((gleam, i) => {
      const { light, seen } = gleam;
      const [lx, ly, lz] = light.at;
      const glare = (light.hums ? hum : 1) * (fate?.glare(light) ?? 1);
      const red = fate?.red(light) ?? 0;
      spot.set(lx, ly, lz);
      size.setScalar(light.size * 1.6);
      matrix.compose(spot, eye.quaternion, size);
      this.halos.setMatrixAt(i, matrix);
      tint.lerpColors(gleam.tint, RED, red).multiplyScalar(glare);
      this.halos.setColorAt(i, tint);
      const goal = seen ? 1 : 0;
      gleam.strength += (goal - gleam.strength) * Math.min(1, dt * 6);
      const { from, to, floor, far } = this.mirror(light, x, y, z);
      const reach = Math.max(0, 1 - far / REACH);
      const force = gleam.strength * reach * glare * light.size * 0.55;
      const [dx, dz] = [(x - lx) / (far || 1), (z - lz) / (far || 1)];
      const middle = (from + to) / 2;
      spot.set(lx + dx * middle, floor + 0.016, lz + dz * middle);
      turn.setFromAxisAngle(up, Math.atan2(dx, dz));
      size.set(0.5 + light.size * 0.4, 1, force > 0.01 ? to - from : 0);
      matrix.compose(spot, turn, size);
      this.streaks.setMatrixAt(i, matrix);
      tint.lerpColors(gleam.tint, RED, red).multiplyScalar(force);
      this.streaks.setColorAt(i, tint);
    });
    for (const mesh of [this.halos, this.streaks]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  /** Le reflet se voit : il est dehors, et ni lui ni sa lampe ne sont cachés */
  private look(gleam: Gleam, x: number, y: number, z: number): void {
    const [lx, ly, lz] = gleam.light.at;
    const { at, floor, far } = this.mirror(gleam.light, x, y, z);
    gleam.seen = false;
    if (far < NEAR || far > REACH || y < floor + 0.4) {
      return;
    }
    const [mx, mz] = [lx + ((x - lx) / far) * at, lz + ((z - lz) / far) * at];
    const free = (tx: number, ty: number, tz: number, short: number) => {
      const from = { x: mx, y: floor + 0.05, z: mz };
      const [dx, dy, dz] = [tx - from.x, ty - from.y, tz - from.z];
      const long = Math.hypot(dx, dy, dz);
      const ray = {
        ...{ ...from, dx: dx / long, dy: dy / long, dz: dz / long },
      };
      return !castRay(ray, this.blocks, [], Math.max(0.1, long - short));
    };
    gleam.seen =
      free(mx, floor + 8, mz, 0) && free(x, y, z, 0.3) && free(lx, ly, lz, 0.6);
  }

  /** Où tombe le reflet d'une lampe, sur la ligne qui va d'elle à l'œil */
  private mirror({ at: [lx, ly, lz] }: Lamp, x: number, y: number, z: number) {
    const far = Math.hypot(x - lx, z - lz);
    const floor = this.floorAt((x + lx) / 2, (z + lz) / 2);
    const [lamp, eye] = [ly - floor, Math.max(0.3, y - floor)];
    const at = (far * lamp) / (lamp + eye);
    const from = Math.max(0.2, at - 0.6 - far * 0.17);
    const to = Math.min(far - 0.3, at + 0.6 + far * 0.13);
    return { far, floor, at, from, to: Math.max(from, to) };
  }
}

/** Une bouffée de vapeur, ronde et cabossée */
export function vapour(): MeshBasicNodeMaterial {
  const fog = new MeshBasicNodeMaterial(additive);
  const at = uv();
  const far = at.sub(0.5).length().mul(2).oneMinus().max(0);
  const lumps = at.x.mul(9).sin().mul(at.y.mul(8).add(1).sin());
  fog.colorNode = vec3(far.mul(lumps.mul(0.35).add(0.75)).mul(float(0.5)));
  return fog;
}

/** La vapeur des plaques d'égout : de grosses bouffées qui montent et s'effacent */
export class Steam {
  readonly mesh: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();
  private readonly tint = new Color();
  private time = 0;

  constructor(private readonly vents: readonly (readonly number[])[]) {
    const count = vents.length * PUFFS;
    this.mesh = new InstancedMesh(new PlaneGeometry(1, 1), vapour(), count);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      this.mesh.setColorAt(i, this.tint);
    }
  }

  update(dt: number, eye: Object3D): void {
    this.time += dt;
    const { mesh, matrix, spot, size, tint, time } = this;
    this.vents.forEach((vent, v) => {
      const [x, y, z] = vent as [number, number, number];
      for (let p = 0; p < PUFFS; p++) {
        const i = v * PUFFS + p;
        const age = (time * 0.22 + p / PUFFS + v * 0.37) % 1;
        const sway = Math.sin(time * 0.7 + i) * 0.25 * age;
        spot.set(x + sway + age * 0.5, y + 0.1 + age * 2.6, z + sway * 0.6);
        size.setScalar(0.5 + age * 1.7);
        mesh.setMatrixAt(i, matrix.compose(spot, eye.quaternion, size));
        const thick = Math.min(1, age * 5) * (1 - age) ** 1.5 * 0.42;
        mesh.setColorAt(i, tint.setRGB(0.75, 0.8, 1).multiplyScalar(thick));
      }
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
  }
}
