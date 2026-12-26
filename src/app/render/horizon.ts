import {
  BufferAttribute,
  BufferGeometry,
  Color,
  type DataTexture,
  Group,
  Mesh,
  type MeshBasicMaterial,
  MeshBasicNodeMaterial,
  type MeshLambertMaterial,
  MeshLambertNodeMaterial,
  NearestFilter,
  type Node,
  SRGBColorSpace,
  Texture,
} from "three/webgpu";
import {
  attribute,
  cameraPosition,
  color,
  float,
  mix,
  normalWorld,
  output,
  positionWorld,
  smoothstep,
  step,
  texture,
  uv,
  vec2,
  vec3,
  vec4,
} from "three/tsl";
import type { Blueprint, Horizon as Around, Side } from "../craft/blueprint";
import { shiftOf } from "../craft/build-room";
import { Lattice } from "../craft/lattice";
import { CLIFF, horizonOf as aroundOf, sheer, voidsOf } from "../craft/rims";
import { groundOf } from "./avenue/ground";
import { inSight } from "./avenue/sight";
import { type Edges, desert, mesas } from "./desert";
import { disposeTree } from "./dispose";
import { type FarFile, type Model, readFar } from "./horizon-file";
import { type Earth, earthOf, roofOf } from "./horizon-ground";
import { type Prop, type Spot, layOut } from "./horizon-layout";
import { STREET, Site } from "./horizon-site";
import {
  type Hour,
  type Mood,
  type Setting,
  type Weather,
  craftMood,
  windowsOf,
} from "./moods";
import { SOAKED } from "./rain";
import { cliffOf, soilOf } from "./soils";

/** Le lointain d'une carte, et la matière de son sol */
export interface Horizon {
  readonly root: Group;
  /** Le terrain de la carte prend la même : le lointain le continue */
  readonly ground: Texture;
  /** Le ciel doit suivre l'œil : ce lointain va plus loin que lui */
  readonly wide: boolean;
  /** Suit l'heure et le temps ; `veil` : la force d'une tempête, de 0 à 1 */
  follow(setting: Setting, veil: Node<"float">): void;
  dispose(): void;
}

/** Où sont ces fichiers ; rien pour le désert, dessiné ici. Une avenue a ceux de la tour */
export const farFile = (era: Around): string =>
  `assets/horizons/${era === "avenue" ? "tower" : era}.glb`;

/** Reçoit un lointain ; remplacé dans les tests */
export type FetchFar = (era: Around) => Promise<ArrayBuffer>;
const fetchFar: FetchFar = async (era) => {
  const answer = await fetch(farFile(era));
  if (!answer.ok) {
    throw new Error(`Horizon introuvable : ${era} (${answer.status})`);
  }
  return answer.arrayBuffer();
};

/** Le plus clair d'une teinte (design/horizons/horizons.py) */
const BRIGHT = 1.4;
/** La brume prend le lointain un peu plus tard que le reste ; une ville sous un toit, bien plus tard */
const CLEAR: Readonly<Record<Around, number>> = {
  ...{ town: 1, castle: 1.25, tower: 1.75, alley: 1.35 },
  ...{ planet: 1.2, manor: 1.15, avenue: 1.45 },
};
/** La façade de la tour, sous la carte : une matière tous les 14 m */
const FLOORS = 14;

/** Le lointain d'une carte, et la matière de son sol ; le désert si le fichier manque */
export async function horizonOf(
  era: Around | undefined,
  edges: Edges,
  open: readonly Side[],
  load: FetchFar = fetchFar,
): Promise<Horizon> {
  if (era === undefined || era === "town") {
    return new Desert(edges, open);
  }
  try {
    const file = readFar(await load(era));
    return new Faraway(new Site(era, edges, open), file, await imageOf(file));
  } catch (error) {
    console.warn(error);
    // (en ville, rien n'a dessiné la falaise de la carte)
    return new Desert(edges, open, sheer(era));
  }
}

