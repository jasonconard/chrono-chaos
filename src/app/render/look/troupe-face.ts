import {
  BufferAttribute,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  type MeshPhysicalMaterial,
  type Object3D,
  type SkinnedMesh,
  SRGBColorSpace,
  type Texture,
} from "three/webgpu";
import type { CastId } from "../../sim/cast";
import { airsOf, DRAWN, GROWN, type Traces } from "./airs";
import {
  type FaceSheet,
  flatten,
  type LidSheet,
  paintFlat,
  type Picture,
  shutters,
} from "./flat-face";
import { LiveFace, LiveLids, type Showing } from "./live-face";
import { dials, livingSkin } from "./skin";

type Sheet = FaceSheet | LidSheet;
type Sheets = Readonly<Partial<Record<CastId, Sheet>>>;

let sheets: Promise<Sheets> | null = null;

/** Les fiches des visages, demandées une seule fois ; à la prochaine si le réseau a manqué */
function allSheets(): Promise<Sheets> {
  sheets ??= fetch("assets/cast/visages.json")
    .then((answer) => {
      if (!answer.ok) {
        throw new Error("Fiches des visages introuvables");
      }
      return answer.json() as Promise<Sheets>;
    })
    .catch((error: unknown) => {
      sheets = null;
      throw error;
    });
  return sheets;
}

/** Donne vie au visage d'un personnage de la troupe ; nul s'il est masqué, ou n'en a pas */
export async function wake(
  root: Object3D,
  cast: CastId,
): Promise<Showing | null> {
  const sheet = (await allSheets())[cast];
  return sheet ? liven(root, sheet) : null;
}

export function liven(root: Object3D, sheet: Sheet): Showing {
  const mesh = root.getObjectByProperty("isSkinnedMesh", true) as SkinnedMesh;
  return "globes" in sheet ? hinge(mesh, sheet) : unfold(mesh, sheet);
}

function hinge(mesh: SkinnedMesh, sheet: LidSheet): LiveLids {
  const { geometry } = mesh;
  geometry.morphAttributes.position = shutters(geometry, sheet).map(
    (side) => new BufferAttribute(side, 3),
  );
  geometry.morphTargetsRelative = true;
  mesh.updateMorphTargets();
  return new LiveLids(mesh.morphTargetInfluences!);
}

function unfold(mesh: SkinnedMesh, sheet: FaceSheet): LiveFace {
  const { geometry } = mesh;
  const plain = mesh.material as MeshPhysicalMaterial;
  const face = flatten(geometry, sheet);
  const { head, posed, places, alive } = face;
  const traces: Traces = {
    ...{ eye: sheet.oeil, mouth: sheet.bouche, brow: sheet.sourcils },
  };
  const { shifts, skin } = airsOf(head, posed, traces);

  // (chaque valeur retourne au sommet du modèle dont elle vient)
  const count = geometry.attributes["position"]!.count;
  const back = (part: ArrayLike<number>, size: number, by = 1) => {
    const values = new Float32Array(count * size);
    for (let i = 0; i < part.length; i++) {
      const at = places[Math.floor(i / size)]!;
      values[at * size + (i % size)] = part[i]! * by;
    }
    return new BufferAttribute(values, size);
  };
  for (let i = 0; i < skin.length; i += 3) {
    skin[i] = alive[i / 3] ?? 0;
  }
  const [big, , scale] = sheet.tete;
  geometry.setAttribute("skin", back(skin, 3));
  geometry.setAttribute("flat", back(head.attributes["uv"]!.array, 2));
  geometry.morphAttributes.position = shifts.map((part) =>
    back(part, 3, (big * scale) / GROWN),
  );
  geometry.morphTargetsRelative = true;
  mesh.updateMorphTargets();

  const { size } = DRAWN;
  const map = plain.map!;
  const pixels = paintFlat(face, geometry, pixelsOf(map));
  const flat = new DataTexture(pixels, size, size);
  flat.colorSpace = SRGBColorSpace;
  flat.magFilter = LinearFilter;
  flat.minFilter = LinearMipmapLinearFilter;
  flat.generateMipmaps = true;
  flat.needsUpdate = true;

  const knobs = dials();
  const living = livingSkin(
    plain,
    traces,
    [0, 0, size, size],
    [size, size],
    knobs,
    flat,
  );
  plain.dispose();
  // (rangée dans la matière : elle part avec elle, voir dispose.ts)
  mesh.material = Object.assign(living, { flat });
  return new LiveFace(mesh.morphTargetInfluences!, knobs);
}

function pixelsOf(map: Texture): Picture {
  const image = map.image as ImageBitmap;
  const { width, height } = image;
  const context = new OffscreenCanvas(width, height).getContext("2d", {
    willReadFrequently: true,
  })!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, width, height);
}
