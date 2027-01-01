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
  hash,
  mix,
  positionGeometry,
  positionWorld,
  screenUV,
  smoothstep,
  time,
  uniform,
  vec3,
} from "three/tsl";
import { eyeIn } from "./eye-in";
import { overEyes } from "./over-eyes";
import type { Relief } from "../craft/relief";
import type { Room } from "../sim/room";
import { depthAt } from "../sim/water";

/** Des carrés de couleur aussi gros que ceux des textures : 32 par mètre */
const GRAIN = 32;
/** Rangées de reflets par mètre */
const ROWS = 16;
/** L'écume, au pied d'une berge à pic (m) */
const FOAM = 0.09;

/** Quatre sommets par case mouillée, coin par coin */
interface Surface {
  readonly places: Float32Array;
  readonly normals: Int8Array;
  /** L'eau sous ce sommet (m) ; négative où la berge dépasse */
  readonly deep: Float32Array;
  /** La pente du fond, moyenne des cases mouillées autour : l'écume y suit la rive */
  readonly slope: Float32Array;
  /** À combien de chaque berge à pic (m), ouest, est, nord, sud ; au plus un mètre */
  readonly banks: Uint8Array;
  readonly index: Uint32Array;
}

const known = new WeakMap<Relief, Surface>();

/** Gardée avec le relief : l'éditeur refait sa maquette à chaque geste */
function surfaceOf(relief: Relief): Surface {
  const old = known.get(relief);
  if (old) {
    return old;
  }
  const { waters } = relief;
  const count = waters.reduce(
    (sum, { x0, z0, x1, z1 }) => sum + (x1 - x0) * (z1 - z0),
    0,
  );
  const surface: Surface = {
    places: new Float32Array(12 * count),
    normals: new Int8Array(16 * count),
    deep: new Float32Array(4 * count),
    slope: new Float32Array(4 * count),
    banks: new Uint8Array(16 * count),
    index: new Uint32Array(6 * count),
  };
  const { places, normals, deep, slope, banks, index } = surface;
  const key = (i: number, j: number) => j * 4096 + i;
  const cells: (readonly [i: number, j: number])[] = [];
  const wet = new Set<number>();
  /** Par sommet : la somme des pentes autour, et leur nombre */
  const tilts = new Map<number, [sum: number, count: number]>();
  for (const { x0, z0, x1, z1, y } of waters) {
    for (let j = z0; j < z1; j++) {
      for (let i = x0; i < x1; i++) {
        const corners = relief.cornersOf(i, j);
        const [nw, ne, sw, se] = corners;
        const tilt = Math.hypot(ne + se - nw - sw, sw + se - nw - ne) / 2;
        for (let k = 0; k < 4; k++) {
          const at = 4 * cells.length + k;
          const [x, z] = [i + (k % 2), j + (k >> 1)];
          places.set([x, y, z], 3 * at);
          normals[4 * at + 1] = 127;
          deep[at] = y - corners[k]!;
          const own = tilts.get(key(x, z)) ?? [0, 0];
          tilts.set(key(x, z), [own[0] + tilt, own[1] + 1]);
        }
        wet.add(key(i, j));
        cells.push([i, j]);
      }
    }
  }
  cells.forEach(([i, j], cell) => {
    const first = 4 * cell;
    index.set(
      [0, 2, 1, 1, 2, 3].map((k) => first + k),
      6 * cell,
    );
    const [west, east] = [wet.has(key(i - 1, j)), wet.has(key(i + 1, j))];
    const [north, south] = [wet.has(key(i, j - 1)), wet.has(key(i, j + 1))];
    for (let k = 0; k < 4; k++) {
      const [u, v] = [k % 2, k >> 1];
      const [sum, count] = tilts.get(key(i + u, j + v))!;
      slope[first + k] = sum / count;
      banks.set(
        [
          west || u === 1,
          east || u === 0,
          north || v === 1,
          south || v === 0,
        ].map((far) => (far ? 255 : 0)),
        4 * (first + k),
      );
    }
  });
  known.set(relief, surface);
  return surface;
}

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
  if (relief.waters.length === 0) {
    return null;
  }
  const { places, normals, deep, slope, banks, index } = surfaceOf(relief);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(places, 3));
  geometry.setAttribute("normal", new BufferAttribute(normals, 4, true));
  geometry.setAttribute("deep", new BufferAttribute(deep, 1));
  geometry.setAttribute("slope", new BufferAttribute(slope, 1));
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
  // des traits de lumière, rangée par rangée, qui dérivent, s'allument et s'éteignent
  const row = p.y.mul(ROWS).add(swell.mul(0.35)).floor().add(4096);
  const luck = hash(row);
  const along = p.x
    .add(now.mul(luck.sub(0.5)).mul(0.3))
    .mul(luck.add(0.8))
    .add(luck.mul(37));
  const dash = hash(along.floor().add(4096).add(row.mul(613)));
  const lit = now.mul(1.3).add(dash.mul(97)).sin().mul(0.5).add(0.5);
  const far = cameraPosition.distance(positionWorld);
  const glint = along
    .fract()
    .lessThan(dash.mul(0.6).sub(0.25))
    .and(dash.greaterThan(0.84))
    .select(lit, 0)
    .mul(smoothstep(12, 45, far).oneMinus());

  // l'écume : au pied d'une berge à pic, ou là où une pente perce la surface
  const wall = banks.x.min(banks.y).min(banks.z).min(banks.w);
  const cliff = wall.lessThan(crest.mul(0.02).add(FOAM)).select(1, 0);
  // (à combien du bord : ce qu'il reste d'eau, par la pente du fond)
  const shore = deep.div(attribute<"float">("slope", "float").max(1e-3));
  const slope = shore.lessThan(crest.mul(0.05).add(FOAM)).select(1, 0);
  const foam = cliff.max(slope);

  // (vue de biais, l'eau renvoie le ciel ; vue d'en haut, on voit le fond)
  const slant = cameraPosition.sub(positionWorld).normalize().y.abs();
  const shine = slant.oneMinus().pow(3);
  const dark = smoothstep(0.1, 1.8, deep);
  const color = mix(vec3(0.03, 0.45, 0.54), vec3(0.005, 0.12, 0.27), dark)
    .add(vec3(0.1, 0.24, 0.32).mul(shine))
    .add(crest.mul(0.025))
    .add(glint.mul(vec3(0.2, 0.28, 0.3)));
  material.colorNode = mix(color, vec3(0.72, 0.88, 0.92), foam.mul(0.85));
  material.opacityNode = mix(float(0.62), float(0.9), dark)
    .add(shine.mul(0.2))
    .add(glint.mul(0.12))
    .max(foam.mul(0.85))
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
    material.vertexNode = overEyes().vertex;
    const low = screenUV.y;
    material.colorNode = mix(
      ...([vec3(0.03, 0.26, 0.36), vec3(0.005, 0.07, 0.14)] as const),
      low,
    );
    material.opacityNode = this.force.mul(low.mul(0.16).add(0.74));
    this.mesh = new Mesh(new PlaneGeometry(2, 2), material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 10;
  }

  update(camera: Object3D): void {
    const { x, y, z } = eyeIn(camera);
    const under = depthAt(this.room, x, y, z) > 0;
    this.force.value = under ? 1 : 0;
    // (dessiné une fois au chargement, pour que son programme soit prêt)
    this.mesh.visible = under || !this.ready;
    this.ready = true;
  }
}
