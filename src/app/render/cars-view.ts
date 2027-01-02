import {
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Mesh,
  MeshLambertNodeMaterial,
  type Node,
} from "three/webgpu";
import {
  attribute,
  cameraPosition,
  color,
  float,
  fract,
  mix,
  normalWorld,
  positionLocal,
  positionWorld,
  sin,
  smoothstep,
  step,
  uv,
  vec2,
  vec4,
} from "three/tsl";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { BRIGHT, CIRCUITS, STRIDE, TONE } from "../craft/bake";
import type { Car, CarModel, CarSpot } from "../sim/cars";
import { castRay } from "../sim/ray";
import type { Block } from "../sim/room";
import { disposeTree } from "./dispose";
import type { Lamp } from "./neon";
import type { Glow } from "./works/matter";

/** Jusqu'où porte une lampe (m), et sa force : la formule de design/alley/alley.py */
const REACH = 13;
const FORCE = 1.35;
/** L'avant des modèles est vers x+ */
const TURNS: Readonly<Record<CarSpot["nose"], number>> = {
  ...{ "x+": 0, "x-": Math.PI, "z+": -Math.PI / 2, "z-": Math.PI / 2 },
};
/** D'où l'on regarde si une lampe éclaire la voiture : devant, au milieu, derrière */
const ALONG = [-1, 0, 1] as const;
/** La force des lumières, dans la transparence du sommet (design/vehicles/export.py) */
const [DARK, FULL] = [51 / 255, 4];

/** Ce qui secoue une voiture : hauteur (m), nez levé et roulis (rad) */
type Sway = Readonly<Record<"lift" | "pitch" | "roll", number>>;

type Shape = Readonly<Record<"whole" | "wreck", BufferGeometry>>;

/** Une lampe, et ce qu'en voient les six points autour de la voiture */
interface Shine {
  readonly at: Lamp["at"];
  readonly tint: Color;
  readonly size: number;
  readonly seen: readonly number[];
}

/** Ce qui les éclaire : les lampes d'une carte du jeu, ou la lumière calculée d'une carte de l'éditeur */
export type CarLight =
  { readonly lamps: readonly Lamp[] } | { readonly glow: Glow };

/** La lumière sur chaque sommet d'une voiture, pour `bodywork` */
type Lit = (
  mesh: Mesh,
  model: BufferGeometry,
) => Readonly<Record<string, BufferAttribute>>;

/**
 * Les voitures garées (design/vehicles) : neuves ou abîmées, un draw call chacune, et
 * seulement si on la voit. Les lampes de la carte les éclairent, calculées une fois.
 */
export class CarsView {
  readonly root = new Group();
  private readonly bodies: readonly Mesh[];
  private readonly lights: readonly Lit[];
  private readonly shown: boolean[];
  /** Demi-longueur et demi-largeur : ce qui touche encore le sol quand elle penche (m) */
  private readonly spans: readonly (readonly [number, number])[];

  private constructor(
    private readonly cars: readonly Car[],
    private readonly shapes: ReadonlyMap<CarModel, Shape>,
    light: CarLight,
    blocks: readonly Block[],
  ) {
    const glow = "glow" in light ? light.glow : null;
    const material = bodywork(glow);
    this.lights = cars.map(({ spot }): Lit => {
      if ("glow" in light) {
        return bakedOn(spot, light.glow);
      }
      const shines = shinesOn(spot, light.lamps, blocks);
      return (mesh, model) => ({ lamps: lampsOn(mesh, model, shines) });
    });
    this.shown = cars.map(({ mode }) => mode === "wreck");
    this.spans = cars.map(({ spot: { body, nose } }) => {
      const [x, z] = [0, 2].map((k) => (body.max[k]! - body.min[k]!) / 2);
      return nose[0] === "x" ? [x! * 0.65, z! * 0.9] : [z! * 0.65, x! * 0.9];
    });
    this.bodies = cars.map((car, i) => {
      const { x, y, z, nose, yaw, scale = 1 } = car.spot;
      const mesh = new Mesh(new BufferGeometry(), material);
      mesh.position.set(x, y, z);
      // (elle pique et roule dans son propre repère)
      mesh.rotation.order = "YZX";
      mesh.rotation.y = yaw ?? TURNS[nose];
      mesh.scale.setScalar(scale);
      mesh.updateMatrixWorld();
      mesh.receiveShadow = true;
      this.dress(mesh, i);
      return mesh;
    });
    this.root.add(...this.bodies);
  }

