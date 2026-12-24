import {
  Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshLambertNodeMaterial,
  NearestFilter,
  Object3D,
  Texture,
  Vector3,
} from "three/webgpu";
import { color, positionWorld, texture, time, uv } from "three/tsl";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { CASTLE, CHANDELIER, FLAMES } from "../sim/castle";
import { createRng } from "../sim/rng";
import type { World } from "../sim/world";
import { Banner, banners } from "./banners";
import { type CastleBeasts, CastleLife } from "./castle-life";
import type { Decor } from "./decor";
import { Fire, Flames } from "./flames";
import { Bats, night } from "./night";
import { blockGeometry } from "./room-view";
import { SwingDoors } from "./swing-doors";

/** Le portillon de la cuisine et celui de l'écurie */
const DOORS = [
  { x: -11.67, y: 0.55, z: -4.6, along: "z" },
  { x: -15.1, y: 0.55, z: 10.82, along: "x" },
] as const;

const both = (banner: Banner): Banner[] => [
  banner,
  { ...banner, x: -banner.x, turn: -banner.turn },
];
const BANNERS: readonly Banner[] = [
  ...both({
    ...{ cloth: "ham", x: 3.95, y: 7.9, z: -4.88 },
    ...{ wide: 1.2, tall: 3, turn: 0 },
  }),
  ...both({
    ...{ cloth: "snow", x: 2.7, y: 6.9, z: 10.88 },
    ...{ wide: 1, tall: 2.6, turn: Math.PI },
  }),
  {
    ...{ cloth: "ham", x: 0, y: 14.6, z: -17.1 },
    ...{ wide: 3, tall: 5.4, turn: 0 },
  },
  ...[6.1, 10.9].map((z) => ({
    ...{ cloth: "stripes" as const, x: 11.88, y: 6.9, z },
    ...{ wide: 0.9, tall: 2.6, turn: -Math.PI / 2 },
  })),
  {
    ...{ cloth: "dots", x: 12.28, y: 5.4, z: -4.9 },
    ...{ wide: 1.1, tall: 2, turn: -Math.PI / 2 },
  },
  ...both({
    ...{ cloth: "dots", x: 19.28, y: 3.5, z: 13.4 },
    ...{ wide: 0.8, tall: 1.7, turn: -Math.PI / 2 },
  }),
];

/** Les bougies du lustre : rayon, hauteur, combien (voir castle.py) */
const CANDLES = [
  [1.5, 0.5, 8],
  [0.78, 0.86, 4],
] as const;
const { x: MIDDLE, z: DEEP, hung } = CHANDELIER;
/** Haut du lustre, et la poutre où sa chaîne s'enroule (m) */
const [TALL, BEAM] = [0.8, 7.6];

/** Les ailes du moulin, au loin */
const MILL = new Vector3(-49.1, 1.2, 26);

/** La herse grince, monte un peu, et retombe : quand (s), et de combien (m) */
const GATE = { every: [22, 48], climb: 3.2, high: 0.75 } as const;

/**
 * Tout ce qui habille le château (design/castle/castle.py) : les murs et le décor en
 * quatre quartiers, éclairés d'avance par les torches ; puis ce qui bouge. Rien ici
 * n'arrête une balle : voir sim/castle.ts.
 */
export class CastleView implements Decor {
  readonly root = new Group();
  onNoise: Decor["onNoise"] = null;
  private readonly doors: SwingDoors;
  private readonly flames: Flames;
  private readonly bats = new Bats(14);
  private readonly life: CastleLife;
  private readonly rng = createRng(17);
  /** Temps avant que la herse remonte, puis depuis qu'elle monte (s) */
  private gate = 12;
  private climb = -1;
  private time = 0;

  private constructor(
    quarters: readonly Mesh[],
    private readonly lustre: Mesh,
    private readonly chain: Mesh,
    private readonly herse: Mesh,
    leaf: Mesh,
    private readonly sails: Mesh,
    far: Mesh,
    beasts: CastleBeasts,
    map: Texture,
  ) {
    this.life = new CastleLife(beasts, far.material as MeshLambertMaterial);
    quarters.forEach((mesh) => (mesh.receiveShadow = true));
    herse.castShadow = true;
    herse.position.set(0, 0, 15.85);
    lustre.position.set(MIDDLE, hung, DEEP);
    chain.position.set(MIDDLE, hung + TALL, DEEP);
    sails.position.copy(MILL);
    this.doors = new SwingDoors(leaf, DOORS, 1.1);
    this.doors.onPush = (x, z) => this.onNoise?.("doors", x, z);
    const candles = CANDLES.flatMap(([r, y, count]) =>
      Array.from({ length: count }, (_, i): Fire => {
        const a = ((i + 0.5) / count) * Math.PI * 2;
        const [x, z] = [MIDDLE + r * Math.cos(a), DEEP + r * Math.sin(a)];
        return { x, y: hung + y, z, size: 0.4 };
      }),
    );
    const torches = FLAMES.map(([x, y, z, size]) => ({ x, y, z, size }));
    this.flames = new Flames([...torches, ...candles]);
    this.root.add(...quarters, lustre, chain, herse, sails, far, shade());
    this.root.add(this.doors.root, this.flames.root, this.bats.mesh);
    this.root.add(this.life.root);
    this.root.add(banners(BANNERS, map), night(new Vector3(10, 10, 8)));
  }

