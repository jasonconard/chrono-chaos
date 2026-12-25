import {
  Group,
  InstancedMesh,
  Mesh,
  MeshLambertMaterial,
  NearestFilter,
  Object3D,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { World } from "../sim/world";
import type { Decor } from "./decor";
import { EVENING, desert, mesas } from "./desert";
import { dome } from "./dome";
import { oneShadow } from "./shadow-only";
import { SwingDoors } from "./swing-doors";
import { type Beasts, TownLife } from "./town-life";

/** Bas des battants au-dessus du plancher du saloon (m) */
const y = 0.85;
/** Les entrées du saloon */
const DOORS = [
  { x: -7.6, y, z: -6.18, along: "x" },
  { x: -4.2, y, z: -13.82, along: "x" },
  { x: -13.42, y, z: -8.9, along: "z" },
  { x: -1.78, y, z: -9.5, along: "z" },
] as const;
const HALF = 1.2;

/** Les virevoltants : d'où ils partent, leur couloir et leur vitesse (m/s) */
const WEEDS = [
  { z: -3.1, speed: 2.6, from: 4 },
  { z: 3.9, speed: 2.1, from: 31 },
  { z: 15.9, speed: 1.7, from: 48 },
] as const;
const WEST = -23;
const LENGTH = 54;

/**
 * Tout ce qui habille la ville : les bâtiments et le décor en quatre quartiers
 * (design/town/town.py), les portes du saloon, les virevoltants et les bêtes,
 * et au loin un paysage en basse résolution. Rien ici n'arrête une balle : voir sim/town.ts.
 */
export class DecorView implements Decor {
  readonly root = new Group();
  private readonly doors: SwingDoors;
  /** (en un seul appel de dessin) */
  private readonly weeds: InstancedMesh;
  private readonly life: TownLife;
  private readonly pose = new Object3D();
  onNoise: Decor["onNoise"] = null;
  private time = 0;

  private constructor(
    decor: readonly Mesh[],
    leaf: Mesh,
    weed: Mesh,
    far: Mesh,
    beasts: Beasts,
  ) {
    decor.forEach((mesh) => (mesh.receiveShadow = true));
    this.weeds = new InstancedMesh(weed.geometry, weed.material, WEEDS.length);
    this.weeds.frustumCulled = false;
    leaf.castShadow = this.weeds.castShadow = true;
    this.doors = new SwingDoors(leaf, DOORS, HALF);
    this.doors.onPush = (x, z) => this.onNoise?.("doors", x, z);
    this.root.add(this.doors.root);
    this.life = new TownLife(beasts, weed.material as MeshLambertMaterial);
    this.root.add(
      ...decor,
      oneShadow(decor),
      this.weeds,
      this.life.root,
      far,
      desert(EDGES, flat),
      dome(EVENING),
      mesas(4),
    );
  }

  static async load(url: string): Promise<DecorView> {
    const { scene } = await new GLTFLoader().loadAsync(url);
    const part = (name: string) => {
      const mesh = scene.getObjectByName(name);
      if (!(mesh instanceof Mesh)) {
        throw new Error(`${url} : il manque ${name}`);
      }
      return mesh;
    };
    const decor = [0, 1, 2, 3].map((quarter) => part(`decor${quarter}`));
    const { map } = decor[0]!.material as MeshLambertMaterial;
    if (map) {
      map.magFilter = NearestFilter;
    }
    const material = new MeshLambertMaterial({ map, vertexColors: true });
    const [leaf, weed, far] = [part("batwing"), part("weed"), part("far")];
    const beasts = {
      ...{ hen: part("hen"), horse: part("horse") },
      ...{ donkey: part("donkey"), vulture: part("vulture") },
    };
    [...decor, leaf, weed, far, ...Object.values(beasts)].forEach(
      (mesh) => (mesh.material = material),
    );
    return new DecorView(decor, leaf, weed, far, beasts);
  }

  update(dt: number, { fighters }: World): void {
    this.time += dt;
    this.doors.update(dt, fighters);
    this.life.update(this.time, dt, fighters);
    WEEDS.forEach(({ z, speed, from }, i) => {
      const { pose } = this;
      const gone = this.time * speed + from;
      const hop = Math.abs(Math.sin(gone * 1.3));
      pose.position.set(
        WEST + (gone % LENGTH),
        0.36 + hop * 0.35,
        z + Math.sin(gone * 0.35) * 0.5,
      );
      pose.rotation.set(gone * 0.3, 0, -gone * 2.2);
      pose.updateMatrix();
      this.weeds.setMatrixAt(i, pose.matrix);
    });
    this.weeds.instanceMatrix.needsUpdate = true;
  }
}

/** Bords de l'arène, la route vers l'est et la voie vers le sud : là, c'est plat */
const EDGES = { left: -24, right: 32, back: -18, front: 18 };
const flat = (x: number, z: number) =>
  (x > EDGES.right && Math.abs(z) < 9) ||
  (z > EDGES.front && Math.abs(x + 22) < 7);
