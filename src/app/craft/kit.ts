import type { Slot } from "./dresses";

/** Une partie d'une pièce, d'une seule matière */
export interface KitPart {
  /** Un emplacement à habiller, une enseigne, ou un objet déjà peint (`planche`) */
  readonly slot: Slot | "sign" | "planche";
  readonly count: number;
  readonly places: Float32Array;
  readonly normals: Float32Array;
  /** En mètres, sauf `sign` (l'image entière) et `planche` (sa place sur la planche) */
  readonly uvs: Float32Array;
  /** La teinte peinte, 0 à 255 ; nulle pour ce qui s'habille */
  readonly tints: Uint8Array | null;
  readonly index: Uint32Array;
  /** Un mètre de large au plus : la matière peut se décaler d'un mètre */
  readonly narrow: boolean;
}

/** Les pièces d'un univers, par nom */
export type Kit = ReadonlyMap<string, readonly KitPart[]>;

/** Ce que le fichier du kit contient (glTF binaire, sans image) */
interface Gltf {
  readonly nodes: readonly { name: string; mesh: number }[];
  readonly materials: readonly { name: string }[];
  readonly meshes: readonly {
    readonly primitives: readonly {
      readonly attributes: Readonly<Record<string, number>>;
      readonly indices: number;
      readonly material: number;
    }[];
  }[];
  readonly accessors: readonly {
    readonly bufferView: number;
    readonly byteOffset?: number;
    readonly componentType: number;
    readonly count: number;
    readonly normalized?: boolean;
    readonly type: string;
  }[];
  readonly bufferViews: readonly {
    readonly byteOffset?: number;
    readonly byteStride?: number;
  }[];
}

const SIZES: Readonly<Record<string, number>> = {
  ...{ SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 },
};
/** Les UV du kit sont en mètres, divisés par 4 pour tenir entre 0 et 1 */
const METRES = 4;

/**
 * Lit le kit sans Three.js : un Web Worker et Node s'en servent aussi. Il peut tenir en
 * plusieurs fichiers, mis bout à bout : les bâtiments ont le leur.
 */
export function readKit(files: ArrayBuffer): Kit {
  const kit = new Map<string, readonly KitPart[]>();
  const view = new DataView(files);
  for (let from = 0; from < files.byteLength;) {
    readFile(view, from).forEach((parts, name) => kit.set(name, parts));
    from += view.getUint32(from + 8, true);
  }
  return kit;
}

/** Un fichier glTF binaire, à partir de là */
function readFile(view: DataView, start: number): Kit {
  const long = view.getUint32(start + 12, true);
  const text = new TextDecoder().decode(
    new Uint8Array(view.buffer as ArrayBuffer, start + 20, long),
  );
  const gltf = JSON.parse(text) as Gltf;
  const body = start + 28 + long;

  const read = (at: number, keep = 4): Float32Array => {
    const { bufferView, byteOffset = 0, ...accessor } = gltf.accessors[at]!;
    const { count, componentType, normalized, type } = accessor;
    const size = SIZES[type]!;
    const [bytes, get, top] = {
      5120: [1, (o: number) => view.getInt8(o), 127] as const,
      5121: [1, (o: number) => view.getUint8(o), 255] as const,
      5123: [2, (o: number) => view.getUint16(o, true), 65535] as const,
      5125: [4, (o: number) => view.getUint32(o, true), 1] as const,
      5126: [4, (o: number) => view.getFloat32(o, true), 1] as const,
    }[componentType]!;
    const from = gltf.bufferViews[bufferView]!;
    const stride = from.byteStride ?? size * bytes;
    const first = body + (from.byteOffset ?? 0) + byteOffset;
    const wide = Math.min(size, keep);
    const out = new Float32Array(count * wide);
    for (let i = 0; i < count; i++) {
      for (let k = 0; k < wide; k++) {
        const value = get(first + i * stride + k * bytes);
        out[i * wide + k] = normalized ? value / top : value;
      }
    }
    return out;
  };

  return new Map(
    gltf.nodes.map(({ name, mesh }) => [
      name,
      gltf.meshes[mesh]!.primitives.map((part): KitPart => {
        const { attributes, indices, material } = part;
        const slot = gltf.materials[material]!.name as KitPart["slot"];
        const raw = read(attributes["TEXCOORD_0"]!);
        const painted = slot === "planche";
        const tint = painted ? attributes["COLOR_0"] : undefined;
        const uvs = painted ? raw : raw.map((v) => v * METRES);
        return {
          ...{ slot, uvs },
          narrow: uvs.every((u, i) => i % 2 === 1 || u < 1.001),
          count: gltf.accessors[attributes["POSITION"]!]!.count,
          places: read(attributes["POSITION"]!),
          normals: read(attributes["NORMAL"]!, 3),
          tints:
            tint === undefined
              ? null
              : Uint8Array.from(read(tint, 3), (v) => Math.round(v * 255)),
          index: Uint32Array.from(read(indices)),
        };
      }),
    ]),
  );
}
