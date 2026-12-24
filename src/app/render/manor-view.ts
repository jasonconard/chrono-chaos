import {
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NearestFilter,
  Object3D,
  Vector3,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MANOR } from "../sim/manor";
import { thunderOf } from "../sim/thunder";
import type { World } from "../sim/world";
import type { Decor, DecorPart } from "./decor";
import { Flames } from "./flames";
import { loosen } from "./loosen";
import {
  BubbleSpot,
  Bubbles,
  ClockSpot,
  Clocks,
  EyeSpot,
  Gazes,
  Rain,
} from "./manor-life";
import { ManorLight } from "./manor-light";
import { StormSky } from "./manor-sky";
import { MOODS } from "./moods";
import { Bats } from "./night";
import { blockGeometry } from "./room-view";

const PARTS = [
  ...(["shelf", "hearth", "slab", "gate", "wheel", "beast", "wing"] as const),
] satisfies readonly DecorPart[];
/** Les vantaux du fichier font leur taille ; le jeu les étire depuis 1 m sur 1 m */
const LEAF = { wide: 1.78, high: 2.6 } as const;

/** Ce qui bouge ne se dessine qu'avec un des morceaux de sa pièce */
const ROOMS = {
  tissu_bas: /^(hall|nord|manger|biblio|cuisine|bureau|fusil|facade)/,
  tissu_haut: /^(haut|horloges|galerie)/,
  rocker: /^haut_se/,
  wheel: /^fusil/,
  bubbles: /^(labo|haut_no)/,
} as const;

/** Ce que manor.py range dans le fichier à côté des maillages */
interface Life {
  /** x, y, z, taille, et 1 s'il éclaire (les autres ne sont que des mèches) */
  readonly fires: readonly (readonly number[])[];
  readonly clocks: readonly ClockSpot[];
  readonly eyes: readonly EyeSpot[];
  readonly bubbles: readonly BubbleSpot[];
  /** Le pied du fauteuil à bascule */
  readonly rocker: readonly [x: number, y: number, z: number];
  /** Pour chaque mètre carré de chaque étage, un bit par morceau visible */
  readonly sight: Sight;
}

interface Sight {
  readonly names: readonly string[];
  readonly x0: number;
  readonly z0: number;
  readonly wide: number;
  readonly deep: number;
  readonly cells: readonly number[];
}

/** L'étage d'un œil : la cave, le rez-de-chaussée ou les chambres */
const storey = (y: number): number => (y < -0.4 ? 0 : y < 3.6 ? 1 : 2);

/**
 * La Villa Sépulcre (design/manor/manor.py) : une vingtaine de morceaux éclairés
 * d'avance, dont on ne dessine que ceux qu'on peut voir ; puis tout ce qui vit : les
 * flammes, les horloges, les regards des portraits, les cuves, la pluie et l'orage.
 */
export class ManorView implements Decor {
  readonly root = new Group();
  readonly parts: Partial<Record<DecorPart, Mesh>> = {};
  onNoise: Decor["onNoise"] = null;
  private readonly light = new ManorLight();
  private readonly sky = new StormSky(new Vector3(...MOODS.manor.from));
  private readonly rain = new Rain();
  private readonly bats = new Bats(9);
  private readonly flames: Flames;
  private readonly clocks: Clocks;
  private readonly gazes: Gazes;
  private readonly bubbles: Bubbles;
  private readonly rocker: Mesh;
  /** Avec, pour chacun, les morceaux qui le montrent, un bit chacun */
  private readonly chunks: { mesh: Object3D; bits: number }[];
  private time = 0;

