import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  Mesh,
  MeshBasicNodeMaterial,
  MeshLambertNodeMaterial,
  type Object3D,
  PlaneGeometry,
} from "three/webgpu";
import {
  attribute,
  cameraPosition,
  float,
  mix,
  positionGeometry,
  positionWorld,
  screenUV,
  smoothstep,
  time,
  uniform,
  vec3,
  vec4,
} from "three/tsl";
import type { Relief } from "../craft/relief";
import type { Room } from "../sim/room";
import { depthAt } from "../sim/water";

/** Des carrés de couleur aussi gros que ceux des textures : 32 par mètre */
const GRAIN = 32;
/** L'écume, au pied d'une berge à pic (m) */
const FOAM = 0.09;

/**
 * La surface de toutes les nappes d'une carte, en un seul maillage ; nul sans eau. Chaque
 * case suit les deux triangles du sol et sait combien d'eau il y a dessous : l'eau s'arrête
 * où la berge la perce. `shift` : de la grille au monde (build-room.ts).
 */
export function poolsOf(
  relief: Relief,
  [dx, dz]: readonly [number, number] = [0, 0],
  material?: MeshLambertNodeMaterial,
): Mesh | null {
  const cells = relief.waters.flatMap(({ x0, z0, x1, z1, y }) =>
    Array.from({ length: (x1 - x0) * (z1 - z0) }, (_, k) => ({
      ...{ i: x0 + (k % (x1 - x0)), j: z0 + Math.floor(k / (x1 - x0)), y },
    })),
  );
  if (cells.length === 0) {
    return null;
  }
  const count = 4 * cells.length;
  const places = new Float32Array(3 * count);
  const deep = new Float32Array(count);
  const normals = new Int8Array(4 * count);
  const banks = new Uint8Array(4 * count);
  const index = new Uint32Array(6 * cells.length);
  const key = (i: number, j: number) => `${i} ${j}`;
  const wet = new Set(cells.map(({ i, j }) => key(i, j)));
  cells.forEach(({ i, j, y }, cell) => {
    const sides = [
      ...[key(i - 1, j), key(i + 1, j)],
      ...[key(i, j - 1), key(i, j + 1)],
    ].map((side) => (wet.has(side) ? 0 : 255));
    relief.cornersOf(i, j).forEach((ground, k) => {
      const at = 4 * cell + k;
      places.set([i + (k % 2), y, j + (k >> 1)], 3 * at);
      deep[at] = y - ground;
      normals[4 * at + 1] = 127;
      banks.set(sides, 4 * at);
    });
    index.set(
      [0, 2, 1, 1, 2, 3].map((k) => 4 * cell + k),
      6 * cell,
    );
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(places, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 4, true));
  geometry.setAttribute("deep", new BufferAttribute(deep, 1));
  geometry.setAttribute("banks", new BufferAttribute(banks, 4, true));
  geometry.setIndex(new BufferAttribute(index, 1));
  const mesh = new Mesh(geometry, material ?? poolMatter());
  mesh.position.set(dx, 0, dz);
  mesh.receiveShadow = true;
  // (avant la fumée et les flammes, qui passent au-dessus)
  mesh.renderOrder = -1;
  return mesh;
}

/**
 * De l'eau en gros pixels, dans l'esprit de `water.ts`, sous la lumière de la carte : claire
 * et transparente au bord, sombre où l'on n'a plus pied. `still` : sans houle, pour la
 * maquette, qui ne se redessine que si l'on y touche.
 */
export function poolMatter(still = false): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial({
    ...{ transparent: true, depthWrite: false },
    ...{ side: DoubleSide, forceSinglePass: true },
  });
  const now = still ? float(0) : time;
  const deep = attribute<"float">("deep", "float");
  const banks = attribute<"vec4">("banks", "vec4");
  const p = positionGeometry.xz.mul(GRAIN).floor().add(0.5).div(GRAIN);

  // deux houles croisées, dont les crêtes brillent
  const swell = p.x
    .mul(2.3)
    .add(now.mul(0.9))
    .add(p.y.mul(1.7).sub(now.mul(0.6)).sin().mul(1.6))
    .sin();
  const cross = p.y
    .mul(2.9)
    .sub(now.mul(0.7))
    .add(p.x.mul(1.3).add(now.mul(0.5)).sin().mul(1.9))
    .sin();
  const crest = swell.mul(cross);
  const glint = smoothstep(0.8, 0.9, crest);

  // l'écume : au pied d'une berge à pic, ou là où une pente perce la surface
  const { x: u, y: v } = p.fract();
  const wall = (on: typeof u, far: typeof u) =>
    on.mul(far.lessThan(crest.mul(0.02).add(FOAM)).select(1, 0));
  const cliff = wall(banks.x, u)
    .max(wall(banks.y, u.oneMinus()))
    .max(wall(banks.z, v))
    .max(wall(banks.w, v.oneMinus()));
  const slope = deep.lessThan(crest.mul(0.012).add(0.03)).select(1, 0);
  const foam = cliff.max(slope);

  // (vue de biais, l'eau renvoie le ciel ; vue d'en haut, on voit le fond)
  const slant = cameraPosition.sub(positionWorld).normalize().y.abs();
  const shine = slant.oneMinus().pow(3);
  const dark = smoothstep(0.1, 1.8, deep);
  const color = mix(vec3(0.17, 0.46, 0.55), vec3(0.03, 0.15, 0.27), dark)
    .add(vec3(0.22, 0.3, 0.34).mul(shine))
    .add(crest.mul(0.025))
    .add(glint.mul(vec3(0.2, 0.28, 0.3)));
  material.colorNode = mix(color, vec3(0.72, 0.88, 0.92), foam.mul(0.8));
  material.opacityNode = mix(float(0.42), float(0.86), dark)
    .add(shine.mul(0.25))
    .add(glint.mul(0.12))
    .max(foam.mul(0.7))
    .mul(deep.greaterThan(0).select(1, 0))
    .clamp(0, 1);
  return material;
}

/** Sous la surface, tout se voile de bleu, de plus en plus sombre vers le bas */
export class Murk {
  readonly mesh: Mesh;
  private readonly force = uniform(0);
  private ready = false;

  constructor(private readonly room: Pick<Room, "waters">) {
    const material = new MeshBasicNodeMaterial({
      ...{ transparent: true, depthTest: false, depthWrite: false, fog: false },
    });
    // (collé à l'écran, où que l'on regarde)
    material.vertexNode = vec4(positionGeometry.xy, 0, 1);
    const low = screenUV.y;
    material.colorNode = mix(
      ...([vec3(0.05, 0.3, 0.4), vec3(0.01, 0.08, 0.15)] as const),
      low,
    );
    material.opacityNode = this.force.mul(low.mul(0.25).add(0.6));
    this.mesh = new Mesh(new PlaneGeometry(2, 2), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
  }

  update({ position: { x, y, z } }: Object3D): void {
    const under = depthAt(this.room, x, y, z) > 0;
    this.force.value = under ? 1 : 0;
    // (dessiné une fois au chargement, pour que son programme soit prêt)
    this.mesh.visible = under || !this.ready;
    this.ready = true;
  }
}
