import {
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicNodeMaterial,
  MeshLambertNodeMaterial,
  Object3D,
  PlaneGeometry,
  Quaternion,
  Texture,
  Vector3,
} from "three/webgpu";
import {
  attribute,
  float,
  instanceIndex,
  mix,
  positionLocal,
  step,
  texture,
  time,
  uniform,
  uv,
  vec3,
} from "three/tsl";
import type { Fighter } from "../sim/fighter";
import { PLANET } from "../sim/planet";
import { createRng } from "../sim/rng";

const UP = new Vector3(0, 1, 0);

/** Les toiles : la transparence d'un sommet dit combien il flotte */
export class Drapes {
  private readonly blow = uniform(1);

  constructor(
    readonly mesh: Mesh,
    map: Texture,
  ) {
    const material = new MeshLambertNodeMaterial({ map, flatShading: true });
    const slack = attribute<"vec4">("color", "vec4").a;
    const at = positionLocal;
    const phase = at.x.mul(1.9).add(at.y.mul(2.3)).add(at.z.mul(1.3));
    const wave = time.mul(3.1).sub(phase).sin();
    const flap = time.mul(5.3).sub(phase.mul(1.7)).sin().mul(0.4);
    const reach = slack.mul(this.blow);
    material.positionNode = at.add(
      vec3(0.16, 0.03, 0.2)
        .mul(wave.add(flap))
        .add(vec3(0.12, 0, 0.05).mul(this.blow))
        .mul(reach),
    );
    const paint = texture(map, uv()).rgb;
    material.colorNode = paint;
    // (la lumière passe à travers)
    material.emissiveNode = paint.mul(0.22);
    mesh.material = material;
    mesh.frustumCulled = false;
  }

  /** Le vent se lève avec la tempête */
  update(dt: number, storm: number): void {
    const goal = 1 + storm * 0.9;
    this.blow.value += (goal - this.blow.value) * Math.min(1, dt * 2);
  }
}

/** D'où sort la fumée, sa taille, et jusqu'où elle monte (m) */
const VENTS = [
  { x: -40.7, y: 1.9, z: 11, size: 1, rise: 9 },
  { x: -35.3, y: 2.3, z: 11.2, size: 1.1, rise: 10 },
  { x: -28.8, y: 1.3, z: 2, size: 0.35, rise: 1.7 },
] as const;
const PUFFS = 9;
/** La poussière qui rase le sable */
const DUST = 16;
const [WIDE, DEEP] = [84, 40];

/** La fumée du vaisseau et la poussière du canyon : un seul maillage */
export class Smoke {
  readonly mesh: InstancedMesh;
  /** Opacité, puis 0 pour la fumée et 1 pour la poussière */
  private readonly looks: InstancedBufferAttribute;
  private readonly matrix = new Matrix4();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();
  private readonly grains: readonly { x: number; z: number; pace: number }[];
  private time = 20;

  constructor() {
    const rng = createRng(77);
    this.grains = Array.from({ length: DUST }, () => ({
      ...{ x: rng() * WIDE, z: (rng() - 0.6) * DEEP, pace: 1.4 + rng() * 1.6 },
    }));
    const count = VENTS.length * PUFFS + DUST;
    const flat = new PlaneGeometry(1, 1);
    this.looks = new InstancedBufferAttribute(new Float32Array(count * 2), 2);
    this.looks.setUsage(DynamicDrawUsage);
    flat.setAttribute("look", this.looks);
    const material = new MeshBasicNodeMaterial({
      ...{ transparent: true, depthWrite: false },
    });
    const look = attribute<"vec2">("look", "vec2");
    // (de gros pixels, comme le reste)
    const at = uv().mul(16).floor().add(0.5).div(16);
    const far = at.sub(0.5).length().mul(2).oneMinus().max(0);
    const seed = float(instanceIndex).mul(1.7);
    const lumps = at.x.mul(9).add(seed).sin().mul(at.y.mul(8).add(seed).sin());
    const soot = vec3(0.05, 0.035, 0.03).add(at.y.mul(0.09));
    material.colorNode = mix(soot, vec3(0.86, 0.6, 0.32), look.y);
    material.opacityNode = far.mul(lumps.mul(0.4).add(0.85)).mul(look.x).min(1);
    this.mesh = new InstancedMesh(flat, material, count);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 2;
  }