/** Celui de cette carte, tel qu'elle est posée dans le monde */
export function horizonFor(plan: Blueprint): Promise<Horizon> {
  const { bounds } = new Lattice(plan);
  const [dx, dz] = shiftOf({ bounds });
  const [left, back] = [bounds.x + dx, bounds.z + dz];
  const edges = { left, back, right: left + bounds.w, front: back + bounds.d };
  return horizonOf(aroundOf(plan), edges, voidsOf(plan));
}

/** La planche, telle quelle : la moindre conversion abîmerait son alpha */
async function imageOf({ image }: FarFile): Promise<Texture> {
  const map = new Texture(
    await createImageBitmap(new Blob([image], { type: "image/webp" }), {
      ...{ premultiplyAlpha: "none", colorSpaceConversion: "none" },
    }),
  );
  map.flipY = false;
  map.magFilter = NearestFilter;
  map.colorSpace = SRGBColorSpace;
  map.needsUpdate = true;
  return map;
}

/** La même matière que le terrain, et de la roche là où il tombe à pic */
function earthMesh(earth: Earth, soil: Texture, cliff: Texture): Mesh {
  const shared = new BufferGeometry();
  shared.setAttribute("position", new BufferAttribute(earth.places, 3));
  shared.setIndex(new BufferAttribute(earth.index, 1));
  // (une normale par facette : calculée par pixel, elle sèmerait des points sur les arêtes)
  const geometry = shared.toNonIndexed();
  geometry.computeVertexNormals();
  return new Mesh(geometry, earthMatter(soil, cliff, false));
}

function earthMatter(
  soil: Texture,
  cliff: Texture,
  wet: boolean,
): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial();
  const { x, y, z } = positionWorld;
  const flat = texture(soil, positionWorld.xz.div(2)).rgb;
  const across = normalWorld.x.abs().greaterThan(normalWorld.z.abs());
  // (de grandes strates, plus sombres vers le bas : comme la falaise de la carte)
  const deep = y.div(-CLIFF).clamp(0, 1).mul(-0.22).add(0.82);
  const steep = texture(cliff, vec2(across.select(z, x), y).div(5)).rgb;
  const level = step(0.62, normalWorld.y);
  const damp = wet ? flat.mul(vec3(...SOAKED)) : flat;
  material.colorNode = mix(steep.mul(deep), damp, level);
  return material;
}

/** Le désert de la ville, et son sol en contrebas du côté d'un vide */
class Desert implements Horizon {
  readonly root = new Group();
  readonly wide = false;
  readonly ground = soilOf("town");
  private readonly far: Mesh;
  private readonly earth: Mesh;
  private readonly cliff: DataTexture | null = null;

  constructor(edges: Edges, open: readonly Side[], bare = false) {
    if (open.length === 0) {
      this.earth = desert(edges);
      this.far = mesas(0);
    } else {
      this.cliff = cliffOf("town");
      const site = new Site("town", edges, open);
      this.earth = earthMesh(earthOf(site, bare), this.ground, this.cliff);
      this.far = mesas(0, (x, z) => (site.past(x, z) > 0 ? -CLIFF : 0));
    }
    this.root.add(this.earth, this.far);
  }

  follow(setting: Setting, veil: Node<"float">): void {
    const { hour = "dusk", weather = "clear" } = setting;
    const fade = FADES[weather][hour];
    if (fade) {
      this.fade(fade, craftMood(setting).haze![0], veil);
    }
    if (weather === "rain") {
      // (le désert est mouillé comme le terrain, qui le continue)
      if (this.cliff) {
        (this.earth.material as MeshLambertNodeMaterial).dispose();
        this.earth.material = earthMatter(this.ground, this.cliff, true);
      } else {
        const { material } = this.earth as Mesh<never, MeshLambertMaterial>;
        material.color = new Color(...SOAKED);
      }
    }
  }

  dispose(): void {
    disposeTree(this.root);
    this.ground.dispose();
    this.cliff?.dispose();
  }

  /** Repeint les plateaux du lointain : la nuit les noie, une tempête les efface */
  private fade(
    [toward, share]: readonly [string, number],
    haze: string,
    veil: Node<"float">,
  ): void {
    (this.far.material as MeshBasicMaterial).dispose();
    const material = new MeshBasicNodeMaterial({ fog: false });
    const kept = attribute<"vec3">("color", "vec3");
    material.colorNode = mix(
      mix(kept, color(toward), share),
      color(haze),
      veil,
    );
    this.far.material = material;
  }
}

