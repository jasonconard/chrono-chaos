import {
  CircleGeometry,
  FileLoader,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshBasicNodeMaterial,
  MeshLambertMaterial,
  MeshLambertNodeMaterial,
  NearestFilter,
  Object3D,
  Texture,
} from "three/webgpu";
import {
  attribute,
  float,
  positionWorld,
  texture,
  time,
  uv,
  vec3,
} from "three/tsl";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { World } from "../sim/world";
import type { Decor } from "./decor";
import { dome } from "./dome";
import { CHUNKS, sightOf } from "./tower-chunks";
import { MOVERS, type Movers, TowerLife, TRAIN } from "./tower-life";
import { bakedLight, water } from "./water";

/** La lumière est rangée en racine carrée, divisée par ce gain (voir tower.py) */
const GAIN = 3;
/** Le ciel d'une grande ville : la lueur des rues monte jusqu'à l'horizon */
const SKY = [
  [-1, "#2b2338"],
  [-0.1, "#4a3550"],
  [0.05, "#3a3560"],
  [0.3, "#1a2150"],
  [1, "#090d2a"],
] as const;
/** L'hélicoptère tourne autour de la tour : rayon, hauteur (m), et allure */
const FLIGHT = { far: 62, high: 9, pace: 0.09 } as const;
/** Une ombre de contact sous chacun : le soleil ne traverse pas les étages */
const BLOB = { wide: 0.46, fades: 3 } as const;
const BLOBS = 12;
/** Les morceaux où il y a de l'eau : toilettes, cuisine et fontaine */
const WET = [0, 6, 4].reduce((bits, n) => bits | (1 << n), 0);
/** Les guirlandes : toutes les `every` secondes, une ampoule sur deux, `lasts` s, à `pace` Hz */
const TWINKLE = { every: 11, lasts: 3.2, pace: 2.5, dim: 0.22 } as const;

/**
 * Ce qui habille la tour (design/tower/tower.py), éclairé d'avance : dix-huit morceaux
 * (seuls ceux qu'on peut voir d'ici sont dessinés), la ville tout en bas, un hélicoptère.
 */
export class TowerView implements Decor {
  readonly root = new Group();
  onNoise: Decor["onNoise"] = null;
  private readonly blobs: InstancedMesh;
  private readonly pose = new Object3D();
  private time = 0;

  private constructor(
    private readonly chunks: readonly Mesh[],
    far: Mesh,
    private readonly heli: Mesh,
    private readonly rotor: Mesh,
    private readonly wet: Mesh,
    private readonly life: TowerLife,
    /** Pour chaque mètre carré : un bit par morceau visible */
    private readonly sight: readonly number[],
  ) {
    this.blobs = new InstancedMesh(
      new CircleGeometry(1, 14).rotateX(-Math.PI / 2),
      new MeshBasicMaterial({
        ...{ color: "#05060c", transparent: true, opacity: 0.42 },
        ...{ depthWrite: false },
      }),
      BLOBS,
    );
    this.blobs.frustumCulled = false;
    this.root.add(...chunks, far, heli, rotor, wet, dome(SKY), this.blobs);
    this.root.add(life.root);
  }

  static async load(url: string, seen: string): Promise<TowerView> {
    const [{ scene }, sight] = await Promise.all([
      new GLTFLoader().loadAsync(url),
      new FileLoader().setResponseType("json").loadAsync(seen),
    ]);
    const part = (name: string) => {
      const mesh = scene.getObjectByName(name);
      if (!(mesh instanceof Mesh)) {
        throw new Error(`${url} : il manque ${name}`);
      }
      return mesh;
    };
    const chunks = Array.from({ length: CHUNKS }, (_, n) => part(`decor${n}`));
    const { map } = chunks[0]!.material as MeshLambertMaterial;
    if (!map) {
      throw new Error(`${url} : il manque la texture`);
    }
    map.magFilter = NearestFilter;
    const [near, away] = [lit(map), glowing(map)];
    chunks.forEach((mesh) => (mesh.material = near));
    const others = [part("far"), part("heli"), part("rotor")] as const;
    others.forEach((mesh) => (mesh.material = away));
    const wet = part("water");
    wet.frustumCulled = false;
    wet.material = water(bakedLight(GAIN));
    const movers = MOVERS.map((name) => [name, part(name)] as const);
    const life = new TowerLife(Object.fromEntries(movers) as Movers, away);
    return new TowerView(
      ...([chunks, ...others, wet, life] as const),
      sight as unknown as number[],
    );
  }

