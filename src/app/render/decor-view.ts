import {
  BackSide,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NearestFilter,
  Object3D,
  SphereGeometry,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Fighter } from "../sim/fighter";
import { createRng } from "../sim/rng";
import { createSwing, stepSwing } from "./swing";

/** Les entrées du saloon : milieu, demi-largeur, et l'axe du mur */
const DOORS = [
  { x: -7.6, z: -6.18, along: "x" },
  { x: -4.2, z: -13.82, along: "x" },
  { x: -13.42, z: -8.9, along: "z" },
  { x: -1.78, z: -9.5, along: "z" },
] as const;
const HALF = 1.2;
/** Bas des battants au-dessus du plancher (m) */
const LIFT = 0.65;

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
 * (design/town/town.py), les portes du saloon, les virevoltants, le ciel. Rien ici n'arrête une balle : voir sim/town.ts.
 */
export class DecorView {
  readonly root = new Group();
  private readonly doors: {
    readonly at: (typeof DOORS)[number];
    readonly leaves: readonly [Object3D, Object3D];
    readonly swing: ReturnType<typeof createSwing>;
  }[];
  private readonly weeds: readonly Object3D[];
  private time = 0;

  private constructor(decor: readonly Mesh[], leaf: Mesh, weed: Mesh) {
    decor.forEach((mesh) => (mesh.receiveShadow = true));
    [...decor, leaf, weed].forEach((mesh) => (mesh.castShadow = true));
    this.doors = DOORS.map((at) => {
      const frame = new Group();
      const [left, right] = [leaf.clone(), leaf.clone()];
      left.position.x = -HALF;
      right.position.x = HALF;
      right.rotation.y = Math.PI;
      frame.position.set(at.x, 0.2 + LIFT, at.z);
      frame.rotation.y = at.along === "x" ? 0 : Math.PI / 2;
      frame.add(left, right);
      this.root.add(frame);
      return { at, leaves: [left, right], swing: createSwing() };
    });
    this.weeds = WEEDS.map(() => weed.clone());
    this.root.add(...decor, ...this.weeds, sky(), mesas());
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
    const [leaf, weed] = [part("batwing"), part("weed")];
    [...decor, leaf, weed].forEach((mesh) => (mesh.material = material));
    return new DecorView(decor, leaf, weed);
  }

  update(dt: number, fighters: readonly Fighter[]): void {
    this.time += dt;
    for (const { at, leaves, swing } of this.doors) {
      let push = 0;
      for (const { alive, body } of fighters) {
        const [side, far, pace] =
          at.along === "x"
            ? [body.x - at.x, body.z - at.z, body.vz]
            : [body.z - at.z, body.x - at.x, body.vx];
        if (alive && Math.abs(side) < HALF && Math.abs(far) < 0.9) {
          push = Math.sign(Math.abs(pace) > 0.2 ? pace : -far) || 1;
        }
      }
      stepSwing(swing, push, Math.min(dt, 1 / 30));
      const turn = at.along === "x" ? -swing.angle : swing.angle;
      leaves[0].rotation.y = turn;
      leaves[1].rotation.y = Math.PI - turn;
    }
    this.weeds.forEach((weed, i) => {
      const { z, speed, from } = WEEDS[i]!;
      const gone = this.time * speed + from;
      const hop = Math.abs(Math.sin(gone * 1.3));
      weed.position.set(
        WEST + (gone % LENGTH),
        0.36 + hop * 0.35,
        z + Math.sin(gone * 0.35) * 0.5,
      );
      weed.rotation.set(gone * 0.3, 0, -gone * 2.2);
    });
  }
}

/** Un dégradé, de l'horizon brûlant au bleu du soir */
function sky(): Mesh {
  const geometry = new SphereGeometry(150, 20, 12);
  const stops = [
    [-1, "#f0b878"],
    [0, "#ffd9a0"],
    [0.16, "#f7bd86"],
    [0.42, "#c99aa0"],
    [1, "#6f86b8"],
  ] as const;
  const position = geometry.getAttribute("position");
  const colors: number[] = [];
  const low = new Color();
  const high = new Color();
  for (let i = 0; i < position.count; i++) {
    const h = position.getY(i) / 150;
    const next = Math.max(
      1,
      stops.findIndex(([at]) => at >= h - 1e-6),
    );
    const [a, from] = stops[next - 1]!;
    const [b, to] = stops[next]!;
    low.set(from).lerp(high.set(to), (h - a) / (b - a));
    colors.push(low.r, low.g, low.b);
  }
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  return new Mesh(
    geometry,
    new MeshBasicMaterial({
      ...{ vertexColors: true, side: BackSide, depthWrite: false },
    }),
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
    const far = 78 + rng() * 50;
    const wide = 7 + rng() * 11;
    const high = 13 + rng() * 17 + (far - 78) * 0.12;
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
      tone.lerp(haze, 0.35 + ((far - 78) / 50) * 0.35);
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
  return new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true }));
}