  static async load(
    url: string,
    cars: readonly Car[],
    light: CarLight | Promise<CarLight>,
    blocks: readonly Block[],
  ): Promise<CarsView> {
    const loader = new GLTFLoader();
    const models = [...new Set(cars.map(({ spot }) => spot.model))];
    const shapes = await Promise.all(
      models.map(async (model): Promise<[CarModel, Shape]> => {
        const file = `${url}/${model}.glb`;
        const { scene } = await loader.loadAsync(file);
        const [whole, wreck] = ["neuf", "abime"].map((name) => {
          const mesh = scene.getObjectByName(name);
          if (!(mesh instanceof Mesh)) {
            throw new Error(`${file} : il manque ${name}`);
          }
          return inMetres(mesh);
        });
        disposeTree(scene);
        return [model, { whole: whole!, wreck: wreck! }];
      }),
    );
    return new CarsView(cars, new Map(shapes), await light, blocks);
  }

  update(sways: readonly Sway[]): void {
    this.cars.forEach(({ mode, spot }, i) => {
      const { lift, pitch, roll } = sways[i]!;
      const { position, rotation } = this.bodies[i]!;
      const [long, wide] = this.spans[i]!;
      rotation.z = pitch;
      rotation.x = roll;
      position.y =
        spot.y + lift + Math.abs(pitch) * long + Math.abs(roll) * wide;
      if ((mode === "wreck") !== this.shown[i]) {
        this.shown[i] = mode === "wreck";
        this.dress(this.bodies[i]!, i);
      }
    });
  }

  dispose(): void {
    disposeTree(this.root);
    for (const { whole, wreck } of this.shapes.values()) {
      whole.dispose();
      wreck.dispose();
    }
  }

  /** La tôle de son état, et la lumière de sa place */
  private dress(mesh: Mesh, i: number): void {
    const { spot } = this.cars[i]!;
    const shape = this.shapes.get(spot.model)!;
    const model = shape[this.shown[i] ? "wreck" : "whole"];
    const geometry = new BufferGeometry().setIndex(model.index);
    for (const [name, values] of Object.entries(model.attributes)) {
      geometry.setAttribute(name, values);
    }
    geometry.boundingSphere = model.boundingSphere;
    for (const [name, values] of Object.entries(this.lights[i]!(mesh, model))) {
      geometry.setAttribute(name, values);
    }
    mesh.geometry.dispose();
    mesh.geometry = geometry;
  }
}

/** La tôle dépasse un peu de ce qui lui fait de l'ombre : elle ne s'en raye pas (m) */
const TUCK = 0.22;

/** Les blocs qui font de l'ombre, ceux des voitures rentrés sous leur carrosserie */
export function shadeUnder(
  blocks: readonly Block[],
  cars: readonly CarSpot[] = [],
): Block[] {
  const tucked = (block: Block): Block => {
    const { min, max } = block;
    const own = cars.some(({ body }) =>
      [0, 1, 2].every(
        (k) => min[k]! > body.min[k]! - 0.02 && max[k]! < body.max[k]! + 0.02,
      ),
    );
    return own
      ? {
          ...block,
          min: [min[0] + TUCK, min[1], min[2] + TUCK],
          max: [max[0] - TUCK, max[1] - TUCK, max[2] - TUCK],
        }
      : block;
  };
  return blocks.map(tucked);
}

/** Le fichier compte en 1/4096 de mètre, pour peser moins */
function inMetres(mesh: Mesh): BufferGeometry {
  mesh.updateWorldMatrix(true, false);
  const { geometry, matrixWorld } = mesh;
  const from = geometry.getAttribute("position");
  const place = new BufferAttribute(new Float32Array(from.count * 3), 3);
  for (let i = 0; i < from.count; i++) {
    place.setXYZ(i, from.getX(i), from.getY(i), from.getZ(i));
  }
  const made = geometry.clone();
  made.setAttribute("position", place.applyMatrix4(matrixWorld));
  made.computeBoundingSphere();
  return made;
}

