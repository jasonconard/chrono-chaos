import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  Material,
  Mesh,
  MeshLambertMaterial,
  Object3D,
  SkinnedMesh,
  SphereGeometry,
  Vector3,
} from "three/webgpu";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

/** Part de l'os de la tête à partir de laquelle un sommet lui appartient */
const OWN = 0.9;
/** Rayon du cou, si le modèle ne le dit pas (m) */
const NECK = 0.055;

export interface Severed {
  /** La tête seule, recentrée ; `userData.centre` : sa place par rapport à son os */
  readonly head: Mesh;
  /** Ce qui ferme le cou, sur l'os de la tête */
  readonly stump: Object3D;
  /** Avec ou sans sa tête */
  show(on: boolean): void;
}

/**
 * Prépare un mort-vivant à perdre la tête : ses triangles passent à la fin de la liste,
 * il suffit alors de ne plus les dessiner. Nul si le modèle n'a pas de tête.
 * `skin` : la peinture de la tête détachée ; sans elle, celle du corps.
 */
export function sever(root: Object3D, skin?: Material): Severed | null {
  let found: SkinnedMesh | null = null;
  root.traverse((object) => {
    found ??= object instanceof SkinnedMesh ? object : null;
  });
  const mesh = found as SkinnedMesh | null;
  const at = mesh?.skeleton.bones.findIndex(({ name }) => name === "head");
  if (!mesh || at === undefined || at < 0) {
    return null;
  }
  const { index, kept } = sort(mesh.geometry, at);
  if (kept === index.length) {
    return null;
  }
  // (une copie légère : les sommets restent partagés)
  const own = new BufferGeometry();
  for (const [name, attribute] of Object.entries(mesh.geometry.attributes)) {
    own.setAttribute(name, attribute);
  }
  own.setIndex(new BufferAttribute(index, 1));
  mesh.geometry = own;

  const { geometry, centre } = piece(mesh, at, index.subarray(kept));
  const head = new Mesh(geometry, skin ?? mesh.material);
  head.userData["centre"] = centre;
  head.castShadow = true;
  const stump = new Mesh(...plug());
  const ring = collar(mesh, at, index.subarray(0, kept));
  stump.position.copy(ring.centre);
  stump.scale.setScalar(ring.radius);
  mesh.skeleton.bones[at]!.add(stump);
  const show = (on: boolean) => {
    own.setDrawRange(0, on ? Infinity : kept);
    stump.visible = !on;
  };
  show(true);
  return { head, stump, show };
}

/** Combien ce sommet suit cet os */
function shareOf(geometry: BufferGeometry, vertex: number, bone: number) {
  const joints = geometry.attributes["skinIndex"]!;
  const weights = geometry.attributes["skinWeight"]!;
  let share = 0;
  for (let k = 0; k < 4; k++) {
    if (joints.getComponent(vertex, k) === bone) {
      share += weights.getComponent(vertex, k);
    }
  }
  return share;
}

/** Les triangles du corps, puis ceux de la tête */
function sort(geometry: BufferGeometry, bone: number) {
  const { index } = geometry;
  const { count } = index!;
  // (des pièces entières, marquées par look/fuse.ts : [premier coin, combien])
  const crown = (geometry.userData["crown"] ?? []) as readonly (readonly [
    number,
    number,
  ])[];
  const whole = (i: number) =>
    crown.some(([from, long]) => i >= from && i < from + long);
  const own = (i: number) => shareOf(geometry, index!.getX(i), bone) >= OWN;
  const body: number[] = [];
  const head: number[] = [];
  for (let i = 0; i < count; i += 3) {
    const list = whole(i) || (own(i) && own(i + 1) && own(i + 2)) ? head : body;
    list.push(index!.getX(i), index!.getX(i + 1), index!.getX(i + 2));
  }
  const all = [...body, ...head];
  const Kind = index!.array instanceof Uint32Array ? Uint32Array : Uint16Array;
  return { index: new Kind(all), kept: body.length };
}

/** Un sommet, dans le repère de son os */
function placeIn(
  mesh: SkinnedMesh,
  bone: number,
  vertex: number,
  out: Vector3,
) {
  return out
    .fromBufferAttribute(mesh.geometry.attributes["position"]!, vertex)
    .applyMatrix4(mesh.bindMatrix)
    .applyMatrix4(mesh.skeleton.boneInverses[bone]!);
}