  static async load(url: string): Promise<CastleView> {
    const { scene } = await new GLTFLoader().loadAsync(url);
    const part = (name: string) => {
      const mesh = scene.getObjectByName(name);
      if (!(mesh instanceof Mesh)) {
        throw new Error(`${url} : il manque ${name}`);
      }
      return mesh;
    };
    const quarters = [0, 1, 2, 3].map((n) => part(`decor${n}`));
    const { map } = quarters[0]!.material as MeshLambertMaterial;
    if (!map) {
      throw new Error(`${url} : il manque la texture`);
    }
    map.magFilter = NearestFilter;
    const names = ["lustre", "chain", "herse", "leaf", "sails", "far"] as const;
    const [lustre, chain, herse, leaf, sails, far] = names.map(part) as [
      ...[Mesh, Mesh, Mesh, Mesh, Mesh, Mesh],
    ];
    const [hen, horse] = [part("hen"), part("horse")];
    const beasts = { hen, horse, rat: part("rat"), book: part("book") };
    const lit = warmed(map);
    const moving = [lustre, chain, herse, leaf, sails, far, horse];
    for (const mesh of [...quarters, ...moving]) {
      mesh.material = lit;
    }
    return new CastleView(
      ...[quarters, lustre, chain, herse, leaf, sails, far, beasts, map],
    );
  }

  update(dt: number, { fighters, chandelier }: World, eye: Object3D): void {
    this.time += dt;
    this.doors.update(dt, fighters);
    this.bats.update(dt);
    this.life.update(this.time, dt, fighters);
    this.sails.rotation.x = this.time * 0.35;
    this.raise(dt);
    const { lustre, time: now } = this;
    const out = chandelier?.mode === "down" || chandelier?.mode === "rise";
    if (chandelier) {
      const calm = chandelier.mode === "hung" ? 0.012 : 0.004;
      const { mode, y } = chandelier;
      lustre.position.y = y;
      // (cassée pendant la chute, retendue pour remonter)
      this.chain.visible = mode === "hung" || mode === "rise";
      this.chain.position.y = y + TALL;
      this.chain.scale.y = (BEAM - y - TALL) / (BEAM - hung - TALL);
      lustre.rotation.x = Math.sin(now * 1.1) * calm;
      lustre.rotation.z = Math.sin(now * 0.9 + 1) * calm;
      // (écrasé, il reste un peu de travers)
      if (chandelier.mode === "down") {
        lustre.rotation.x = 0.07;
      }
    }
    const drop = (chandelier?.y ?? hung) - hung;
    this.flames.update(eye, (i) => (i < FLAMES.length ? 0 : out ? null : drop));
  }

  private raise(dt: number): void {
    const { herse } = this;
    if (this.climb < 0) {
      this.gate -= dt;
      herse.position.y = Math.max(0, herse.position.y - dt * 6);
      if (this.gate <= 0) {
        this.climb = 0;
      }
      return;
    }
    this.climb += dt;
    const k = Math.min(1, this.climb / GATE.climb);
    // (cran par cran)
    herse.position.y = (Math.floor(k * 9) / 9) * GATE.high;
    if (this.climb > GATE.climb + 0.5) {
      const [least, most] = GATE.every;
      this.climb = -1;
      this.gate = least + this.rng() * (most - least);
      this.onNoise?.("portcullis", 0, 15.8);
    }
  }
}

/** Les ombres viennent des blocs : vingt fois moins de triangles que le décor */
function shade(): Mesh {
  const boxes = CASTLE.blocks.map((block) => blockGeometry(block));
  const mesh = new Mesh(
    mergeGeometries(boxes),
    new MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  boxes.forEach((box) => box.dispose());
  mesh.castShadow = true;
  return mesh;
}

/**
 * La matière du château : la lune et l'ombre de contact d'un côté ; de l'autre, la
 * lumière des flammes, calculée d'avance dans le second jeu d'UV, qui vacille.
 */
function warmed(map: Texture): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial({ map, vertexColors: true });
  const heat = uv(1);
  // (deux torches voisines ne tremblent pas ensemble)
  const place = positionWorld.x.mul(0.7).add(positionWorld.z.mul(0.9));
  const quiver = time.mul(8.3).add(place).sin().mul(0.05);
  const breath = time.mul(3.1).sub(place).sin().mul(0.05).add(1);
  const fire = color(new Color("#ff9d4d")).mul(heat.x.mul(2.6));
  const brew = color(new Color("#7dff6a")).mul(heat.y.mul(2.2));
  material.emissiveNode = texture(map, uv(0)).rgb.mul(
    fire.mul(breath.add(quiver)).add(brew),
  );
  return material;
}
