import {
  BufferGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Mesh,
  MeshLambertNodeMaterial,
  Texture,
} from "three/webgpu";
import {
  attribute,
  float,
  normalLocal,
  positionLocal,
  texture,
  time,
  uv,
} from "three/tsl";

/** Les quatre étoffes de la planche (design/castle/atlas.py) : coin et taille, en pixels */
const CLOTHS = {
  ham: [690, 512],
  snow: [756, 512],
  dots: [822, 512],
  stripes: [888, 512],
} as const;
const [WIDE, TALL, SHEET] = [64, 112, 1024];

export interface Banner {
  readonly cloth: keyof typeof CLOTHS;
  /** Milieu du bord du haut */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly wide: number;
  readonly tall: number;
  /** Vers où elle regarde (rad) ; 0 : le sud */
  readonly turn: number;
}

const COLUMNS = 3;
const ROWS = 9;

/** Toutes les bannières en un maillage ; le vent les fait onduler sur la carte graphique */
export function banners(list: readonly Banner[], map: Texture): Mesh {
  const [position, normal, uvs, sway]: number[][] = [[], [], [], []];
  const index: number[] = [];
  list.forEach(({ cloth, x, y, z, wide, tall, turn }, n) => {
    const [left, top] = CLOTHS[cloth];
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    const first = position!.length / 3;
    for (let j = 0; j <= ROWS; j++) {
      for (let i = 0; i <= COLUMNS; i++) {
        const across = (i / COLUMNS - 0.5) * wide;
        const down = j / ROWS;
        // (le bas en pointe)
        const cut = j === ROWS && (i === 0 || i === COLUMNS) ? 0.94 : 1;
        position!.push(
          x + across * cos,
          y - down * tall * cut,
          z - across * sin,
        );
        normal!.push(sin, 0, cos);
        const u = left + 1 + (i / COLUMNS) * (WIDE - 2);
        const v = top + 1 + down * cut * (TALL - 2);
        uvs!.push(u / SHEET, v / SHEET);
        // (attachée en haut, et chacune à son rythme)
        sway!.push(down * tall * 0.07, n * 1.9 + i * 0.5 - j * 0.65);
        if (i < COLUMNS && j < ROWS) {
          const a = first + j * (COLUMNS + 1) + i;
          const b = a + COLUMNS + 1;
          index.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
    }
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(position!, 3));
  geometry.setAttribute("normal", new Float32BufferAttribute(normal!, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs!, 2));
  geometry.setAttribute("sway", new Float32BufferAttribute(sway!, 2));
  geometry.setIndex(index);
  const material = new MeshLambertNodeMaterial({ map, side: DoubleSide });
  const wind = attribute<"vec2">("sway", "vec2");
  const wave = time.mul(1.7).add(wind.y).sin().add(0.8);
  material.positionNode = positionLocal.add(normalLocal.mul(wave.mul(wind.x)));
  material.emissiveNode = texture(map, uv()).rgb.mul(float(0.16));
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}
