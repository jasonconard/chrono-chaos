import {
  BufferAttribute,
  BufferGeometry,
  MathUtils,
  Vector3,
} from "three/webgpu";
import type { Cup, Size, Tile } from "./catalog";
import { limbOf, type Mold, type Share } from "./shape";

export interface Piece {
  /** Sans poids, elle suit tout entière le premier de ses os */
  readonly geometry: BufferGeometry;
  readonly bones: readonly string[];
  readonly tile: Tile;
  /** Le chapeau sous lequel ces cheveux doivent tenir */
  readonly cup?: Cup | undefined;
  /** Elle suit la tête, même celle d'un mort-vivant qui la perd (severed.ts) */
  readonly crown?: boolean;
}

/**
 * Réunit des pièces en une seule géométrie : les UV vont à leur place dans la
 * texture commune, et les os sont ceux du corps, retrouvés par leur nom.
 */
export function fuse(
  pieces: readonly Piece[],
  bones: readonly string[],
  [wide, high]: Size,
  mold: Mold | null = null,
): BufferGeometry {
  let vertices = 0;
  let corners = 0;
  for (const { geometry } of pieces) {
    vertices += geometry.attributes["position"]!.count;
    corners += geometry.index!.count;
  }
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const uv = new Uint16Array(vertices * 2);
  const joint = new Uint8Array(vertices * 4);
  const weight = new Uint8Array(vertices * 4);
  const index = new Uint16Array(corners);
  if (vertices > 65535) {
    throw new Error("Trop de sommets pour un personnage");
  }
  const point = new Vector3();
  const slope = new Vector3();
  const share: Share = { armL: 0, armR: 0, legL: 0, legR: 0 };
  let v = 0;
  let c = 0;
  const crowns: [from: number, count: number][] = [];
  for (const { geometry, bones: own, tile, cup, crown } of pieces) {
    const { attributes, index: order } = geometry;
    const places = attributes["position"]!;
    const normals = attributes["normal"]!;
    const uvs = attributes["uv"]!;
    const joints = attributes["skinIndex"];
    const weights = attributes["skinWeight"];
    const here = own.map((name) => {
      const found = bones.indexOf(name);
      if (found < 0) {
        throw new Error(`Os inconnu du corps : ${name}`);
      }
      return found;
    });
    const limbs = own.map(limbOf);
    for (let i = 0; i < places.count; i++) {
      point.fromBufferAttribute(places, i);
      if (cup) {
        tuck(point, cup);
      }
      slope.fromBufferAttribute(normals, i);
      if (mold) {
        share.armL = share.armR = share.legL = share.legR = 0;
        for (let k = 0; weights && k < 4; k++) {
          const limb = limbs[joints!.getComponent(i, k)];
          if (limb) {
            share[limb] += weights.getComponent(i, k);
          }
        }
        mold(point, slope, share);
      }
      point.toArray(position, (v + i) * 3);
      slope.toArray(normal, (v + i) * 3);
      uv[(v + i) * 2] = Math.round(
        ((tile[0] + uvs.getX(i) * tile[2]) / wide) * 65535,
      );
      uv[(v + i) * 2 + 1] = Math.round(
        ((tile[1] + uvs.getY(i) * tile[3]) / high) * 65535,
      );
      for (let k = 0; k < 4; k++) {
        const share = weights ? weights.getComponent(i, k) : k ? 0 : 1;
        joint[(v + i) * 4 + k] = here[joints?.getComponent(i, k) ?? 0]!;
        weight[(v + i) * 4 + k] = Math.round(share * 255);
      }
    }
    for (let i = 0; i < order!.count; i++) {
      index[c + i] = v + order!.getX(i);
    }
    if (crown) {
      crowns.push([c, order!.count]);
    }
    v += places.count;
    c += order!.count;
  }
  const geometry = new BufferGeometry();
  geometry.setIndex(new BufferAttribute(index, 1));
  geometry.setAttribute("position", new BufferAttribute(position, 3));
  geometry.setAttribute("normal", new BufferAttribute(normal, 3));
  geometry.setAttribute("uv", new BufferAttribute(uv, 2, true));
  geometry.setAttribute("skinIndex", new BufferAttribute(joint, 4));
  geometry.setAttribute("skinWeight", new BufferAttribute(weight, 4, true));
  geometry.userData["crown"] = crowns;
  return geometry;
}

/** Jeu laissé aux mèches sous un chapeau, en part de ses rayons */
const SLACK = 0.04;

/** Sous le bord d'un couvre-nuque : jusqu'où les cheveux restent rentrés, puis libres (m) */
const HELD = 0.06;
const FREE = 0.16;
/** Où commence l'arrière de la tête, en part du rayon */
const BEHIND = -0.25;

/** Une distance ramenée au bord ; les mèches restent dans leur ordre */
const kept = (out: number): number =>
  1 + SLACK - SLACK ** 2 / (out - 1 + SLACK);

/** Rentre un point de la coiffure sous le chapeau */
function tuck(point: Vector3, { centre, normale, rayons, nuque }: Cup): void {
  const x = point.x - centre[0];
  const y = point.y - centre[1];
  const z = point.z - centre[2];
  if (x * normale[0] + y * normale[1] + z * normale[2] < 0) {
    if (nuque && z < BEHIND * nuque.rayons[1]) {
      const out = Math.hypot(x / nuque.rayons[0], z / nuque.rayons[1]);
      const free = (nuque.bas - HELD - point.y) / (FREE - HELD);
      const share = 1 - MathUtils.clamp(free, 0, 1);
      if (out > 1) {
        const k = 1 + (kept(out) / out - 1) * share;
        point.x = centre[0] + x * k;
        point.z = centre[2] + z * k;
      }
    }
    return;
  }
  const out = Math.hypot(x / rayons[0], y / rayons[1], z / rayons[2]);
  if (out > 1) {
    const k = kept(out) / out;
    point.set(centre[0] + x * k, centre[1] + y * k, centre[2] + z * k);
  }
}
