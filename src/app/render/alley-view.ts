import {
  AdditiveBlending,
  Color,
  ConeGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MeshLambertNodeMaterial,
  NearestFilter,
  Object3D,
  PlaneGeometry,
  Quaternion,
  Texture,
  Vector3,
} from "three/webgpu";
import {
  attribute,
  cameraPosition,
  color,
  float,
  mix,
  positionWorld,
  step,
  uniform,
  uv,
  vec3,
} from "three/tsl";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { ALLEY, FLOORS, LIGHTS, Light, Tone, VENTS } from "../sim/alley";
import { castRay } from "../sim/ray";
import { createRng } from "../sim/rng";
import type { World } from "../sim/world";
import type { Decor } from "./decor";
import { AlleyLife, MOVERS, type Movers } from "./alley-life";
import { gloss, glimpse } from "./alley-rooms";
import { night } from "./night";
import { blockGeometry } from "./room-view";

/** La plus forte lumière rangée dans la couleur des sommets (voir alley.py) */
const BRIGHT = 2.5;
const TONES: Record<Tone, string> = {
  ...{ warm: "#ffb060", red: "#ff4a36", blue: "#4a9cff" },
  ...{ green: "#6dff98", pink: "#ff64b4", pale: "#dcecff" },
};
/** L'enseigne de l'hôtel, qui grésille */
const SIGN = new Vector3(-1.6, 6.4, 4.3);
/** Le métro aérien passe au bout de la rue : sa voie, sa course et sa vitesse */
const RAIL = { x: 44, y: 6.3, end: 95, speed: 13, every: [16, 34] } as const;
const PUFFS = 6;
/** Un reflet se cherche sur le sol jusqu'à cette distance de sa lampe (m) */
const [NEAR, REACH] = [1, 42];

const spread = (x: number, z: number): boolean =>
  Math.abs(z) < 3 || (x > 1.5 && x < 6.5);

/**
 * Tout ce qui habille Bourbon Alley (design/alley/alley.py) : les murs et le décor en
 * six morceaux, éclairés d'avance par les réverbères et les néons ; puis les halos,
 * les reflets sur le sol mouillé, la vapeur, le métro et les projecteurs au loin.
 */
export class AlleyView implements Decor {
  readonly root = new Group();
  onNoise: Decor["onNoise"] = null;
  private readonly glows = new Glows(LIGHTS.filter(({ out }) => out));
  private readonly steam = new Steam();
  private readonly beams = new Beams();
  private readonly train = new Group();
  private readonly life: AlleyLife;
  private readonly sky = night(new Vector3(-8, 14, 9));
  private readonly rng = createRng(33);
  /** L'enseigne : 1 allumée, moins quand elle grésille */
  private readonly hum = uniform(1);
  private buzz = 3;
  /** Avant le prochain métro (s) */
  private wait = 9;
  private time = 0;

  private constructor(
    parts: readonly Mesh[],
    far: Mesh,
    train: Mesh,
    movers: Movers,
    map: Texture,
  ) {
    const lit = soaked(map, this.hum);
    for (const mesh of [...parts, far, train]) {
      mesh.material = lit;
    }
    parts.forEach((mesh) => (mesh.receiveShadow = true));
    this.life = new AlleyLife(movers, lit);
    this.train.add(train);
    this.train.position.set(RAIL.x, RAIL.y, -RAIL.end);
    this.root.add(...parts, far, this.train, shade());
    this.root.add(this.glows.root, this.steam.mesh, this.beams.mesh);
    this.root.add(this.sky, this.life.root);
  }

