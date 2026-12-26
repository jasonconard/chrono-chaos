import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  DynamicDrawUsage,
  Mesh,
  MeshBasicNodeMaterial,
  type UniformNode,
} from "three/webgpu";
import {
  atan,
  attribute,
  float,
  mix,
  positionWorld,
  smoothstep,
  uniform,
  vec3,
} from "three/tsl";
import type { PortalSpot, Style } from "../../sim/works";
import {
  type Form,
  type Paint,
  box,
  disc,
  flat,
  join,
  metal,
  turned,
} from "./form";
import { CYAN, type Cutaway, shadeIn } from "./matter";
import { GLASS, PAIRS, paletteOf } from "./palette";
import type { Piece } from "./piece";

const SIDES = 8;
/** La margelle : dehors, dedans, et sa hauteur (m) */
const RIM = { out: 0.6, in: 0.47, high: 0.11 } as const;
/** Une borne, tout contre la margelle : à quelle distance du milieu, et sa hauteur (m) */
const POST = { out: 0.565, high: 0.42 } as const;
/** Un voile de lumière monte de la nappe : on le voit de loin (m) */
const VEIL = 1.15;
/** Tours par seconde */
const SPIN = 0.35;

/** Une couleur par paire ; il y en a assez pour ne pas se tromper */
const hueOf = (pair: number): string => PAIRS[pair % PAIRS.length]!;
/** Et un nombre de bras, pour qui ne voit pas les couleurs */
const armsOf = (pair: number): number => 2 + (pair % 4);

/** Un point du tour, à l'angle `k` huitièmes */
const at = (k: number, radius: number) => {
  const a = ((k - 0.5) * 2 * Math.PI) / SIDES;
  return [radius * Math.cos(a), radius * Math.sin(a)] as const;
};

/** Une margelle basse à huit pierres, dont une sur deux porte la couleur de sa paire */
export function portal(style: Style, pair: number): Piece {
  const { steel, stone, trim, iron, dark } = paletteOf(style);
  const hue = metal(hueOf(pair));
  const wide = 2 * RIM.out * Math.sin(Math.PI / SIDES);
  const blocks = Array.from({ length: SIDES }, (_, k) => {
    const paint = stone[k % 2]!;
    const reach = RIM.out * Math.cos(Math.PI / SIDES);
    const within = RIM.in * Math.cos(Math.PI / SIDES);
    // Chaque pierre est faite face à +x, puis tournée à sa place
    const outer = flat(
      [
        [0, -wide / 2],
        [RIM.high, -wide / 2],
        [RIM.high, wide / 2],
        [0, wide / 2],
      ],
      ...(["+x", reach, paint] as const),
    );
    const half = wide / 2;
    const near = half * (RIM.in / RIM.out);
    const top = flat(
      [
        [within, -near],
        [reach, -half],
        [reach, half],
        [within, near],
      ],
      ...(["+y", RIM.high, paint] as const),
    );
    const lit = flat(
      [
        [0, -near],
        [RIM.high, -near],
        [RIM.high, near],
        [0, near],
      ],
      ...(["-x", within, GLASS] as const),
    );
    const mark = flat(
      [
        [within + 0.03, -near * 0.55],
        [reach - 0.03, -half * 0.55],
        [reach - 0.03, half * 0.55],
        [within + 0.03, near * 0.55],
      ],
      ...(["+y", RIM.high + 0.004, k % 2 ? hue : steel ? dark : trim] as const),
    );
    const plaque = flat(
      [
        [0.025, -half * 0.6],
        [RIM.high - 0.025, -half * 0.6],
        [RIM.high - 0.025, half * 0.6],
        [0.025, half * 0.6],
      ],
      ...(["+x", reach + 0.004, k % 2 ? hue : iron] as const),
    );
    const stone1 = join(outer, top, lit, mark, plaque);
    return turned(stone1, "y", (k * 2 * Math.PI) / SIDES);
  });
  return { limbs: [join(...blocks, ...(steel ? posts(style, hue) : []))] };
}

/** Une cabine basse : quatre bornes de chantier autour, à la couleur de sa paire */
function posts(style: Style, hue: Paint): Form[] {
  const { beam, trim, dark } = paletteOf(style);
  const half = 0.045;
  const part = (from: number, to: number, paint: Paint, more = 0) => {
    const wide = [-half - more, half + more] as const;
    return box([POST.out, POST.out + 2 * half], [from, to], wide, paint, [
      ...(["-y"] as const),
    ]);
  };
  const post = join(
    part(0, 0.1, beam, 0.012),
    ...[0, 1, 2, 3].map((k) =>
      part(0.1 + 0.05 * k, 0.15 + 0.05 * k, k % 2 ? dark : trim),
    ),
    part(0.3, 0.36, hue),
    part(0.36, POST.high, GLASS, -0.008),
  );
  return [1, 3, 5, 7].map((k) => turned(post, "y", (k * Math.PI) / 4));
}

/** La matière des nappes, et où en est leur tour (rad) */
export interface SheetMatter {
  readonly material: MeshBasicNodeMaterial;
  readonly spin: UniformNode<"float", number>;
}