/** La tête, figée dans sa pose de repos et recentrée pour bien rouler */
function piece(mesh: SkinnedMesh, bone: number, index: ArrayLike<number>) {
  const { attributes } = mesh.geometry;
  const fresh = new Map<number, number>();
  const corners = Uint16Array.from(index, (old) => {
    const now = fresh.get(old) ?? fresh.size;
    fresh.set(old, now);
    return now;
  });
  const places = new Float32Array(fresh.size * 3);
  const slopes = new Float32Array(fresh.size * 3);
  const uvs = new Float32Array(fresh.size * 2);
  const point = new Vector3();
  const turn = mesh.skeleton.boneInverses[bone]!;
  for (const [old, now] of fresh) {
    placeIn(mesh, bone, old, point).toArray(places, now * 3);
    point
      .fromBufferAttribute(attributes["normal"]!, old)
      .transformDirection(turn)
      .toArray(slopes, now * 3);
    uvs[now * 2] = attributes["uv"]!.getX(old);
    uvs[now * 2 + 1] = attributes["uv"]!.getY(old);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(places, 3));
  geometry.setAttribute("normal", new BufferAttribute(slopes, 3));
  geometry.setAttribute("uv", new BufferAttribute(uvs, 2));
  geometry.setIndex(new BufferAttribute(corners, 1));
  geometry.computeBoundingBox();
  const centre = geometry.boundingBox!.getCenter(new Vector3());
  // (un grand chapeau ou une ombrelle ne la font pas flotter au-dessus du sol)
  centre.y = Math.min(centre.y, CENTRE);
  geometry.translate(-centre.x, -centre.y, -centre.z);
  geometry.computeBoundingSphere();
  return { geometry, centre };
}
/** Le milieu d'un crâne, au-dessus de la base de son os (m) */
const CENTRE = 0.13;

/** Le bord du cou resté au corps : son centre et son rayon, dans le repère de l'os */
function collar(mesh: SkinnedMesh, bone: number, index: ArrayLike<number>) {
  const edge = new Set<number>();
  for (let i = 0; i < index.length; i++) {
    if (shareOf(mesh.geometry, index[i]!, bone) >= OWN) {
      edge.add(index[i]!);
    }
  }
  const centre = new Vector3();
  const point = new Vector3();
  edge.forEach((vertex) => centre.add(placeIn(mesh, bone, vertex, point)));
  centre.divideScalar(edge.size || 1);
  let radius = 0;
  edge.forEach((vertex) => {
    placeIn(mesh, bone, vertex, point);
    radius += Math.hypot(point.x - centre.x, point.z - centre.z);
  });
  return edge.size > 2
    ? { centre, radius: radius / edge.size }
    : { centre: centre.set(0, 0.03, 0), radius: NECK };
}

let shared: readonly [BufferGeometry, Material] | null = null;

/** Un cou propre : une rondelle bombée, et un petit os de dessin animé */
function plug(): readonly [BufferGeometry, Material] {
  if (!shared) {
    const part = (geometry: BufferGeometry, color: string) => {
      const { r, g, b } = new Color(color);
      const { count } = geometry.attributes["position"]!;
      const colors = Float32Array.from(
        { length: count * 3 },
        (_, i) => [r, g, b][i % 3]!,
      );
      return geometry.setAttribute("color", new BufferAttribute(colors, 3));
    };
    const knob = (x: number) =>
      part(new SphereGeometry(0.21, 8, 6).translate(x, 0.78, 0), "#f0e6c8");
    shared = [
      mergeGeometries([
        part(
          new SphereGeometry(1.03, 14, 4, 0, Math.PI * 2, 0, Math.PI / 2)
            .scale(1, 0.2, 1)
            .translate(0, -0.03, 0),
          "#8c5a62",
        ),
        part(
          new CylinderGeometry(0.62, 0.72, 0.1, 14).translate(0, 0.15, 0),
          "#a87078",
        ),
        part(
          new CylinderGeometry(0.17, 0.2, 0.7, 8).translate(0, 0.42, 0),
          "#f0e6c8",
        ),
        ...[-0.15, 0.15].map(knob),
      ]),
      new MeshLambertMaterial({ vertexColors: true }),
    ];
  }
  return shared;
}
