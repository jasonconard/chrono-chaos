import { Object3D, SkinnedMesh, Vector3 } from "three/webgpu";

/** Hauteurs mesurées (m), et leur découpage */
const LOW = 0.4;
const HIGH = 1.52;
const LEVELS = 29;
const SECTORS = 32;
const STEP = (HIGH - LOW) / (LEVELS - 1);
const TURN = (Math.PI * 2) / SECTORS;
/** Un point tous les 2 cm au plus sur chaque triangle */
const GRAIN = 0.02;
/** Ce qui bouge avec les bras ou la tête n'est pas le tronc */
const APART = /^(upper_arm|forearm|hand|weapon|clavicle|neck|head)/;

/** Où se trouve la surface du corps, vêtements compris, au repos : le rayon autour de l'axe */
export class Gauge {
  private readonly radius: Float32Array;
  /** Le devant du visage, à hauteur de bouche (m) */
  readonly mouth: Vector3;

  /** `head` : l'os de la tête, au repos ; `scale` ramène le modèle à la taille commune */
  constructor(root: Object3D, head: Vector3, scale: number) {
    this.mouth = new Vector3(0, head.y + 0.045, head.z + 0.08);
    const found = new Float32Array(LEVELS * SECTORS);
    root.traverse((object) => {
      if (object instanceof SkinnedMesh) {
        scan(object, found, scale);
        this.reach(object, scale);
      }
    });
    this.radius = smooth(fill(found));
  }

  private reach({ geometry }: SkinnedMesh, scale: number): void {
    const { position } = geometry.attributes;
    const { mouth } = this;
    const point = new Vector3();
    for (let i = 0; position && i < position.count; i++) {
      point.fromBufferAttribute(position, i).multiplyScalar(scale);
      if (Math.abs(point.x) < 0.04 && Math.abs(point.y - mouth.y) < 0.035) {
        mouth.z = Math.max(mouth.z, point.z);
      }
    }
  }

  /** `angle` : 0 devant, positif vers sa gauche (rad) */
  at(y: number, angle: number): number {
    const level = Math.min(LEVELS - 1.001, Math.max(0, (y - LOW) / STEP));
    const sector = (((angle / TURN) % SECTORS) + SECTORS) % SECTORS;
    const [l, s] = [Math.floor(level), Math.floor(sector) % SECTORS];
    const [v, u] = [level - l, sector - Math.floor(sector)];
    const get = (a: number, b: number) =>
      this.radius[a * SECTORS + (b % SECTORS)]!;
    return (
      (1 - v) * ((1 - u) * get(l, s) + u * get(l, s + 1)) +
      v * ((1 - u) * get(l + 1, s) + u * get(l + 1, s + 1))
    );
  }

  /** De combien ce point est trop près du corps (m) ; 0 au-dessus des épaules */
  depth(point: Vector3, margin: number): number {
    if (point.y > HIGH) {
      return 0;
    }
    const away = Math.hypot(point.x, point.z);
    const need = this.at(point.y, Math.atan2(point.x, point.z)) + margin;
    // (rien de brusque en passant au-dessus des épaules)
    const fade = Math.min(1, (HIGH - point.y) / 0.08);
    return Math.max(0, need - away) * fade;
  }
}

/** Marque, pour chaque direction, le point le plus loin de l'axe */
function scan(mesh: SkinnedMesh, found: Float32Array, scale: number): void {
  const { geometry, skeleton } = mesh;
  const { position, skinIndex, skinWeight } = geometry.attributes;
  if (!position || !skinIndex || !skinWeight) {
    return;
  }
  const apart = skeleton.bones.map((bone) => APART.test(bone.name));
  const loose = (i: number) => {
    let sum = 0;
    for (let k = 0; k < 4; k++) {
      if (apart[skinIndex.getComponent(i, k)]) {
        sum += skinWeight.getComponent(i, k);
      }
    }
    return sum > 0.5;
  };
  const index = geometry.index;
  const count = index ? index.count : position.count;
  const corner = [new Vector3(), new Vector3(), new Vector3()] as const;
  for (let t = 0; t + 2 < count; t += 3) {
    let out = false;
    for (const k of [0, 1, 2] as const) {
      const i = index ? index.getX(t + k) : t + k;
      out ||= loose(i);
      corner[k].fromBufferAttribute(position, i).multiplyScalar(scale);
    }
    if (!out) {
      mark(corner, found);
    }
  }
}

function mark(
  [a, b, c]: readonly [Vector3, Vector3, Vector3],
  found: Float32Array,
): void {
  const side = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a));
  const n = Math.max(1, Math.ceil(side / GRAIN));
  for (let i = 0; i <= n; i++) {
    for (let j = 0; j <= n - i; j++) {
      const [u, v] = [i / n, j / n];
      const w = 1 - u - v;
      const y = w * a.y + u * b.y + v * c.y;
      const level = Math.round((y - LOW) / STEP);
      if (level < 0 || level >= LEVELS) {
        continue;
      }
      const x = w * a.x + u * b.x + v * c.x;
      const z = w * a.z + u * b.z + v * c.z;
      const sector = (Math.round(Math.atan2(x, z) / TURN) + SECTORS) % SECTORS;
      const cell = level * SECTORS + sector;
      found[cell] = Math.max(found[cell]!, Math.hypot(x, z));
    }
  }
}

/** Les directions sans rien (entre les jambes) prennent leurs voisines */
function fill(found: Float32Array): Float32Array {
  const out = found.slice();
  for (let l = 0; l < LEVELS; l++) {
    for (let s = 0; s < SECTORS; s++) {
      for (let d = 1; !out[l * SECTORS + s] && d <= SECTORS / 2; d++) {
        out[l * SECTORS + s] = Math.max(
          found[l * SECTORS + ((s + d) % SECTORS)]!,
          found[l * SECTORS + ((s - d + SECTORS) % SECTORS)]!,
        );
      }
    }
  }
  return out;
}

function smooth(from: Float32Array): Float32Array {
  return from.map((_, i) => {
    const l = Math.floor(i / SECTORS);
    const s = i % SECTORS;
    let sum = 0;
    let all = 0;
    for (let dl = -1; dl <= 1; dl++) {
      for (let ds = -1; ds <= 1; ds++) {
        const level = l + dl;
        if (level >= 0 && level < LEVELS) {
          const weight = (dl ? 1 : 2) * (ds ? 1 : 2);
          const cell = level * SECTORS + ((s + ds + SECTORS) % SECTORS);
          sum += weight * from[cell]!;
          all += weight;
        }
      }
    }
    return sum / all;
  });
}
