import {
  AnimationClip,
  DataTexture,
  DoubleSide,
  Group,
  LinearFilter,
  LinearMipmapLinearFilter,
  MeshPhysicalMaterial,
  Object3D,
  SkinnedMesh,
  SRGBColorSpace,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { type Catalog, type Design, choicesOf } from "./catalog";
import { dye, type Pixels, rgbOf } from "./dye";
import { fuse, type Piece } from "./fuse";

interface Part {
  readonly scene: Object3D;
  readonly meshes: readonly SkinnedMesh[];
  readonly paint: Pixels;
  readonly masks: readonly Pixels[];
  readonly animations: AnimationClip[];
}

/** Temps passé à chaque étape de l'assemblage (ms) */
export interface Times {
  load: number;
  dye: number;
  fuse: number;
}

export interface Created {
  readonly scene: Object3D;
  readonly animations: AnimationClip[];
  readonly triangles: number;
  readonly times: Times;
}

/** Assemble des personnages à partir des pièces ; chaque pièce n'est chargée qu'une fois */
export class Creator {
  private readonly parts = new Map<string, Promise<Part>>();

  private constructor(
    private readonly base: string,
    readonly catalog: Catalog,
  ) {}

  static async open(base: string): Promise<Creator> {
    const answer = await fetch(`${base}/pieces.json`);
    return new Creator(base, (await answer.json()) as Catalog);
  }

  async create(design: Design): Promise<Created> {
    const { catalog } = this;
    const { texture: size, tuiles } = catalog;
    const started = performance.now();
    const choices = choicesOf(design, catalog);
    const parts = await Promise.all(choices.map(({ id }) => this.part(id)));
    const loaded = performance.now();

    const pixels = new Uint8Array(size * size * 4);
    choices.forEach(({ sheet, colors }, i) => {
      const { paint, masks } = parts[i]!;
      const wanted = sheet.canaux.map((channel) => rgbOf(colors[channel]));
      dye(paint, masks, wanted, pixels, size, tuiles[sheet.famille]);
    });
    const dyed = performance.now();

    const cup = choices.find(({ sheet }) => sheet.tasse)?.sheet.tasse;
    const bare = choices.find(({ sheet }) => sheet.famille === "coiffure")
      ?.sheet.oreilles;
    const pieces: Piece[] = choices.flatMap(({ sheet: { famille } }, i) =>
      parts[i]!.meshes
        .filter(({ name }) => bare || !name.includes("oreilles"))
        .map((mesh) => ({
          mesh,
          tile: tuiles[famille],
          cup: famille === "coiffure" ? cup : undefined,
        })),
    );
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
    skinned.geometry = fuse(pieces, names, size);
    skinned.material = materialOf(pixels, size);
    const done = performance.now();
    return {
      scene,
      animations: body.animations,
      triangles: skinned.geometry.index!.count / 3,
      times: {
        load: loaded - started,
        dye: dyed - loaded,
        fuse: done - dyed,
      },
    };
  }

  private part(id: string): Promise<Part> {
    let part = this.parts.get(id);
    if (!part) {
      part = this.load(`${this.base}/${id}`);
      this.parts.set(id, part);
    }
    return part;
  }

  private async load(url: string): Promise<Part> {
    const [{ scene, animations }, paint, ...masks] = await Promise.all([
      new GLTFLoader().loadAsync(`${url}.glb`),
      pixelsOf(`${url}.peinture.webp`),
      pixelsOf(`${url}.masque1.webp`),
      pixelsOf(`${url}.masque2.webp`),
    ]);
    const meshes: SkinnedMesh[] = [];
    scene.traverse((object) => {
      if (object instanceof SkinnedMesh) {
        meshes.push(object);
      }
    });
    return { scene, meshes, paint, masks, animations };
  }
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

function materialOf(pixels: Uint8Array, size: number): MeshPhysicalMaterial {
  const map = new DataTexture(pixels, size, size);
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