  update(dt: number, world: World, eye: Object3D): void {
    this.time += dt;
    const seen = this.look(eye);
    // (le train roule un instant au départ : sa matière sert à tous, rien ne saccade ensuite)
    const shown = this.time < 0.3 ? seen | TRAIN : seen;
    this.life.update(this.time, dt, shown, world.fighters);
    this.fly();
    this.ground(world);
  }

  /** Ne garde que les morceaux qu'on peut voir de là ; tous, vu du dehors */
  private look({ position: { x, y, z } }: Object3D): number {
    const at = sightOf(x, y, z);
    const seen = at < 0 ? -1 : (this.sight[at] ?? -1);
    this.chunks.forEach((mesh, n) => (mesh.visible = ((seen >> n) & 1) === 1));
    // (dessinée un instant au départ : la première flaque ne fait pas saccader)
    this.wet.visible = this.time < 0.3 || (seen & WET) !== 0;
    return seen;
  }

  private fly(): void {
    const { heli, rotor, time: now } = this;
    const turn = now * FLIGHT.pace;
    const far = FLIGHT.far + Math.sin(now * 0.13) * 10;
    heli.position.set(
      ...([Math.cos(turn) * far, FLIGHT.high, Math.sin(turn) * far] as const),
    );
    heli.position.y += Math.sin(now * 0.21) * 5;
    // (le nez vers l'avant, un peu penché dans le virage)
    heli.rotation.set(0, -turn, 0);
    heli.rotation.z = -0.12;
    rotor.position.copy(heli.position);
    rotor.position.y += 2.1;
    rotor.rotation.y = now * 23;
  }

  private ground({ fighters, nav }: World): void {
    const { pose, blobs } = this;
    fighters.forEach(({ body: { x, y, z } }, i) => {
      if (i >= BLOBS) {
        return;
      }
      const floor = nav.heightAt(x, z, y + 0.2);
      const high = Math.max(0, y - floor);
      const size = high < BLOB.fades ? 1 - high / BLOB.fades : 0;
      pose.position.set(x, floor + 0.025, z);
      pose.scale.setScalar(BLOB.wide * (size || 0) + 1e-5);
      pose.updateMatrix();
      blobs.setMatrixAt(i, pose.matrix);
    });
    blobs.count = Math.min(BLOBS, fighters.length);
    blobs.instanceMatrix.needsUpdate = true;
  }
}

/**
 * Les ampoules des guirlandes : allumées sans bouger, puis de temps en temps une sur deux
 * s'éteint, à tour de rôle. tower.py les marque dans l'opacité des sommets (paires : 0,25,
 * impaires : 0,5 ; tout le reste : 1). La vague traverse l'étage d'est en ouest.
 */
const twinkle = () => {
  const { every, lasts, pace, dim } = TWINKLE;
  const mark = attribute<"vec4">("color", "vec4").a;
  const now = time.add(positionWorld.x.floor().mul(0.12)).add(10);
  const playing = now.mod(every).lessThan(lasts);
  const odd = mark.greaterThan(0.37).select(1, 0);
  const off = now.mul(pace).floor().add(odd).mod(2).lessThan(0.5);
  return mark.lessThan(0.75).and(playing).and(off).select(float(dim), float(1));
};

/**
 * La matière des étages : la lumière calculée d'avance, les néons malades qui
 * clignotent, les secours rouges qui respirent. Le reste vient du tir et du ciel.
 */
function lit(map: Texture): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial({ map, flatShading: true });
  const extra = uv(1).mul(2);
  // (deux rythmes qui se croisent : parfois presque éteint)
  const buzz = time.mul(31).sin().mul(time.mul(2.3).sin());
  const sick = buzz.greaterThan(0.55).select(0.25, 1);
  const alarm = time.mul(2.6).sin().mul(0.35).add(0.65);
  const paint = texture(map, uv(0)).rgb;
  material.colorNode = paint.mul(0.3);
  material.emissiveNode = paint.mul(
    bakedLight(GAIN)
      .mul(twinkle())
      .add(vec3(0.86, 1, 0.9).mul(extra.x.mul(sick)))
      .add(vec3(1, 0.14, 0.1).mul(extra.y.mul(alarm))),
  );
  return material;
}

/** La ville et l'hélicoptère : rien ne les éclaire, ils brillent d'eux-mêmes */
function glowing(map: Texture): MeshBasicNodeMaterial {
  const material = new MeshBasicNodeMaterial({ map });
  material.colorNode = texture(map, uv(0)).rgb.mul(bakedLight(GAIN));
  return material;
}