function shinesOn(
  { body: { min, max }, nose, x, z }: CarSpot,
  lamps: readonly Lamp[],
  blocks: readonly Block[],
): Shine[] {
  const lengthwise = nose[0] === "x";
  const k = lengthwise ? 0 : 2;
  const long = (max[k]! - min[k]!) / 2;
  const wide = (max[2 - k]! - min[2 - k]!) / 2 + 0.15;
  const y = max[1] + 0.1;
  const eyes = [-1, 1].flatMap((side) =>
    ALONG.map((way) => {
      const [u, v] = [way * long * 0.8, side * wide];
      return lengthwise ? [x + u, y, z + v] : [x + v, y, z + u];
    }),
  );
  return lamps.flatMap(({ at, size, tint }) => {
    const seen = eyes.map(([a, b, c]) => {
      const [dx, dy, dz] = [at[0] - a!, at[1] - b!, at[2] - c!];
      const far = Math.hypot(dx, dy, dz);
      if (far > REACH + long) {
        return 0;
      }
      const ray = {
        x: a!,
        y: b!,
        z: c!,
        dx: dx / far,
        dy: dy / far,
        dz: dz / far,
      };
      // (la lampe touche souvent son mur : on s'arrête un peu avant)
      return castRay(ray, blocks, [], Math.max(0.01, far - 0.45)) ? 0 : 1;
    });
    return seen.some((one) => one > 0)
      ? // (la teinte telle quelle, comme dans la lumière calculée du décor)
        [{ at, size, tint: new Color(tint).convertLinearToSRGB(), seen }]
      : [];
  });
}

/** La lumière des lampes sur chaque sommet, comme celle du décor */
function lampsOn(
  mesh: Mesh,
  model: BufferGeometry,
  shines: readonly Shine[],
): BufferAttribute {
  const [place, normal] = ["position", "normal"].map((name) =>
    model.getAttribute(name)!,
  );
  const { count } = place!;
  const out = new BufferAttribute(new Float32Array(count * 3), 3);
  const { position, rotation, scale } = mesh;
  const [cos, sine] = [Math.cos(rotation.y), Math.sin(rotation.y)];
  const long = model.boundingSphere!.radius * 0.75;
  // (les six points de vue sont rangés dans le sens de la carte, pas du modèle)
  const lengthwise = Math.abs(cos) > 0.5;
  for (let i = 0; i < count; i++) {
    const [u, v] = [place!.getX(i), place!.getZ(i)];
    const [nu, nv] = [normal!.getX(i), normal!.getZ(i)];
    const px = position.x + (u * cos + v * sine) * scale.x;
    const pz = position.z + (v * cos - u * sine) * scale.x;
    const py = position.y + place!.getY(i) * scale.x;
    const [nx, nz] = [nu * cos + nv * sine, nv * cos - nu * sine];
    const ny = normal!.getY(i);
    const [ox, oz] = [px - position.x, pz - position.z];
    const [along, aside] = lengthwise ? [ox, oz] : [oz, ox];
    const way = Math.max(-1, Math.min(1, along / long));
    const side = Math.max(0, Math.min(1, 0.5 + aside * 0.6));
    let [r, g, b] = [0, 0, 0];
    for (const { at, size, tint, seen } of shines) {
      const [dx, dy, dz] = [at[0] - px, at[1] - py, at[2] - pz];
      const far = Math.hypot(dx, dy, dz);
      const face = ((nx * dx + ny * dy + nz * dz) / far) * 0.8 + 0.2;
      if (far > REACH || far < 0.02 || face <= 0) {
        continue;
      }
      const row = (k: number) =>
        way < 0
          ? seen[k + 1]! + (seen[k]! - seen[k + 1]!) * -way
          : seen[k + 1]! + (seen[k + 2]! - seen[k + 1]!) * way;
      const open = row(0) * (1 - side) + row(3) * side;
      const power =
        ((size * face * FORCE * open) / (1 + (far / 2.5) ** 2)) *
        (1 - (far / REACH) ** 2);
      r += power * tint.r;
      g += power * tint.g;
      b += power * tint.b;
    }
    out.setXYZ(i, r, g, b);
  }
  return out;
}

/** Où l'on lit la lumière calculée, autour de la carrosserie, en part de sa taille */
const WAYS = [-1, 0, 1] as const;
const SIDES = [-1, 1] as const;

/**
 * La lumière d'une carte de l'éditeur, lue en six points et fondue d'un sommet à l'autre :
 * ses quatre circuits de lampes (`lamps`), leur teinte et la part de ciel (`tone`).
 */
