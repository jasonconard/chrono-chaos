import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NearestFilter,
  Object3D,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { World } from "../sim/world";
import { createRng } from "../sim/rng";
import { pixelTexture } from "./pixel-textures";
import type { Decor } from "./decor";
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
      desert(),
      dome(EVENING),
      mesas(),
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

/** De l'horizon brûlant au bleu du soir */
const EVENING = [
  [-1, "#f0b878"],
  [0, "#ffd9a0"],
  [0.16, "#f7bd86"],
  [0.42, "#c99aa0"],
  [1, "#6f86b8"],
] as const;

/** Bords de l'arène, la route vers l'est et la voie vers le sud : là, c'est plat */
const [LEFT, RIGHT, BACK, FRONT] = [-24, 32, -18, 18];
const flat = (x: number, z: number) =>
  (x > RIGHT && Math.abs(z) < 9) || (z > FRONT && Math.abs(x + 22) < 7);

/** Le désert autour de la ville : la même matière que la rue, et des dunes au loin */
function desert(): Mesh {
  const rng = createRng(5);
  const steps = [0, 4, 9, 16, 26, 38, 54, 74, 100, 140];
  const line = (low: number, high: number) => [
    ...steps.map((s) => low - s).reverse(),
    ...[0.25, 0.5, 0.75].map((k) => low + (high - low) * k),
    ...steps.map((s) => high + s),
  ];
  const xs = line(LEFT, RIGHT);
  const zs = line(BACK, FRONT);
  const inside = (x: number, z: number) =>
    x >= LEFT && x <= RIGHT && z >= BACK && z <= FRONT;
  const points = zs.flatMap((z) =>
    xs.flatMap((x) => {
      const gap = Math.max(LEFT - x, x - RIGHT, BACK - z, z - FRONT, 0);
      const bump = rng() * Math.min(3.2, Math.max(0, gap - 8) * 0.06);
      return [x, flat(x, z) ? 0 : bump, z];
    }),
  );
  const index: number[] = [];
  for (let j = 0; j + 1 < zs.length; j++) {
    for (let i = 0; i + 1 < xs.length; i++) {
      const a = j * xs.length + i;
      const c = a + xs.length;
      if (!inside((xs[i]! + xs[i + 1]!) / 2, (zs[j]! + zs[j + 1]!) / 2)) {
        index.push(a, c, a + 1, a + 1, c, c + 1);
      }
    }
  }
  const geometry = new BufferGeometry();
  const uv = points.filter((_, i) => i % 3 !== 1).map((v) => v / 2);
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return new Mesh(
    geometry,
    new MeshLambertMaterial({ map: pixelTexture("sand") }),
  );
}

/** Des plateaux rocheux au loin, plus pâles avec la distance */
function mesas(): Mesh {
  const rng = createRng(12);
  const points: number[] = [];
  const colors: number[] = [];
  const tone = new Color();
  const haze = new Color("#f3b987");
  for (let i = 0; i < 26; i++) {
    const turn = (i / 26 + rng() * 0.03) * Math.PI * 2;
    const far = 98 + rng() * 36;
    const wide = 7 + rng() * 11;
    const high = 13 + rng() * 17 + (far - 98) * 0.12;
    const [cx, cz] = [4 + Math.cos(turn) * far, Math.sin(turn) * far];
    const levels = [
      [1.35, -1],
      [1, high * 0.45],
      [0.86, high * 0.5],
      [0.74, high],
    ] as const;
    const sides = 7;
    const at = (k: number, [r, y]: readonly [number, number]) => {
      const a = (k / sides) * Math.PI * 2 + i;
      return [cx + Math.cos(a) * r * wide, y, cz + Math.sin(a) * r * wide];
    };
    const face = (shade: number, ...corners: number[][]) => {
      tone.set("#b4583a").multiplyScalar(shade);
      tone.lerp(haze, 0.35 + ((far - 98) / 36) * 0.35);
      for (const corner of corners) {
        points.push(...corner);
        colors.push(tone.r, tone.g, tone.b);
      }
    };
    for (let k = 0; k < sides; k++) {
      // (le soleil vient de l'ouest)
      const light = Math.cos(((k + 0.5) / sides) * Math.PI * 2 + i);
      const shade = 0.85 - light * 0.28;
      for (let n = 0; n < 3; n++) {
        const [low, top] = [levels[n]!, levels[n + 1]!];
        const [a, b, c, d] = [
          at(k, low),
          at(k + 1, low),
          at(k + 1, top),
          at(k, top),
        ];
        face(shade * (n === 1 ? 1.2 : 1), a, c, b, a, d, c);
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return new Mesh(
    geometry,
    new MeshBasicMaterial({ vertexColors: true, fog: false }),
  );
}