  static async load(url: string): Promise<AlleyView> {
    const { scene } = await new GLTFLoader().loadAsync(url);
    const part = (name: string) => {
      const mesh = scene.getObjectByName(name);
      if (!(mesh instanceof Mesh)) {
        throw new Error(`${url} : il manque ${name}`);
      }
      return mesh;
    };
    const parts = [0, 1, 2, 3, 4, 5].map((n) => part(`decor${n}`));
    const { map } = parts[0]!.material as MeshLambertMaterial;
    if (!map) {
      throw new Error(`${url} : il manque la texture`);
    }
    map.magFilter = NearestFilter;
    const movers = Object.fromEntries(
      MOVERS.map((name) => [name, part(name)]),
    ) as Movers;
    return new AlleyView(parts, part("far"), part("train"), movers, map);
  }

  update(dt: number, world: World, eye: Object3D): void {
    this.time += dt;
    this.life.update(dt, eye, world.fighters);
    // (la carte est longue : fixe, le ciel dépasserait la portée de la vue)
    this.sky.position.copy(eye.position);
    this.flicker(dt);
    this.pass(dt);
    this.glows.update(dt, eye, this.hum.value);
    this.steam.update(dt, eye);
    this.beams.update(this.time);
  }

  /** L'enseigne de l'hôtel tient quelques secondes, puis hésite */
  private flicker(dt: number): void {
    this.buzz -= dt;
    if (this.buzz < 0) {
      const off = this.hum.value > 0.5;
      this.hum.value = off ? 0.12 + this.rng() * 0.3 : 1;
      const calm = this.rng() < 0.3 ? 4 + this.rng() * 7 : 0.05;
      this.buzz = off ? 0.04 + this.rng() * 0.12 : calm + this.rng() * 0.2;
    }
  }

  private pass(dt: number): void {
    const { position } = this.train;
    this.wait -= dt;
    this.train.visible = this.wait < 0;
    if (this.wait < 0) {
      position.z += RAIL.speed * dt;
      if (position.z > RAIL.end) {
        const [least, most] = RAIL.every;
        position.z = -RAIL.end;
        this.wait = least + this.rng() * (most - least);
      }
    }
  }
}

/** Les ombres viennent des blocs : vingt fois moins de triangles que le décor */
function shade(): Mesh {
  const solid = ALLEY.blocks.filter(({ open, edge }) => !open && !edge);
  const boxes = solid.map((block) => blockGeometry(block));
  const mesh = new Mesh(
    mergeGeometries(boxes),
    new MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  boxes.forEach((box) => box.dispose());
  mesh.castShadow = true;
  return mesh;
}

/**
 * La matière du quartier : la lune d'un côté ; de l'autre, la lumière des lampes,
 * calculée d'avance dans la couleur des sommets (et l'ombre de contact dans leur
 * transparence). Les sols de la première ligne de la planche sont mouillés : plus on
 * les regarde de biais, plus ils renvoient le ciel et les néons. Les fausses fenêtres
 * montrent une pièce en profondeur (alley-rooms.ts).
 */
function soaked(
  map: Texture,
  hum: ReturnType<typeof uniform<"float">>,
): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial({ map, flatShading: true });
  const at = uv();
  const kept = attribute<"vec4">("color", "vec4");
  const seen = glimpse(map, at, kept.a).toVar();
  // (paint : ce que montre la planche ; pane : 1 sur une fausse fenêtre)
  const [paint, pane] = [seen.rgb, seen.a];
  const sign = step(positionWorld.sub(vec3(...SIGN.toArray())).length(), 3.4);
  const lamps = kept.rgb
    .mul(kept.rgb)
    .mul(BRIGHT)
    .mul(sign.mul(hum.oneMinus()).oneMinus());
  const [from, to, foot] = [512 / 1024, 832 / 1024, 64 / 2560];
  const wet = step(from, at.x).mul(step(at.x, to)).mul(step(at.y, foot));
  const pool = step(704 / 1024, at.x).mul(step(at.x, 768 / 1024));
  const { x, z } = positionWorld;
  // (des plaques plus ou moins sèches)
  const patch = x
    .mul(1.7)
    .add(z.mul(1.1).sin().mul(1.4))
    .sin()
    .mul(z.mul(2.1).add(x.mul(0.9).sin().mul(1.6)).sin())
    .mul(0.35)
    .add(0.6)
    .max(pool.mul(1.25));
  const gaze = cameraPosition.sub(positionWorld).normalize().y.abs();
  const slant = gaze.oneMinus();
  const shine = slant.mul(slant).mul(slant).mul(patch).mul(wet);
  // (derrière une vitre, ni lune ni ombre de contact : la pièce a sa lampe)
  const dull = mix(kept.a.mul(wet.mul(-0.22).add(1)), 0.03, pane);
  material.colorNode = paint.mul(dull);
  material.emissiveNode = paint
    .mul(lamps)
    .mul(1.75)
    .add(color("#3a4f8c").mul(0.34).add(lamps.mul(0.42)).mul(shine))
    .add(gloss(at).mul(pane));
  return material;
}