/** Vers quelle couleur les plateaux du désert s'effacent, et de combien */
const FADES: Record<Weather, Record<Hour, readonly [string, number] | null>> = {
  clear: {
    ...{ day: ["#cfdadb", 0.3], dusk: null, night: ["#222b55", 0.965] },
  },
  rain: {
    day: ["#93a1ab", 0.9],
    ...{ dusk: ["#8f7485", 0.88], night: ["#1a2136", 0.97] },
  },
  sand: {
    day: ["#dcb983", 0.55],
    ...{ dusk: ["#d48f55", 0.5], night: ["#403640", 0.95] },
  },
};

/** Un des cinq autres lointains : ses objets d'un seul maillage, et son sol d'un autre */
class Faraway implements Horizon {
  readonly root = new Group();
  readonly wide = true;
  readonly ground: DataTexture;
  private readonly cliff: DataTexture;
  private readonly earth: Mesh;
  private readonly things: Mesh;
  private readonly era: Around;

  constructor(
    site: Site,
    file: FarFile,
    private readonly map: Texture,
  ) {
    const { era } = site;
    this.era = era;
    this.ground = soilOf(era);
    this.cliff = cliffOf(era);
    const roof = era === "tower" ? roofOf(site) : null;
    const street = era === "avenue" ? groundOf(site, file.models) : null;
    const earth = roof?.earth ?? street?.roads ?? earthOf(site);
    this.earth = earthMesh(earth, this.ground, this.cliff);
    const props = new Map(
      [...file.models].map(([name, model]) => [name, propOf(model)]),
    );
    const parts = layOut(site, props).map((spot) => {
      const part = placed(file.models.get(spot.name)!, spot);
      // (de la rue, on ne voit ni le dos ni le toit des immeubles)
      return street ? inSight(part, site.edges, spot.y === -CLIFF) : part;
    });
    if (street) {
      parts.push(inSight(street.tiles, site.edges, true));
    }
    if (roof) {
      parts.push(facade(file.models.get("facade")!, roof.edges));
    }
    this.things = new Mesh(joined(parts), new MeshLambertNodeMaterial());
    this.things.frustumCulled = false;
    this.earth.frustumCulled = false;
    this.root.add(this.earth, this.things);
    this.follow({}, float(0));
  }

  follow(setting: Setting, veil: Node<"float">): void {
    const mood = craftMood(setting);
    const wet = setting.weather === "rain";
    for (const mesh of [this.earth, this.things]) {
      (mesh.material as MeshLambertNodeMaterial).dispose();
    }
    this.earth.material = earthMatter(this.ground, this.cliff, wet);
    this.things.material = this.matter(setting, mood, veil);
  }

  dispose(): void {
    disposeTree(this.root);
    [this.ground, this.cliff, this.map].forEach((one) => one.dispose());
    (this.map.image as Partial<ImageBitmap> | null)?.close?.();
  }

  /** Une fenêtre brille d'elle-même le soir, et reflète le ciel le jour */
  private matter(
    setting: Setting,
    mood: Mood,
    veil: Node<"float">,
  ): MeshLambertNodeMaterial {
    const material = new MeshLambertNodeMaterial({ fog: false });
    const { glow, glass } = windowsOf(setting);
    const sheet = texture(this.map, uv());
    const lamp = float(1)
      .sub(sheet.a)
      .mul(4 / 3)
      .clamp(0, 1);
    const tint = attribute<"vec4">("color", "vec4").rgb.mul(BRIGHT);
    const paint = sheet.rgb.mul(tint);
    // (une enseigne brille moins qu'une fenêtre, et garde ses couleurs le jour)
    const pane = smoothstep(0.75, 0.88, lamp).mul(glass[1]);
    material.colorNode = mix(paint, color(glass[0]), pane);
    material.emissiveNode = sheet.rgb.mul(lamp).mul(glow);
    const [tone, near, far] = mood.haze!;
    const reach = CLEAR[this.era];
    const haze = positionWorld
      .distance(cameraPosition)
      .sub(near)
      .div(far * reach - near)
      .clamp(0, 1);
    // (une lampe perce la brume)
    const seen = haze.mul(float(1).sub(lamp.mul(Math.min(0.35, glow * 0.35))));
    material.outputNode = vec4(
      mix(output.rgb, color(tone), mix(seen, float(1), veil)),
      1,
    );
    return material;
  }
}

