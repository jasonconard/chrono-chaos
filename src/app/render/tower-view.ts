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
import { attribute, texture, time, uv, vec3 } from "three/tsl";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { World } from "../sim/world";
import type { Decor } from "./decor";
import { dome } from "./dome";
import { CHUNKS, sightOf } from "./tower-chunks";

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
    this.root.add(...chunks, far, heli, rotor, dome(SKY), this.blobs);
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
    return new TowerView(chunks, ...others, sight as unknown as number[]);
  }

  update(dt: number, world: World, eye: Object3D): void {
    this.time += dt;
    this.look(eye);
    this.fly();
    this.ground(world);
  }

  /** Ne garde que les morceaux qu'on peut voir de là ; tous, vu du dehors */
  private look({ position: { x, y, z } }: Object3D): void {
    const at = sightOf(x, y, z);
    const seen = at < 0 ? -1 : (this.sight[at] ?? -1);
    this.chunks.forEach((mesh, n) => (mesh.visible = ((seen >> n) & 1) === 1));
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

/** La lumière calculée d'avance, au carré : plus de finesse dans le sombre */
const baked = () => {
  const stored = attribute<"vec4">("color", "vec4").rgb;
  return stored.mul(stored).mul(GAIN);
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
    baked()
      .add(vec3(0.86, 1, 0.9).mul(extra.x.mul(sick)))
      .add(vec3(1, 0.14, 0.1).mul(extra.y.mul(alarm))),
  );
  return material;
}

/** La ville et l'hélicoptère : rien ne les éclaire, ils brillent d'eux-mêmes */
function glowing(map: Texture): MeshBasicNodeMaterial {
  const material = new MeshBasicNodeMaterial({ map });
  material.colorNode = texture(map, uv(0)).rgb.mul(baked());
  return material;
}
