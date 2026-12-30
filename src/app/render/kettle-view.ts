import {
  Color,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicNodeMaterial,
  type Object3D,
  PlaneGeometry,
  Quaternion,
  Vector3,
} from "three/webgpu";
import { positionWorld, step, time, uniform, uv, vec3 } from "three/tsl";
import { KETTLE, type Kettle, type KettleSpot, frontOf } from "../sim/kettle";
import { createRng } from "../sim/rng";
import { additive, vapour } from "./neon";

/** Des bouffées : le jet, la gerbe au sol, puis ce qui traîne derrière */
const PUFFS = 190;
/** Une bouffée met ce temps à tomber du bec, puis à s'effacer (s) */
const [FALL, LINGER] = [0.38, 1.3];
/** Ses cinq voyants, sur le bandeau : ils se rallument pendant qu'il se repose */
const LAMPS = 5;
/** Les deux yeux : écart au milieu (m) */
const APART = 1.12;

interface Puff {
  readonly from: Vector3;
  readonly to: Vector3;
  age: number;
  spin: number;
}

/**
 * La pieuvre-bouilloire (design/karaoke/street.py, `octopus`) : elle respire, elle tremble et
 * ses yeux s'allument quand on la réveille ; la chaussée s'éclaire là où la vapeur va passer.
 */
export class KettleView {
  readonly root = new Group();
  private readonly body = new Group();
  private readonly glow: InstancedMesh;
  private readonly fog: InstancedMesh;
  private readonly band: Mesh;
  private readonly puffs: Puff[] = [];
  private readonly rng = createRng(83);
  /** La bande : sa force, et où en est le jet le long de la rue */
  private readonly alarm = uniform(0);
  private readonly front = uniform(-999);
  private readonly matrix = new Matrix4();
  private readonly size = new Vector3();
  private readonly spot = new Vector3();
  private readonly turn = new Quaternion();
  private readonly tint = new Color();
  private readonly foot: Vector3;
  private next = 0;
  private due = 0;
  private clock = 0;

  constructor(
    model: Mesh,
    private readonly at: KettleSpot,
  ) {
    const { min, max } = at.body;
    this.foot = new Vector3(
      (min[0] + max[0]) / 2,
      min[1],
      (min[2] + max[2]) / 2,
    );
    // (elle gonfle depuis son assise)
    this.body.position.copy(this.foot);
    model.position.sub(this.foot);
    this.body.add(model);

    const halo = new MeshBasicNodeMaterial(additive);
    const far = uv().sub(0.5).length().mul(2).oneMinus().max(0);
    halo.colorNode = vec3(far.mul(far).mul(1.4));
    this.glow = new InstancedMesh(new PlaneGeometry(1, 1), halo, 2 + LAMPS);
    this.fog = new InstancedMesh(new PlaneGeometry(1, 1), vapour(), PUFFS);
    for (const mesh of [this.glow, this.fog]) {
      mesh.frustumCulled = false;
      for (let i = 0; i < mesh.count; i++) {
        mesh.setColorAt(i, this.tint.setScalar(0));
      }
    }
    for (let i = 0; i < PUFFS; i++) {
      this.puffs.push({
        ...{ from: new Vector3(), to: new Vector3() },
        ...{ age: Infinity, spin: 0 },
      });
    }
    this.band = this.strip();
    this.root.add(this.body, this.glow, this.fog, this.band);
  }

  update(dt: number, kettle: Kettle | null, eye: Object3D): void {
    this.clock += dt;
    const mode = kettle?.mode ?? "ready";
    const since = kettle?.since ?? 0;
    const growl = mode === "growl" ? Math.min(1, since / 0.25) : 0;
    const blow = mode === "blow" ? 1 : 0;
    this.breathe(growl, blow, mode === "rest");
    const front = (kettle && frontOf(kettle)) ?? null;
    this.alarm.value = growl || blow;
    this.front.value = front ?? -999;
    this.band.visible = this.alarm.value > 0;
    if (front !== null) {
      this.spray(dt, front);
    }
    this.drift(dt, eye);
    this.shine(growl || blow, mode === "rest" ? since / KETTLE.rest : 1, eye);
  }

  /** La bande dangereuse : des chevrons orange, éteints là où le jet est déjà passé */
  private strip(): Mesh {
    const { min, max } = this.at.lane;
    const [long, wide] = [max[0] - min[0], max[2] - min[2]];
    const paint = new MeshBasicNodeMaterial(additive);
    const { x, z } = positionWorld;
    const middle = (min[2] + max[2]) / 2;
    const slant = x.sub(time.mul(3)).add(z.sub(middle).abs().mul(0.9));
    const bars = step(0.5, slant.mul(0.55).fract());
    const rim = step(wide / 2 - 0.18, z.sub(middle).abs());
    const beat = time.mul(14).sin().mul(0.2).add(0.8);
    const ahead = step(this.front, x);
    paint.colorNode = vec3(1, 0.32, 0.06)
      .mul(bars.mul(0.75).add(rim.mul(1.5)).add(0.12))
      .mul(beat)
      .mul(ahead)
      .mul(this.alarm);
    const flat = new PlaneGeometry(long, wide).rotateX(-Math.PI / 2);
    const mesh = new Mesh(flat, paint);
    mesh.position.set((min[0] + max[0]) / 2, min[1] + 0.03, middle);
    mesh.visible = false;
    return mesh;
  }

