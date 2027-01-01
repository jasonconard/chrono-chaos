import {
  ConeGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MeshLambertNodeMaterial,
  NearestFilter,
  Object3D,
  Texture,
  Vector3,
} from "three/webgpu";
import {
  attribute,
  cameraPosition,
  color,
  mix,
  positionWorld,
  step,
  uniform,
  uv,
  vec3,
} from "three/tsl";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { ALLEY, FLOORS, LIGHTS, type Tone, VENTS } from "../sim/alley";
import { createRng } from "../sim/rng";
import type { World } from "../sim/world";
import type { Decor } from "./decor";
import { AlleyLife, MOVERS, type Movers } from "./alley-life";
import { gloss, glimpse } from "./alley-rooms";
import { Glows, type Lamp, Steam, additive, shade } from "./neon";
import { shadeUnder } from "./cars-view";
import { night } from "./night";

/** La plus forte lumière rangée dans la couleur des sommets (voir alley.py) */
const BRIGHT = 2.5;
const TONES: Record<Tone, string> = {
  ...{ warm: "#ffb060", red: "#ff4a36", blue: "#4a9cff" },
  ...{ green: "#6dff98", pink: "#ff64b4", pale: "#dcecff" },
};
/** Ce qui éclaire la rue, pour ce que le jeu y pose lui-même */
export const ALLEY_LAMPS: readonly Lamp[] = LIGHTS.map(
  ({ at, size, tone }) => ({ at, size, tint: TONES[tone] }),
);
/** L'enseigne de l'hôtel, qui grésille */
const SIGN = new Vector3(-1.6, 6.4, 4.3);
/** Le métro aérien passe au bout de la rue : sa voie, sa course et sa vitesse */
const RAIL = { x: 44, y: 6.3, end: 95, speed: 13, every: [16, 34] } as const;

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
  private readonly glows = new Glows(
    LIGHTS.filter(({ out }) => out).map(({ at, size, tone }) => ({
      ...{ at, size, tint: TONES[tone] },
      hums: tone === "red" && size === 1.5,
    })),
    ALLEY.blocks,
    (x, z) => (spread(x, z) ? FLOORS.road : FLOORS.street),
  );
  private readonly steam = new Steam(VENTS);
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
    this.root.add(
      ...parts,
      far,
      this.train,
      shade(shadeUnder(ALLEY.blocks, ALLEY.cars)),
    );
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
    this.life.update(dt, eye, world);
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