export function bakedOn(
  { body: { min, max }, x, y, z, yaw = 0, scale = 1 }: CarSpot,
  { nearby }: Pick<Glow, "nearby">,
): Lit {
  const [a, b] = [(max[0] - min[0]) / 2, (max[2] - min[2]) / 2];
  const [long, wide] = [Math.max(a, b), Math.min(a, b) + 0.15];
  const [cos, sine] = [Math.cos(yaw), Math.sin(yaw)];
  const found = new Float32Array(STRIDE);
  const points = SIDES.flatMap((side) =>
    WAYS.map((way) => {
      const [u, v] = [way * long * 0.8, side * wide];
      nearby.at(
        ...([x + u * cos + v * sine, y + 0.8 * scale] as const),
        ...([z + v * cos - u * sine, found] as const),
      );
      const [sky, ...rest] = found;
      const lamps = rest.slice(0, CIRCUITS);
      return [
        ...lamps.map((one) => Math.min(1, one / BRIGHT)),
        ...[found[TONE]!, found[TONE + 1]!, found[TONE + 2]!],
        Math.min(1, sky!),
      ];
    }),
  );
  return (_, model) => {
    const place = model.getAttribute("position");
    const [lamps, tone] = [0, 1].map(
      () => new BufferAttribute(new Float32Array(place.count * 4), 4),
    );
    for (let i = 0; i < place.count; i++) {
      const way = clamp((place.getX(i) * scale) / (long * 0.8), -1, 1);
      const side = clamp(0.5 + (place.getZ(i) * scale) / (2 * wide), 0, 1);
      const back = way < 0 ? 0 : 1;
      const along = way - back + 1;
      for (let k = 0; k < 8; k++) {
        const row = (from: number) =>
          points[from + back]![k]! * (1 - along) +
          points[from + back + 1]![k]! * along;
        const value = row(0) * (1 - side) + row(3) * side;
        (k < 4 ? lamps! : tone!).setComponent(i, k % 4, value);
      }
    }
    return { lamps: lamps!, tone: tone! };
  };
}

const clamp = (v: number, low: number, high: number) =>
  Math.max(low, Math.min(high, v));

/** Au fond d'une pièce sans fenêtre, comme sur ses murs (craft-view.ts) */
const INDOORS = 0.16;
/** Une lampe de l'éditeur compte davantage que dans `FORCE` */
const SOFT = 0.7;

/** Ce que les lampes envoient à ce point, et ce qu'il y reste du ciel */
function lightOf(glow: Glow | null): readonly [Node<"vec3">, Node<"float">] {
  if (!glow) {
    return [attribute<"vec3">("lamps", "vec3"), float(1)];
  }
  const tone = attribute<"vec4">("tone", "vec4");
  const [one, two, three, four] = glow.power;
  const force = attribute<"vec4">("lamps", "vec4")
    .dot(vec4(one!, two!, three!, four!))
    .mul(glow.bright * SOFT);
  return [tone.xyz.mul(force), mix(float(INDOORS), float(1), tone.w)];
}

/** La tôle : sa couleur, un grain, ses lumières, et le ciel qui glisse sur ce qui brille */
function bodywork(glow: Glow | null): MeshLambertNodeMaterial {
  const material = new MeshLambertNodeMaterial();
  const kept = attribute<"vec4">("color", "vec4");
  const [lamps, above] = lightOf(glow);
  const cell = uv().mul(64).floor();
  const grain = fract(sin(cell.dot(vec2(12.9898, 78.233))).mul(43758.5453));
  const paint = kept.rgb.pow(2.2).mul(grain.mul(0.1).add(0.9));
  // (sous la caisse, presque pas de lumière)
  const low = smoothstep(0.02, 0.55, positionLocal.y).mul(0.55).add(0.45);
  const under = mix(0.3, 1, smoothstep(-0.9, 0.1, normalWorld.y));
  const held = low.mul(under);
  const lit = kept.a
    .sub(DARK)
    .div(1 - DARK)
    .mul(FULL)
    .max(0);
  const gloss = step(0.05, kept.a).mul(step(kept.a, DARK - 0.02));
  const gaze = cameraPosition.sub(positionWorld).normalize();
  const slant = gaze.dot(normalWorld).abs().oneMinus();
  const back = gaze.reflect(normalWorld).negate();
  const sky = mix(
    color("#0d1020"),
    color("#8ea4d8"),
    smoothstep(-0.05, 0.5, back.y),
  );
  const fresnel = slant.mul(slant).mul(slant).mul(0.75).add(0.16);
  const wax = mix(0.25, 1, gloss);
  material.colorNode = paint.mul(held);
  material.aoNode = above;
  material.emissiveNode = paint
    .mul(lamps)
    .mul(held)
    .mul(1.75)
    .add(paint.mul(lit))
    .add(
      sky
        .mul(above)
        .add(lamps.mul(0.55))
        .mul(fresnel)
        .mul(wax)
        .mul(held)
        .mul(0.55),
    );
  return material;
}
