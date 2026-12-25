/** Un objet du lointain : des triangles sans sommets partagés */
export interface Model {
  readonly places: Float32Array;
  /** De 0 à 65535, sur la planche */
  readonly uvs: Uint16Array;
  /** Une teinte par sommet, de 0 à 255 ; `BRIGHT` au plus clair */
  readonly tints: Uint8Array;
}

export interface FarFile {
  readonly models: ReadonlyMap<string, Model>;
  /** La planche, en WebP ; son alpha dit ce qui éclaire */
  readonly image: Uint8Array<ArrayBuffer>;
}

/** Ce que contient le fichier (glTF binaire, écrit par design/horizons/horizons.py) */
interface Gltf {
  readonly meshes: readonly {
    readonly name: string;
    readonly primitives: readonly {
      readonly attributes: Readonly<
        Record<"POSITION" | "TEXCOORD_0" | "COLOR_0", number>
      >;
    }[];
  }[];
  readonly accessors: readonly {
    readonly bufferView: number;
    readonly count: number;
  }[];
  readonly bufferViews: readonly {
    readonly byteOffset: number;
    readonly byteLength: number;
  }[];
  readonly images: readonly { readonly bufferView: number }[];
}

const MAGIC = 0x46546c67;

/** Lit le fichier d'un lointain ; lève une erreur si ce n'en est pas un */
export function readFar(file: ArrayBuffer): FarFile {
  const view = new DataView(file);
  if (file.byteLength < 28 || view.getUint32(0, true) !== MAGIC) {
    throw new Error("Ce n'est pas un lointain");
  }
  const long = view.getUint32(12, true);
  const text = new TextDecoder().decode(new Uint8Array(file, 20, long));
  const { meshes, accessors, bufferViews, images } = JSON.parse(text) as Gltf;
  const bytes = (at: number): ArrayBuffer => {
    const { byteOffset, byteLength } = bufferViews[at]!;
    const start = 28 + long + byteOffset;
    return file.slice(start, start + byteLength);
  };
  const raw = (at: number) => bytes(accessors[at]!.bufferView);
  return {
    models: new Map(
      meshes.map(({ name, primitives }) => {
        const { POSITION, TEXCOORD_0, COLOR_0 } = primitives[0]!.attributes;
        return [
          name,
          {
            places: new Float32Array(raw(POSITION)),
            uvs: new Uint16Array(raw(TEXCOORD_0)),
            tints: new Uint8Array(raw(COLOR_0)),
          },
        ];
      }),
    ),
    image: new Uint8Array(bytes(images[0]!.bufferView)),
  };
}