/** La matière des nappes : elle ne se fait qu'une fois, même si la carte change */
export function sheetMatter(cut?: Cutaway): SheetMatter {
  const spin = uniform(0);
  const material = new MeshBasicNodeMaterial({
    ...{ transparent: true, depthWrite: false, side: DoubleSide },
    forceSinglePass: true,
  });
  const spot = attribute<"vec3">("spot", "vec3");
  const hue = attribute<"vec4">("hue", "vec4");
  const live = attribute<"float">("live", "float");
  const lit = live.clamp(0, 1);
  const flash = live.sub(1).max(0);
  // ---- la nappe : des bras qui tournent, en carrés gros comme ceux du décor
  const p = spot.xy.mul(16).floor().add(0.5).div(16);
  const far = p.length();
  const wave = atan(p.y, p.x)
    .mul(hue.w)
    .add(far.mul(6.5))
    .sub(spin.mul(hue.w))
    .sin();
  const arm = smoothstep(-0.1, 0.75, wave);
  const core = smoothstep(0.42, 0.05, far);
  const bright = mix(CYAN.mul(0.22), CYAN, arm)
    .add(hue.rgb.mul(smoothstep(0.8, 1, wave)).mul(0.55))
    .add(vec3(0.75, 1, 1).mul(core.mul(0.8).add(flash)));
  const pond = mix(vec3(0.035, 0.05, 0.058), vec3(0.06, 0.085, 0.092), arm);
  // ---- le voile : dense au ras de la nappe, effacé en haut
  const high = spot.y;
  const ribs = spot.x.mul(hue.w).add(spin.mul(hue.w)).sin();
  const haze = high
    .oneMinus()
    .pow(2)
    .mul(ribs.mul(0.12).add(0.34).add(flash.mul(0.4)))
    .mul(lit);
  const veil = spot.z;
  const color = mix(mix(pond, bright, lit), CYAN.add(flash.mul(0.4)), veil);
  material.colorNode = cut ? color.mul(shadeIn(cut)) : color;
  material.opacityNode = mix(float(0.96), haze, veil);
  if (cut) {
    material.maskNode = positionWorld.y.lessThan(cut.top);
  }
  return { material, spin };
}

/** Deux nombres par sommet : où l'on est dans le disque, ou, sur le voile, son tour et sa hauteur */
interface Shape {
  readonly places: number[];
  readonly spots: number[];
  readonly hues: number[];
  readonly index: number[];
}

/**
 * Les nappes de tous les téléporteurs, et le voile qui en monte : un seul maillage. Une
 * nappe éteinte n'est qu'une eau sombre.
 */
export class Pools {
  readonly mesh: Mesh<BufferGeometry, MeshBasicNodeMaterial>;
  private readonly live: BufferAttribute;
  /** Les sommets d'un bout de paire */
  private readonly each: number;

  constructor(
    portals: readonly PortalSpot[],
    private readonly sheet: SheetMatter,
  ) {
    const shape: Shape = { places: [], spots: [], hues: [], index: [] };
    portals.forEach(({ ends }, pair) =>
      ends.forEach(({ x, y, z }) => pool(shape, [x, y, z], pair)),
    );
    const count = shape.places.length / 3;
    this.each = count / Math.max(1, 2 * portals.length);
    this.live = new BufferAttribute(new Float32Array(count), 1);
    this.live.setUsage(DynamicDrawUsage);
    const geometry = new BufferGeometry();
    const add = (name: string, list: readonly number[], size: number) =>
      geometry.setAttribute(
        name,
        new BufferAttribute(new Float32Array(list), size),
      );
    add("position", shape.places, 3);
    add("spot", shape.spots, 3);
    add("hue", shape.hues, 4);
    geometry.setAttribute("live", this.live);
    geometry.setIndex(shape.index);
    this.mesh = new Mesh(geometry, sheet.material);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 1;
    this.mesh.visible = portals.length > 0;
  }

  /** Celles qui sont allumées tournent */
  turn(dt: number): void {
    const { spin } = this.sheet;
    spin.value = (spin.value + dt * SPIN * 2 * Math.PI) % (Math.PI * 2);
  }

  /** Les deux bouts d'une paire ; au-delà de 1, quelqu'un vient de passer */
  light(pair: number, share: number): void {
    const { live, each } = this;
    const from = 2 * pair * each;
    if (live.array[from] === share) {
      return;
    }
    (live.array as Float32Array).fill(share, from, from + 2 * each);
    live.needsUpdate = true;
  }
}

/** Un disque, puis un voile à huit pans */
function pool(
  { places, spots, hues, index }: Shape,
  [x, y, z]: readonly [number, number, number],
  pair: number,
): void {
  const [r, g, b] = rgbOf(hueOf(pair));
  const vertex = (
    [px, py, pz]: readonly [number, number, number],
    spot: readonly [number, number, number],
  ) => {
    places.push(x + px, y + py, z + pz);
    spots.push(...spot);
    hues.push(r!, g!, b!, armsOf(pair));
    return places.length / 3 - 1;
  };
  const radius = RIM.in + 0.004;
  const ring = Array.from({ length: SIDES }, (_, k) => {
    const [px, pz] = at(k, radius);
    return vertex([px, 0.065, pz], [px / RIM.in, pz / RIM.in, 0]);
  });
  for (let k = 1; k + 1 < SIDES; k++) {
    index.push(ring[0]!, ring[k + 1]!, ring[k]!);
  }
  const wall = Array.from({ length: SIDES + 1 }, (_, k) => {
    const [px, pz] = at(k, radius - 0.02);
    const a = ((k - 0.5) * 2 * Math.PI) / SIDES;
    return [0, 1].map((h) => vertex([px, 0.075 + h * VEIL, pz], [a, h, 1]));
  });
  for (let k = 0; k < SIDES; k++) {
    const [[a, b], [c, d]] = [wall[k]!, wall[k + 1]!];
    index.push(a!, c!, b!, b!, c!, d!);
  }
}

const rgbOf = (hex: string) => {
  const { paints } = disc("+y", 0, [0, 0], 1, metal(hex), { sides: 3 }) as Form;
  return paints.slice(0, 3).map((v) => v / 255);
};
