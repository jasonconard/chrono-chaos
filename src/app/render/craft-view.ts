import {
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  MeshLambertNodeMaterial,
  NearestFilter,
  type Node,
  type Object3D,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  Vector3,
} from "three/webgpu";
import {
  attribute,
  mix,
  positionWorld,
  texture,
  uniform,
  uv,
  vec3,
} from "three/tsl";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { BRIGHT, shine } from "../craft/bake";
import { shiftOf } from "../craft/build-room";
import { Lattice } from "../craft/lattice";
import type { Assembly } from "../craft/workshop";
import type { Zone } from "../craft/weld";
import type { Craft } from "../game/craft";
import type { Block } from "../sim/room";
import type { World } from "../sim/world";
import { CraftCrew } from "./craft-crew";
import { KIT } from "./kit-files";
import { CraftSky } from "./craft-sky";
import type { Decor } from "./decor";
import { LAMPLIGHT, craftMood } from "./moods";
import { pixelTexture } from "./pixel-textures";
import { blockGeometry } from "./room-view";
import { shadowOnly } from "./shadow-only";

/** Ce qu'il reste du ciel au fond d'une pièce sans fenêtre : on y voit encore */
const INDOORS = 0.16;

/**
 * Une carte faite de modules : soudée et éclairée sur l'appareil par quelques ouvriers
 * (craft/), puis dessinée d'une seule matière, un maillage par carré de 16 m.
 */
export class CraftView implements Decor {
  readonly root = new Group();
  onNoise: Decor["onNoise"] = null;
  private readonly power = [uniform(1), uniform(1), uniform(1)] as const;
  private readonly sky: CraftSky;

  private constructor(
    private readonly craft: Craft,
    { zones, ground, shade, blocks, of }: Assembly,
    light: Float32Array,
    map: Texture,
  ) {
    const { bounds } = new Lattice(craft.plan);
    const [dx, dz] = shiftOf({ bounds });
    const [left, back] = [bounds.x + dx, bounds.z + dz];
    const edges = {
      left,
      back,
      right: left + bounds.w,
      front: back + bounds.d,
    };
    this.sky = new CraftSky(craft.plan.mood, edges, blocks);
    const material = this.material(texture(map, uv()).rgb);
    const sand = this.material(
      texture(pixelTexture("sand"), positionWorld.xz.div(2)).rgb,
    );
    const add = (zone: Zone, i: number, matter: MeshLambertNodeMaterial) => {
      if (zone.count > 0) {
        const mesh = new Mesh(geometryOf(zone, of[i]!, light), matter);
        mesh.receiveShadow = true;
        this.root.add(mesh);
      }
    };
    zones.forEach((zone, i) => add(zone, i, material));
    add(ground, zones.length, sand);
    this.root.add(...shadows(shade, blocks), this.sky.root);
  }

  static async load(craft: Craft): Promise<CraftView> {
    const { report, plan } = craft;
    const start = performance.now();
    const [kit, map] = await Promise.all([
      fetch(`${KIT}.glb`).then((answer) => answer.arrayBuffer()),
      new TextureLoader().loadAsync(`${KIT}.webp`),
    ]);
    map.magFilter = NearestFilter;
    map.colorSpace = SRGBColorSpace;
    map.flipY = false;
    report.fetch = performance.now() - start;
    const crew = new CraftCrew();
    try {
      const made = await crew.assemble(plan, kit);
      const lit = performance.now();
      // (le même soleil que l'ombre en temps réel : stage.ts)
      const sun = new Vector3(...craftMood(plan.mood).from).normalize();
      const light = await crew.light(made, [sun.x, sun.y, sun.z]);
      const done = performance.now();
      const view = new CraftView(craft, made, light, map);
      const { zones, ground, samples, lamps, times } = made;
      Object.assign(report, {
        ...{ read: times.read, weld: times.weld, light: done - lit },
        upload: performance.now() - done,
        ...{ workers: crew.size, points: samples.count, lamps: lamps.length },
        triangles: [...zones, ground].reduce(
          (sum, { index }) => sum + index.length / 3,
          0,
        ),
      });
      return view;
    } finally {
      crew.dismiss();
    }
  }

  update(dt: number, world: World, eye: Object3D): void {
    this.sky.update(dt, world, eye);
    this.craft.power.forEach((on, k) => {
      const now = this.power[k]!;
      now.value += (on - now.value) * 0.2;
    });
  }

  /**
   * La matière reçoit le vrai soleil et son ombre. Le ciel, lui, est réduit à ce que le
   * sommet en voit (`aoNode` ne touche que la lumière ambiante), et les lampes
   * s'ajoutent par circuit : en éteindre un ne coûte qu'un nombre.
   */
  private material(paint: Node<"vec3">): MeshLambertNodeMaterial {
    const material = new MeshLambertNodeMaterial();
    const kept = attribute<"vec4">("color", "vec4");
    const lamp = attribute<"vec4">("lamp", "vec4");
    const tone = attribute<"vec4">("tone", "vec4");
    const color = this.sky.soak(paint.mul(kept.rgb));
    const lamplight = BRIGHT * LAMPLIGHT[this.craft.plan.mood?.hour ?? "dusk"];
    const [one, two, three] = this.power;
    const glow = lamp.x
      .mul(lamp.x)
      .mul(one)
      .add(lamp.y.mul(lamp.y).mul(two))
      .add(lamp.z.mul(lamp.z).mul(three));
    material.colorNode = color;
    material.aoNode = mix(INDOORS, 1, kept.a);
    material.emissiveNode = color.mul(vec3(tone.rgb)).mul(glow.mul(lamplight));
    return material;
  }
}

function geometryOf(
  zone: Zone,
  of: Uint32Array,
  light: Float32Array,
): BufferGeometry {
  const geometry = new BufferGeometry();
  const { colors, lamps, tones } = shine(zone, of, light);
  const add = (
    name: string,
    array: Float32Array | Int8Array | Uint8Array | Uint16Array,
    size: number,
  ) =>
    geometry.setAttribute(
      name,
      new BufferAttribute(array, size, !(array instanceof Float32Array)),
    );
  add("position", zone.places, 3);
  add("normal", zone.normals, 4);
  add("uv", zone.uvs, 2);
  add("color", colors, 4);
  add("lamp", lamps, 4);
  add("tone", tones, 4);
  geometry.setIndex(new BufferAttribute(zone.index, 1));
  return geometry;
}

/** L'ombre de toute la carte en deux dessins : les blocs, et ce qu'ils ne disent pas */
function shadows(
  { places, index }: Assembly["shade"],
  blocks: readonly Block[],
): Mesh[] {
  const fine = new BufferGeometry();
  fine.setAttribute("position", new BufferAttribute(places, 3));
  fine.setIndex(new BufferAttribute(index, 1));
  const parts = blocks
    .filter(({ open, edge }) => !open && !edge)
    .map(blockGeometry);
  const solid = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());
  return [shadowOnly(fine), shadowOnly(solid)];
}