/** Ce qu'on sait du reflet d'une lampe sur le sol, revu quelques fois par seconde */
interface Gleam {
  readonly light: Light;
  readonly tint: Color;
  /** Rien ne le cache, et où il en est (0 à 1) */
  seen: boolean;
  strength: number;
}

const additive = {
  ...{ blending: AdditiveBlending, transparent: true },
  ...{ depthWrite: false, fog: false },
} as const;

/** Les halos des lampes, et leurs reflets couchés vers nous : deux draw calls */
class Glows {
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

  constructor(lights: readonly Light[]) {
    this.gleams = lights.map((light) => ({
      ...{ light, tint: new Color(TONES[light.tone]) },
      ...{ seen: false, strength: 0 },
    }));
    const halo = new MeshBasicNodeMaterial(additive);
    const at = uv();
    const far = at.sub(0.5).length().mul(2).oneMinus().max(0);
    halo.colorNode = vec3(far.mul(far).mul(0.55));
    const streak = new MeshBasicNodeMaterial(additive);
    // (large au milieu, haché par les pavés)
    const side = at.x.sub(0.5).abs().mul(2).oneMinus();
    const along = at.y.mul(Math.PI).sin();
    const chop = positionWorld.z
      .mul(9)
      .add(positionWorld.x.mul(7))
      .sin()
      .mul(positionWorld.x.mul(11).sub(positionWorld.z.mul(5)).sin());
    streak.colorNode = vec3(
      side.mul(side).mul(along).mul(chop.mul(0.3).add(0.62)),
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

  update(dt: number, eye: Object3D, hum: number): void {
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
      const glare = light.tone === "red" && light.size === 1.5 ? hum : 1;
      spot.set(lx, ly, lz);
      size.setScalar(light.size * 1.6);
      matrix.compose(spot, eye.quaternion, size);
      this.halos.setMatrixAt(i, matrix);
      this.halos.setColorAt(i, tint.copy(gleam.tint).multiplyScalar(glare));
      const goal = seen ? 1 : 0;
      gleam.strength += (goal - gleam.strength) * Math.min(1, dt * 6);
      const { from, to, floor, far } = mirror(light, x, y, z);
      const reach = Math.max(0, 1 - far / REACH);
      const force = gleam.strength * reach * glare * light.size * 0.55;
      const [dx, dz] = [(x - lx) / (far || 1), (z - lz) / (far || 1)];
      const middle = (from + to) / 2;
      spot.set(lx + dx * middle, floor + 0.016, lz + dz * middle);
      turn.setFromAxisAngle(up, Math.atan2(dx, dz));
      size.set(0.5 + light.size * 0.4, 1, force > 0.01 ? to - from : 0);
      matrix.compose(spot, turn, size);
      this.streaks.setMatrixAt(i, matrix);
      this.streaks.setColorAt(i, tint.copy(gleam.tint).multiplyScalar(force));
    });
    for (const mesh of [this.halos, this.streaks]) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  /** Le reflet se voit : il est dehors, et ni lui ni sa lampe ne sont cachés */
  private look(gleam: Gleam, x: number, y: number, z: number): void {
    const [lx, ly, lz] = gleam.light.at;
    const { at, floor, far } = mirror(gleam.light, x, y, z);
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
      return !castRay(ray, ALLEY.blocks, [], Math.max(0.1, long - short));
    };
    gleam.seen =
      free(mx, floor + 8, mz, 0) && free(x, y, z, 0.3) && free(lx, ly, lz, 0.6);
  }
}

