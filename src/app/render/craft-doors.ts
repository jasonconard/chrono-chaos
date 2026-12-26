import {
  BufferAttribute,
  BufferGeometry,
  Group,
  InstancedBufferAttribute,
  type Material,
  Mesh,
} from "three/webgpu";
import { BRIGHT, STRIDE, type Samples, TONE } from "../craft/bake";
import type { Blueprint, Era } from "../craft/blueprint";
import { shiftOf } from "../craft/build-room";
import {
  type Doorway,
  HINGE,
  TALL,
  doorsOf,
  lightAround,
} from "../craft/doors";
import { type Dress, DRESSES } from "../craft/dresses";
import { readKit } from "../craft/kit";
import { Lattice } from "../craft/lattice";
import type { Layout } from "../craft/sheets";
import { type Zone, weld } from "../craft/weld";
import type { Fighter } from "../sim/fighter";
import { fetchKit, kitFiles } from "./kit-files";
import { SwingDoors } from "./swing-doors";

/** Passages dessinés d'un coup : deux battants chacun, 64 copies au plus (racks.ts) */
const SET = 32;

/** L'habillage dont un battant prend les couleurs, dans chaque univers */
const leafDress = (era: Era): Dress =>
  Object.values(DRESSES).find((dress) => dress.era === era) ??
  DRESSES["saloon"]!;

const known = new Map<string, Promise<Zone>>();
/** Un battant de cet univers, qu'on ne va chercher qu'une fois, et seulement s'il sert */
function leafZone(door: Doorway, layout: Layout) {
  const { era = "town", form, leaf: paint } = door;
  const key = [kindOf(door), ...layout.eras].join();
  let leaf = known.get(key);
  if (!leaf) {
    leaf = fetchKit(kitFiles([era], false)).then((file) => {
      const place = { x: 0, y: 0, z: 0, turn: 0 };
      const base = leafDress(era);
      const paints = { ...base.paints, ...(paint && { leaf: paint }) };
      const one = {
        piece: "battant",
        ...place,
        dress: { ...base, form, paints },
      };
      return weld([one], readKit(file), Infinity, layout)[0]!;
    });
    known.set(key, leaf);
    leaf.catch(() => known.delete(key));
  }
  return leaf;
}

/** Ceux qui se dessinent ensemble : même forme, même matière */
const kindOf = ({ era = "town", form, leaf = [] as never }: Doorway): string =>
  [era, form, ...leaf].join();

/** Des battants pareils, et la lumière de chacun : elle va avec la copie, pas avec la forme */
interface Batch {
  readonly doors: readonly Doorway[];
  readonly swing: SwingDoors;
  readonly color: InstancedBufferAttribute;
  readonly lamp: InstancedBufferAttribute;
  readonly tone: InstancedBufferAttribute;
}

/**
 * Les battants de saloon d'une carte faite de modules. Ils bougent : ils ne sont donc ni
 * soudés ni éclairés avec le reste, et prennent la matière de la carte.
 */
export class CraftDoors {
  readonly root = new Group();
  /** Quelqu'un arrive dans des battants */
  onPush: ((x: number, z: number) => void) | null = null;
  private readonly batches: readonly Batch[];

  private constructor(
    doors: readonly Doorway[],
    leaves: ReadonlyMap<string, Zone>,
    matter: Material,
  ) {
    // (ceux des bâtiments sont plus grands : ils se dessinent ensemble)
    this.batches = [...leaves].flatMap(([kind, leaf]) =>
      [false, true].flatMap((tall) => {
        const same = doors.filter(
          (door) => !!door.tall === tall && kindOf(door) === kind,
        );
        return Array.from({ length: Math.ceil(same.length / SET) }, (_, k) =>
          batchOf(same.slice(SET * k, SET * (k + 1)), leaf, matter),
        );
      }),
    );
    for (const { swing } of this.batches) {
      swing.onPush = (x, z) => this.onPush?.(x, z);
      this.root.add(swing.root);
    }
  }

  /** `matter` : la matière de la carte (craft-view.ts), et `layout` l'image dont elle vient */
  static async load(
    plan: Blueprint,
    samples: Samples,
    light: Float32Array,
    matter: Material,
    layout: Layout,
  ): Promise<CraftDoors> {
    const lattice = new Lattice(plan);
    const [dx, dz] = shiftOf(lattice);
    const doors = doorsOf(lattice).map((door) => ({
      ...door,
      ...{ x: door.x + dx, z: door.z + dz },
    }));
    const kinds = new Map(doors.map((door) => [kindOf(door), door]));
    const leaves = await Promise.all(
      [...kinds].map(
        async ([kind, door]) => [kind, await leafZone(door, layout)] as const,
      ),
    );
    const made = new CraftDoors(doors, new Map(leaves), matter);
    made.shine(samples, light);
    return made;
  }

  /** Une nouvelle lumière : chaque battant prend celle des murs d'à côté */
  shine(samples: Samples, light: Float32Array): void {
    for (const { doors, color, lamp, tone } of this.batches) {
      const around = lightAround(doors, samples, light);
      for (let leaf = 0; leaf < 2 * doors.length; leaf++) {
        const s = STRIDE * (leaf >> 1);
        // (rangée comme celle des sommets : shine, dans bake.ts)
        color.setXYZW(leaf, 1, 1, 1, around[s]!);
        const lit = [1, 2, 3, 4].map((k) =>
          Math.sqrt(Math.min(1, around[s + k]! / BRIGHT)),
        ) as [number, number, number, number];
        lamp.setXYZW(leaf, ...lit);
        const [red, green, blue] = around.subarray(s + TONE);
        tone.setXYZW(leaf, red!, green!, blue!, 0);
      }
      color.needsUpdate = lamp.needsUpdate = tone.needsUpdate = true;
    }
  }

  update(dt: number, fighters: readonly Fighter[]): void {
    for (const { swing } of this.batches) {
      swing.update(dt, fighters);
    }
  }
}

function batchOf(
  doors: readonly Doorway[],
  { places, normals, uvs, index }: Zone,
  matter: Material,
): Batch {
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(places, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 4, true));
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2, true));
  geometry.setIndex(new BufferAttribute(index, 1));
  const own = (name: string) => {
    const bytes = new Uint8Array(4 * 2 * SET);
    const attribute = new InstancedBufferAttribute(bytes, 4, true);
    geometry.setAttribute(name, attribute);
    return attribute;
  };
  const light = {
    ...{ color: own("color"), lamp: own("lamp"), tone: own("tone") },
  };
  const leaf = new Mesh(geometry, matter);
  leaf.castShadow = leaf.receiveShadow = true;
  const tall = doors[0]!.tall;
  if (tall) {
    leaf.scale.fromArray(TALL.scale);
  }
  const swing = new SwingDoors(leaf, doors, tall ? TALL.half : HINGE);
  return { doors, swing, ...light };
}
