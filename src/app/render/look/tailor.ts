import {
  AnimationClip,
  type BufferGeometry,
  DataTexture,
  DoubleSide,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  Mesh,
  MeshPhysicalMaterial,
  Object3D,
  Points,
  SkinnedMesh,
  SRGBColorSpace,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import {
  BODIES,
  type BodyId,
  type Look,
  type Slot,
  sizeOf,
} from "../../sim/look";
import {
  type Catalog,
  type Choice,
  choicesOf,
  partsOf,
  shapeOf,
  type Size,
  tileOf,
} from "./catalog";
import { dye, type Pixels, rgbOf } from "./dye";
import type { Posed, Traces } from "./airs";
import { mold, perch } from "./face";
import { fuse, type Piece } from "./fuse";
import { enliven, type LiveFace } from "./live-face";
import { bodyOf, headSize, moldOf } from "./shape";

interface Part {
  readonly scene: Object3D;
  readonly meshes: readonly SkinnedMesh[];
  /** Les morceaux d'un visage, à assembler avant le reste (face.ts) */
  readonly face: Readonly<Partial<Record<FacePiece, BufferGeometry>>>;
  readonly paint: Pixels;
  readonly masks: readonly Pixels[];
  readonly animations: AnimationClip[];
}

/** La tête d'une forme, les écarts d'un trait, et ce qui se pose sur la peau */
const FACE_PIECES = ["face", "ecarts", "pose"] as const;
type FacePiece = (typeof FACE_PIECES)[number];

export interface Made {
  readonly scene: Object3D;
  readonly animations: AnimationClip[];
  /** Ce qui fait vivre son visage, s'il a été demandé */
  readonly face: LiveFace | null;
}

const shops = new Map<string, Promise<Tailor>>();

/** Le tailleur d'un corps, ouvert une seule fois ; un costaud partage celui des autres */
export function tailorOf(body: BodyId, base = partsOf(body)): Promise<Tailor> {
  let shop = shops.get(base);
  if (!shop) {
    shop = Tailor.open(base);
    // (un réseau coupé ne condamne pas la suite)
    shop.catch(() => shops.delete(base));
    shops.set(base, shop);
  }
  return shop;
}

/** Rend la mémoire des pièces chargées ; la suite les relira */
export const closeShops = (): void => shops.clear();

/** Assemble des personnages à partir des pièces d'un corps ; chacune n'est chargée qu'une fois */
export class Tailor {
  private readonly parts = new Map<string, Promise<Part>>();

  private constructor(
    private readonly base: string,
    readonly catalog: Catalog,
  ) {}

  static async open(base: string): Promise<Tailor> {
    const answer = await fetch(`${base}/pieces.json`);
    if (!answer.ok) {
      throw new Error(`Pièces introuvables : ${base}`);
    }
    return new Tailor(base, (await answer.json()) as Catalog);
  }

  /** `alive` : un visage qui peut cligner, sourire… pour les menus (sinon, rien ne s'ajoute) */
  async make(look: Look, alive = false): Promise<Made> {
    const { catalog } = this;
    const { texture: size } = catalog;
    const choices = choicesOf(look, catalog);
    const parts = await Promise.all(choices.map((choice) => this.part(choice)));

    const pixels = new Uint8Array(size[0] * size[1] * 4);
    choices.forEach(({ sheet, colors }, i) => {
      const { paint, masks } = parts[i]!;
      const wanted = sheet.canaux.map((channel) => rgbOf(colors[channel]));
      const tile = tileOf(catalog, sheet);
      dye(paint, masks, wanted, pixels, size[0], tile, sheet.couverture);
    });

    const cup = choices.find(({ sheet }) => sheet.tasse)?.sheet.tasse;
    const bare = choices.find(({ sheet }) => sheet.famille === "coiffure")
      ?.sheet.oreilles;
    const pieces: Piece[] = choices.flatMap(({ sheet }, i) =>
      parts[i]!.meshes.filter(
        ({ name }) => bare || !name.includes("oreilles"),
      ).map(({ geometry, skeleton }) => ({
        geometry,
        bones: skeleton.bones.map(({ name }) => name),
        tile: tileOf(catalog, sheet),
        cup: sheet.famille === "coiffure" ? cup : undefined,
        crown: CROWN.has(sheet.famille),
      })),
    );
    const head = headOf(choices, parts, catalog);
    pieces.push(...(head?.pieces ?? []));
    // (le corps apporte le squelette et les animations ; son maillage ne sert que de support)
    const body = parts[0]!;
    const scene = clone(body.scene) as Group;
    let mesh: SkinnedMesh | null = null;
    scene.traverse((object) => {
      mesh ??= object instanceof SkinnedMesh ? object : null;
    });
    const skinned = mesh as SkinnedMesh | null;
    if (!skinned) {
      throw new Error("Ce corps n'a pas de squelette");
    }
    const names = skinned.skeleton.bones.map(({ name }) => name);
    skinned.name = "cree";
    const shape = shapeOf(look, catalog);
    const mold = moldOf(shape, bodyOf(skinned));
    skinned.geometry = fuse(pieces, names, size, mold);
    const whole = broaden(scene, BODIES[look.body].broad);
    whole.scale.setScalar(sizeOf(shape));
    skinned.material = materialOf(pixels, size);
    const face =
      alive && head?.traces
        ? enliven(
            ...([skinned, head.pieces, head.posed, head.traces] as const),
            ...([size, headSize(shape)] as const),
          )
        : null;
    return { scene: whole, animations: body.animations, face };
  }

  private part({ id, sheet }: Choice): Promise<Part> {
    let part = this.parts.get(id);
    if (!part) {
      part = this.load(
        `${this.base}/${id}`,
        sheet.canaux.length + (sheet.couverture === undefined ? 0 : 1),
      );
      part.catch(() => this.parts.delete(id));
      this.parts.set(id, part);
    }
    return part;
  }

  /** `layers` : le nombre de masques, trois par image */
  private async load(url: string, layers: number): Promise<Part> {
    const [{ scene, animations }, paint, ...masks] = await Promise.all([
      new GLTFLoader().loadAsync(`${url}.glb`),
      pixelsOf(`${url}.peinture.webp`),
      pixelsOf(`${url}.masque1.webp`),
      ...(layers > 3 ? [pixelsOf(`${url}.masque2.webp`)] : []),
    ]);
    const meshes: SkinnedMesh[] = [];
    const face: Partial<Record<FacePiece, BufferGeometry>> = {};
    scene.traverse((object) => {
      if (object instanceof SkinnedMesh) {
        meshes.push(object);
      } else if (object instanceof Mesh || object instanceof Points) {
        const name = FACE_PIECES.find((one) => one === object.name);
        if (name) {
          face[name] = object.geometry as BufferGeometry;
        }
      }
    });
    return { scene, meshes, face, paint, masks, animations };
  }
}

/** Élargi d'un bloc, armes comprises : les mains restent ainsi sur ce qu'elles tiennent */
function broaden(scene: Group, [wide, deep]: readonly [number, number]): Group {
  if (wide === 1 && deep === 1) {
    return scene;
  }
  scene.scale.set(wide, 1, deep);
  return new Group().add(scene);
}

/** Ce qui part avec la tête, même les cheveux qui descendent sur les épaules */
const CROWN: ReadonlySet<string> = new Set(["barbe", "coiffure", "chapeau"]);

interface Head {
  /** La peau, puis ce qu'elle porte */
  readonly pieces: readonly Piece[];
  readonly posed: readonly Posed[];
  readonly traces: Traces | null;
}

/** La tête : la forme moulée par les traits, et ce qu'elle porte */
function headOf(
  choices: readonly Choice[],
  parts: readonly Part[],
  catalog: Catalog,
): Head | null {
  const base = choices.findIndex((_, i) => parts[i]!.face.face);
  if (base < 0) {
    return null;
  }
  // (tout ce qui est sur la tête se déplie dans la place du visage)
  const tile = tileOf(catalog, choices[base]!.sheet);
  const shifts = parts.flatMap(({ face }) => face.ecarts ?? []);
  const skin = mold(parts[base]!.face.face!, shifts);
  const posed = parts.flatMap(({ face: { pose } }, i): Posed[] =>
    pose
      ? [{ geometry: pose, lashes: choices[i]!.sheet.famille === "yeux" }]
      : [],
  );
  const held = posed.map(({ geometry }) => perch(geometry, skin));
  const pieces = [skin, ...held].map((geometry) => ({
    ...{ geometry, tile },
    bones: ["head"],
    crown: true,
  }));
  return { pieces, posed, traces: tracesOf(choices) };
}

/** Les mesures des yeux et de la bouche ; nul si ces pièces n'en ont pas */
function tracesOf(choices: readonly Choice[]): Traces | null {
  const of = (slot: Slot) =>
    choices.find(({ sheet }) => sheet.famille === slot)?.sheet.trace;
  const [eye, mouth] = [of("yeux"), of("bouche")];
  return eye && mouth ? ({ eye, mouth } as unknown as Traces) : null;
}

async function pixelsOf(url: string): Promise<Pixels> {
  const answer = await fetch(url);
  if (!answer.ok) {
    throw new Error(`Image introuvable : ${url}`);
  }
  const bitmap = await createImageBitmap(await answer.blob(), {
    colorSpaceConversion: "none",
  });
  const { width, height } = bitmap;
  const context = new OffscreenCanvas(width, height).getContext("2d", {
    willReadFrequently: true,
  })!;
  context.drawImage(bitmap, 0, 0);
  bitmap.close();
  return context.getImageData(0, 0, width, height);
}

function materialOf(
  pixels: Uint8Array,
  [wide, high]: Size,
): MeshPhysicalMaterial {
  const map = new DataTexture(pixels, wide, high);
  map.colorSpace = SRGBColorSpace;
  map.magFilter = LinearFilter;
  map.minFilter = LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  // (les réglages des personnages de la troupe)
  return new MeshPhysicalMaterial({
    map,
    side: DoubleSide,
    roughness: 0.9,
    metalness: 0,
    specularIntensity: 0.3,
  });
}