  update(dt: number, eye: Object3D, storm: number): void {
    this.time += dt;
    const { mesh, matrix, spot, size, time: now, looks } = this;
    let i = 0;
    const put = (wide: number, tall: number, thick: number, dust: number) => {
      size.set(wide, tall, 1);
      mesh.setMatrixAt(i, matrix.compose(spot, eye.quaternion, size));
      looks.setXY(i++, thick, dust);
    };
    for (const { x, y, z, size: big, rise } of VENTS) {
      for (let p = 0; p < PUFFS; p++) {
        const age = (now * 0.13 + p / PUFFS) % 1;
        const lean = age * age * rise * 0.45;
        const sway = Math.sin(now * 0.6 + p * 2.1) * 0.3 * age * big;
        spot.set(x + lean + sway, y + age * rise, z + sway + lean * 0.2);
        const wide = big * (0.7 + age * 3.4);
        const thick = Math.min(1, age * 9) * (1 - age) ** 1.1 * 1.1;
        put(wide, wide, thick, 0);
      }
    }
    for (const { x, z, pace } of this.grains) {
      const along = (x + now * pace) % WIDE;
      const fade = Math.sin((along / WIDE) * Math.PI);
      const breath = 0.5 + 0.5 * Math.sin(now * 0.3 + x);
      spot.set(along - WIDE / 2, 0.45 + breath * 0.3, z);
      put(6 + pace * 2, 1.5, fade * breath * (0.2 + storm * 0.3), 1);
    }
    mesh.instanceMatrix.needsUpdate = true;
    looks.needsUpdate = true;
  }
}

/** Les grignotins : chacun reste autour de chez lui */
const HOMES = [
  ...([
    [-21, 0, 1.5],
    [17.5, 0, -1.5],
    [5.2, 0, -8.5],
    [-15, 0, 12.6],
    [24, -3, 16.6],
  ] as const),
];
const ROAM = 3.4;
/** On l'approche : il file ; de trop près, il s'enfouit (m) */
const [SHY, SCARED] = [6, 2.6];
/** Au pas, puis en fuite (m/s) */
const [STROLL, DASH] = [0.7, 3.4];

interface Critter {
  readonly home: readonly [x: number, y: number, z: number];
  x: number;
  z: number;
  yaw: number;
  speed: number;
  /** Avant de changer d'idée (s) */
  mind: number;
  /** 0 : dehors ; 1 : sous le sable */
  deep: number;
  hide: number;
}

const walls = PLANET.blocks.filter(({ rise, edge }) => !rise && !edge);
const ramps = PLANET.blocks.filter(({ rise }) => rise);
const blocked = (x: number, y: number, z: number): boolean => {
  const near = ({ min, max }: (typeof walls)[number], up: number) =>
    x > min[0] - 0.35 &&
    x < max[0] + 0.35 &&
    z > min[2] - 0.35 &&
    z < max[2] + 0.35 &&
    y + up > min[1] &&
    y + up < max[1];
  return walls.some((b) => near(b, 0.2)) || ramps.some((b) => near(b, 0.2));
};

/** Des bêtes inoffensives, qu'aucune balle ne touche : elles fuient et s'enfouissent */
export class Critters {
  readonly mesh: InstancedMesh;
  private readonly gait: InstancedBufferAttribute;
  private readonly rng = createRng(9);
  private readonly herd: readonly Critter[];
  private readonly matrix = new Matrix4();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();
  private readonly turn = new Quaternion();

  constructor({ geometry }: Mesh, map: Texture) {
    this.herd = HOMES.map((home, i) => ({
      ...{ home, x: home[0], z: home[2], yaw: i * 2, speed: 0 },
      ...{ mind: i, deep: 0, hide: 0 },
    }));
    const { length } = HOMES;
    this.gait = new InstancedBufferAttribute(new Float32Array(length), 1);
    this.gait.setUsage(DynamicDrawUsage);
    geometry.setAttribute("gait", this.gait);
    const material = new MeshLambertNodeMaterial({ map, flatShading: true });
    // (la transparence d'un sommet : quelle patte, et combien il bouge)
    const leg = attribute<"vec4">("color", "vec4").a;
    const swing = leg.mul(2).fract().mul(step(0.05, leg));
    const pace = attribute<"float">("gait", "float");
    const turn = time.mul(19).add(step(0.5, leg).mul(Math.PI));
    material.positionNode = positionLocal.add(
      vec3(0, turn.cos().max(0).mul(0.09), turn.sin().mul(0.11))
        .mul(swing)
        .mul(pace),
    );
    this.mesh = new InstancedMesh(geometry, material, length);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = this.mesh.receiveShadow = true;
  }

