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
import { airsOf, DRAWN, GROWN, MOVES, type Traces } from "./airs";
import {
  type FaceSheet,
  flatten,
  lidTint,
  listed,
  mouthOnly,
  movesOf,
  paintFlat,
  turned,
  type Picture,
  type SolidSheet,
} from "./flat-face";
import { LiveFace, type Showing } from "./live-face";
import { keepShapes } from "./own-shapes";
import { type Dials, dials, livingSkin, shutLids } from "./skin";

type Sheet = FaceSheet | SolidSheet;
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
  return "gestes" in sheet ? stir(mesh, sheet) : unfold(mesh, sheet);
}

/** Des volumes qui bougent, par-dessus une bouche peinte s'il y en a une */
function stir(mesh: SkinnedMesh, sheet: SolidSheet): LiveFace {
  const { geometry } = mesh;
  const flat = mouthOnly(sheet);
  const restore = keepShapes(mesh);
  geometry.morphAttributes.position = [];
  const map = (mesh.material as MeshPhysicalMaterial).map!;
  let knobs = flat ? unwrap(mesh, flat) : null;
  const painted = geometry.morphAttributes.position ?? [];
  const moves = movesOf(geometry, sheet.gestes);
  geometry.morphAttributes.position = moves.map((own, k) => {
    const skin = painted[k]?.array;
    return new BufferAttribute(
      skin ? own.map((by, i) => by + skin[i]!) : own,
      3,
    );
  });
  const lids = sheet.paupieres;
  geometry.morphTargetsRelative = true;
  if (lids) {
    knobs ??= dials();
    const still = new Float32Array(moves[0]!.length);
    geometry.morphAttributes.normal = moves.map((own, k) => {
      const lid = MOVES[k] === "lidL" || MOVES[k] === "lidR";
      return new BufferAttribute(lid ? turned(geometry, own, lids) : still, 3);
    });
    const place = geometry.attributes["position"]!;
    const sides = new Float32Array(place.count);
    for (const v of listed(lids)) {
      sides[v] = Math.sign(place.getX(v));
    }
    geometry.setAttribute("lid", new BufferAttribute(sides, 1));
    const plain = mesh.material as MeshPhysicalMaterial;
    const tint = lidTint(geometry, lids, pixelsOf(map));
    mesh.material = shutLids(plain, tint, knobs);
    if (mesh.material !== plain) {
      plain.dispose();
    }
  }
  restore();
  return new LiveFace(mesh.morphTargetInfluences!, knobs);
}

function unfold(mesh: SkinnedMesh, sheet: FaceSheet): LiveFace {
  const restore = keepShapes(mesh);
  const knobs = unwrap(mesh, sheet);
  restore();
  return new LiveFace(mesh.morphTargetInfluences!, knobs);
}

/** Donne au personnage une peau qui vit, et rend de quoi la régler */
function unwrap(mesh: SkinnedMesh, sheet: FaceSheet): Dials {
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
  return knobs;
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