/** Où tombe le reflet d'une lampe, sur la ligne qui va d'elle à l'œil */
function mirror({ at: [lx, ly, lz] }: Light, x: number, y: number, z: number) {
  const far = Math.hypot(x - lx, z - lz);
  const guess = spread((x + lx) / 2, (z + lz) / 2);
  const floor = guess ? FLOORS.road : FLOORS.street;
  const [lamp, eye] = [ly - floor, Math.max(0.3, y - floor)];
  const at = (far * lamp) / (lamp + eye);
  const from = Math.max(0.2, at - 0.6 - far * 0.17);
  const to = Math.min(far - 0.3, at + 0.6 + far * 0.13);
  return { far, floor, at, from, to: Math.max(from, to) };
}

/** La vapeur des plaques d'égout : de grosses bouffées qui montent et s'effacent */
class Steam {
  readonly mesh: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();
  private readonly tint = new Color();
  private time = 0;

  constructor() {
    const fog = new MeshBasicNodeMaterial(additive);
    const at = uv();
    const far = at.sub(0.5).length().mul(2).oneMinus().max(0);
    const lumps = at.x.mul(9).sin().mul(at.y.mul(8).add(1).sin());
    fog.colorNode = vec3(far.mul(lumps.mul(0.35).add(0.75)).mul(float(0.5)));
    const count = VENTS.length * PUFFS;
    this.mesh = new InstancedMesh(new PlaneGeometry(1, 1), fog, count);
    this.mesh.frustumCulled = false;
    for (let i = 0; i < count; i++) {
      this.mesh.setColorAt(i, this.tint);
    }
  }

  update(dt: number, eye: Object3D): void {
    this.time += dt;
    const { mesh, matrix, spot, size, tint, time } = this;
    VENTS.forEach(([x, y, z], v) => {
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

/** Deux projecteurs de gala, très loin, qui cherchent quelque chose dans le ciel */
class Beams {
  readonly mesh: InstancedMesh;
  private readonly matrix = new Matrix4();
  private readonly pose = new Object3D();

  constructor() {
    const light = new MeshBasicNodeMaterial({ ...additive, side: DoubleSide });
    // (de plus en plus pâle en montant)
    const fade = uv().y;
    light.colorNode = color("#8fa4e0").mul(fade.mul(fade).mul(0.16));
    const cone = new ConeGeometry(9, 110, 12, 1, true)
      .rotateX(Math.PI)
      .translate(0, 55, 0);
    // (la pointe du cône est en bas : l'uv se retourne avec elle)
    const map = cone.getAttribute("uv");
    const position = cone.getAttribute("position");
    for (let i = 0; i < map.count; i++) {
      map.setY(i, 1 - position.getY(i) / 110);
    }
    this.mesh = new InstancedMesh(cone, light, 2);
    this.mesh.frustumCulled = false;
  }

  update(time: number): void {
    const { pose, mesh } = this;
    for (const [i, x, z, pace] of [
      [0, -58, -72, 0.21],
      [1, 78, 52, 0.17],
    ] as const) {
      pose.position.set(x, 0, z);
      pose.rotation.set(
        0.22 + Math.sin(time * pace) * 0.24,
        0,
        Math.cos(time * pace * 1.3 + i) * 0.4,
      );
      pose.updateMatrix();
      mesh.setMatrixAt(i, this.matrix.copy(pose.matrix));
    }
    mesh.instanceMatrix.needsUpdate = true;
  }
}