  update(dt: number, fighters: readonly Fighter[]): void {
    this.herd.forEach((beast, i) => {
      this.live(beast, dt, fighters);
      const { x, z, yaw, home, deep, speed } = beast;
      const hop = Math.abs(Math.sin(x * 5 + z * 5)) * 0.03 * Math.min(1, speed);
      this.spot.set(x, home[1] + hop - deep * 0.62, z);
      this.turn.setFromAxisAngle(UP, yaw);
      this.size.setScalar(1.15);
      this.matrix.compose(this.spot, this.turn, this.size);
      this.mesh.setMatrixAt(i, this.matrix);
      this.gait.setX(i, Math.min(1, speed));
    });
    this.mesh.instanceMatrix.needsUpdate = true;
    this.gait.needsUpdate = true;
  }

  private live(beast: Critter, dt: number, fighters: readonly Fighter[]): void {
    const [hx, hy, hz] = beast.home;
    let [close, dx, dz] = [Infinity, 0, 0];
    for (const { body } of fighters) {
      const [ax, az] = [beast.x - body.x, beast.z - body.z];
      const far = Math.hypot(ax, az);
      if (far < close && Math.abs(body.y - hy) < 2) {
        [close, dx, dz] = [far, ax, az];
      }
    }
    beast.hide = close < SCARED ? 2.5 : beast.hide - dt;
    const goal = beast.hide > 0 ? 1 : 0;
    beast.deep += Math.sign(goal - beast.deep) * Math.min(1, dt * 4);
    beast.deep = Math.max(0, Math.min(1, beast.deep));
    if (beast.deep > 0.3) {
      beast.speed = 0;
      return;
    }
    beast.mind -= dt;
    let want = beast.yaw;
    if (close < SHY) {
      want = Math.atan2(dx, dz);
      beast.speed = DASH;
      beast.mind = 0.8;
    } else if (beast.mind < 0) {
      // (il trottine, s'arrête, regarde ailleurs)
      beast.mind = 1 + this.rng() * 3;
      beast.speed = this.rng() < 0.55 ? STROLL : 0;
      beast.yaw += (this.rng() - 0.5) * 2.4;
      want = beast.yaw;
    }
    if (Math.hypot(beast.x - hx, beast.z - hz) > ROAM) {
      want = Math.atan2(hx - beast.x, hz - beast.z);
    }
    const bend = Math.atan2(
      Math.sin(want - beast.yaw),
      Math.cos(want - beast.yaw),
    );
    beast.yaw += bend * Math.min(1, dt * 7);
    const x = beast.x + Math.sin(beast.yaw) * beast.speed * dt;
    const z = beast.z + Math.cos(beast.yaw) * beast.speed * dt;
    if (blocked(x, hy, z)) {
      beast.yaw += 1.9;
    } else {
      [beast.x, beast.z] = [x, z];
    }
  }
}

/** Les raies des vents : loin, haut, en cercles lents */
const FLOCK = 7;

export class Gliders {
  readonly mesh: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();
  private readonly turn = new Quaternion();
  private time = 0;

  constructor({ geometry }: Mesh, map: Texture) {
    const material = new MeshLambertNodeMaterial({ map, flatShading: true });
    const span = attribute<"vec4">("color", "vec4").a;
    const beat = time.mul(1.5).add(float(instanceIndex).mul(1.3));
    const lift = beat.sin().mul(span).mul(span).mul(1.1);
    material.positionNode = positionLocal.add(vec3(0, lift, 0));
    this.mesh = new InstancedMesh(geometry, material, FLOCK);
    this.mesh.frustumCulled = false;
  }

  update(dt: number): void {
    this.time += dt;
    for (let i = 0; i < FLOCK; i++) {
      const wide = 30 + i * 5;
      const a = this.time * (0.05 + (i % 3) * 0.008) + i * 0.75;
      this.spot.set(
        Math.cos(a) * wide * 1.2 - 8,
        20 + i * 1.9 + Math.sin(this.time * 0.2 + i) * 2,
        Math.sin(a) * wide - 18,
      );
      this.turn.setFromAxisAngle(UP, -a);
      this.size.setScalar(1.1 + (i % 3) * 0.35);
      this.matrix.compose(this.spot, this.turn, this.size);
      this.mesh.setMatrixAt(i, this.matrix);
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