  private constructor(
    part: (name: string) => Mesh,
    names: readonly string[],
    private readonly life: Life,
  ) {
    const { map } = part(names[0]!).material as MeshLambertMaterial;
    if (!map) {
      throw new Error("manor.glb : il manque la texture");
    }
    map.magFilter = NearestFilter;
    const [solid, cloth] = [this.light.lit(map), this.light.lit(map, true)];
    this.chunks = names
      .filter((name) => !name.startsWith("tissu") && !isLoose(name))
      .map((name) => {
        const mesh = part(name);
        mesh.material = solid;
        mesh.receiveShadow = true;
        this.root.add(mesh);
        const bit = life.sight.names.indexOf(name);
        return { mesh, bits: bit < 0 ? -1 : 1 << bit };
      });
    for (const name of names.filter((one) => one.startsWith("tissu"))) {
      const mesh = loosen(part(name));
      mesh.material = cloth;
      this.root.add(mesh);
      if (name === "tissu_bas" || name === "tissu_haut") {
        this.keep(mesh, name);
      }
    }
    for (const name of PARTS) {
      const mesh = loosen(part(name));
      mesh.material = solid;
      this.parts[name] = mesh;
    }
    for (const leaf of [this.parts.shelf!, this.parts.hearth!]) {
      leaf.geometry.scale(1 / LEAF.wide, 1 / LEAF.high, 1);
    }
    this.rocker = loosen(part("rocker"));
    this.rocker.material = solid;
    this.rocker.position.set(...life.rocker);
    this.flames = new Flames(
      life.fires.map(([x, y, z, size]) => ({
        ...{ x: x!, y: y!, z: z!, size: size! },
      })),
    );
    this.clocks = new Clocks(life.clocks);
    this.gazes = new Gazes(life.eyes);
    this.bubbles = new Bubbles(life.bubbles);
    this.keep(this.rocker, "rocker");
    this.keep(this.parts.wheel!, "wheel");
    this.keep(this.bubbles.mesh, "bubbles");
    this.root.add(this.rocker, this.flames.root, this.clocks.mesh);
    this.root.add(this.gazes.mesh, this.bubbles.mesh, this.rain.mesh);
    this.root.add(this.bats.mesh, this.sky.root, shade());
  }

  static async load(url: string): Promise<ManorView> {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const { scene } = await loader.loadAsync(url);
    const part = (name: string) => {
      const mesh = scene.getObjectByName(name);
      if (!(mesh instanceof Mesh)) {
        throw new Error(`${url} : il manque ${name}`);
      }
      return mesh;
    };
    const names = scene.children.map(({ name }) => name);
    return new ManorView(part, names, scene.userData as unknown as Life);
  }

  update(dt: number, world: World, eye: Object3D): void {
    this.time += dt;
    const { flash, dark, count } = thunderOf(world);
    this.light.flash.value = flash;
    this.light.power.value = this.current(dark, flash);
    this.look(eye);
    this.sky.root.position.copy(eye.position);
    this.sky.update(count, flash);
    this.rain.update(flash, eye);
    this.flames.update(eye, () => 0);
    this.clocks.update(dt, dark);
    // (du fond de la cour, les aiguilles ne se voient plus)
    this.clocks.mesh.visible = eye.position.z < 8;
    this.gazes.update(eye);
    this.bubbles.update(dt);
    this.bats.update(dt);
    // (personne n'est assis dessus ; il se balance quand même)
    this.rocker.rotation.x = Math.sin(this.time * 1.9) * 0.13;
  }

  private keep(mesh: Object3D, room: keyof typeof ROOMS): void {
    const { names } = this.life.sight;
    const bits = names.reduce(
      (all, name, i) => (ROOMS[room].test(name) ? all | (1 << i) : all),
      0,
    );
    this.chunks.push({ mesh, bits });
  }

  /** Le courant tremble avec la foudre, puis lâche quand elle le coupe */
  private current(dark: number, flash: number): number {
    const shiver = flash > 0.05 ? 0.55 + 0.45 * Math.sin(this.time * 71) : 1;
    return (1 - dark) * shiver;
  }

  /** Ne garde que les morceaux qu'on peut voir de là */
  private look({ position: { x, y, z } }: Object3D): void {
    const { x0, z0, wide, deep, cells } = this.life.sight;
    const [i, j] = [Math.floor(x - x0), Math.floor(z - z0)];
    const inside = i >= 0 && i < wide && j >= 0 && j < deep;
    const at = (storey(y) * deep + j) * wide + i;
    // (une case jamais visitée, ou les premiers instants : tout)
    const seen = (inside && this.time > 0.3 && cells[at]) || -1;
    for (const { mesh, bits } of this.chunks) {
      mesh.visible = (seen & bits) !== 0;
    }
  }
}

const isLoose = (name: string): boolean =>
  name === "rocker" || (PARTS as readonly string[]).includes(name);

/** Les ombres viennent des blocs : bien moins de triangles que le décor */
function shade(): Mesh {
  const solid = MANOR.blocks.filter(({ open, edge }) => !open && !edge);
  const boxes = solid.map((block) => blockGeometry(block));
  const mesh = new Mesh(
    mergeGeometries(boxes),
    new MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  boxes.forEach((box) => box.dispose());
  mesh.castShadow = true;
  return mesh;
}