  private breathe(growl: number, blow: number, tired: boolean): void {
    const { body, clock, foot } = this;
    const slow = Math.sin(clock * (tired ? 1.1 : 1.8)) * (tired ? 0.02 : 0.012);
    const shake = growl * 0.05 + blow * 0.02;
    const swell = growl * 0.09 - blow * 0.05 + slow;
    body.scale.set(
      1 + swell * 0.6,
      1 + swell - (tired ? 0.05 : 0),
      1 + swell * 0.6,
    );
    body.position.set(
      foot.x + Math.sin(clock * 71) * shake,
      foot.y,
      foot.z + Math.sin(clock * 57) * shake,
    );
  }

  /** De nouvelles bouffées, du bec vers le front du jet */
  private spray(dt: number, front: number): void {
    const { spout, lane } = this.at;
    const { rng } = this;
    for (this.due += dt * 105; this.due >= 1; this.due--) {
      const puff = this.puffs[this.next]!;
      this.next = (this.next + 1) % PUFFS;
      puff.from.set(spout.x, spout.y, spout.z);
      const across = lane.min[2] + rng() * (lane.max[2] - lane.min[2]);
      puff.to.set(front + (rng() - 0.5) * 1.6, lane.min[1] + 0.35, across);
      puff.age = 0;
      puff.spin = rng() * 6;
    }
  }

  private drift(dt: number, eye: Object3D): void {
    const { matrix, spot, size, tint, fog, turn } = this;
    this.puffs.forEach((puff, i) => {
      puff.age += dt;
      const { from, to, age, spin } = puff;
      const down = Math.min(1, age / FALL);
      const after = Math.max(0, age - FALL) / LINGER;
      spot.lerpVectors(from, to, down);
      // (tendu au départ, il retombe ; au sol, elle s'étale et remonte)
      spot.y += Math.sin(down * Math.PI) * 0.9 + after * 1.7;
      spot.x += Math.sin(spin + age * 2) * after * 0.7;
      size.setScalar(after < 1 ? 0.6 + down * 1.7 + after * 2.4 : 0);
      turn.copy(eye.quaternion);
      fog.setMatrixAt(i, matrix.compose(spot, turn, size));
      const thick = (1 - Math.min(1, after)) ** 1.4 * (0.95 - down * 0.25);
      fog.setColorAt(i, tint.setRGB(1, 0.95, 0.92).multiplyScalar(thick));
    });
    fog.visible = this.puffs.some(({ age }) => age < FALL + LINGER);
    fog.instanceMatrix.needsUpdate = true;
    fog.instanceColor!.needsUpdate = true;
  }

  /** Les yeux, puis les voyants : tous verts quand elle est prête, rouges tant qu'elle se remplit */
  private shine(rage: number, full: number, eye: Object3D): void {
    const { glow, matrix, spot, size, tint, foot, at } = this;
    const put = (i: number, wide: number) => {
      size.setScalar(wide);
      glow.setMatrixAt(i, matrix.compose(spot, eye.quaternion, size));
      glow.setColorAt(i, tint);
    };
    const flash = rage * (0.8 + 0.2 * Math.sin(this.clock * 40));
    [-1, 1].forEach((side, i) => {
      spot.set(at.eye.x + side * APART, at.eye.y, at.eye.z + 0.08);
      tint.setRGB(1, 0.28, 0.08).multiplyScalar(flash * 1.6);
      put(i, rage ? 1.7 : 0);
    });
    for (let i = 0; i < LAMPS; i++) {
      const turn = (i - (LAMPS - 1) / 2) * 0.2;
      const round = (at.body.max[2] - at.body.min[2]) / 2 + 0.06;
      spot.set(
        foot.x + Math.sin(turn) * round * 1.17,
        foot.y + 1.69,
        foot.z + Math.cos(turn) * round,
      );
      const ready = !rage && full * LAMPS >= i + 1;
      tint.setRGB(ready ? 0.2 : 1, ready ? 1 : 0.12, ready ? 0.45 : 0.08);
      put(2 + i, ready ? 0.62 : 0.4);
    }
    glow.instanceMatrix.needsUpdate = true;
    glow.instanceColor!.needsUpdate = true;
  }
}