/** Les mesures d'un objet, pour le ranger */
export function propOf({ places }: Model): Prop {
  const box = { left: 0, right: 0, back: 0, front: 0 };
  let reach = 0;
  for (let i = 0; i < places.length; i += 3) {
    const [x, z] = [places[i]!, places[i + 2]!];
    reach = Math.max(reach, Math.hypot(x, z));
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.back = Math.min(box.back, z);
    box.front = Math.max(box.front, z);
  }
  return { reach, box, triangles: places.length / 9 };
}

/** Un objet à sa place : déplacé et tourné, jamais étiré */
export function placed({ places, ...rest }: Model, spot: Spot): Model {
  const [cos, sin] = [Math.cos(spot.turn), Math.sin(spot.turn)];
  const moved = new Float32Array(places.length);
  for (let i = 0; i < places.length; i += 3) {
    const [x, z] = [places[i]!, places[i + 2]!];
    moved[i] = spot.x + x * cos + z * sin;
    moved[i + 1] = spot.y + places[i + 1]!;
    moved[i + 2] = spot.z - x * sin + z * cos;
  }
  return { places: moved, ...rest };
}

/** Les quatre façades de la tour, du toit à la rue, en carreaux d'une matière */
function facade({ uvs, tints }: Model, edges: Edges): Model {
  const { left, right, back, front } = edges;
  // (les coins de sa matière : en bas à gauche, en bas à droite, en haut à droite)
  const corner = (k: number) => [uvs[2 * k]!, uvs[2 * k + 1]!] as const;
  const [a, b, c] = [corner(0), corner(1), corner(2)];
  const places: number[] = [];
  const sheet: number[] = [];
  const rows = Math.round(-STREET / FLOORS);
  for (const [x0, z0, x1, z1] of [
    ...([
      [left, front, right, front],
      [right, front, right, back],
      [right, back, left, back],
      [left, back, left, front],
    ] as const),
  ]) {
    const long = Math.hypot(x1 - x0, z1 - z0);
    const columns = Math.max(1, Math.round(long / FLOORS));
    const at = (i: number, j: number) => [
      x0 + ((x1 - x0) * i) / columns,
      -0.02 + ((STREET + 0.02) * (rows - j)) / rows,
      z0 + ((z1 - z0) * i) / columns,
    ];
    for (let i = 0; i < columns; i++) {
      for (let j = 0; j < rows; j++) {
        const [p, q] = [at(i, j), at(i + 1, j)];
        const [r, s] = [at(i + 1, j + 1), at(i, j + 1)];
        places.push(...p, ...q, ...r, ...p, ...r, ...s);
        sheet.push(...a, ...b, ...c, ...a, ...c, a[0], c[1]);
      }
    }
  }
  return {
    places: new Float32Array(places),
    uvs: new Uint16Array(sheet),
    tints: new Uint8Array((places.length / 3) * 4).fill(tints[0]!),
  };
}

function joined(parts: readonly Model[]): BufferGeometry {
  const count = parts.reduce((sum, { places }) => sum + places.length / 3, 0);
  const places = new Float32Array(3 * count);
  const uvs = new Uint16Array(2 * count);
  const tints = new Uint8Array(4 * count);
  let at = 0;
  for (const part of parts) {
    places.set(part.places, 3 * at);
    uvs.set(part.uvs, 2 * at);
    tints.set(part.tints, 4 * at);
    at += part.places.length / 3;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(places, 3));
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2, true));
  geometry.setAttribute("color", new BufferAttribute(tints, 4, true));
  geometry.computeVertexNormals();
  return geometry;
}
