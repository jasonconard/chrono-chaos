import {
  BufferGeometry,
  DataTexture,
  Float32BufferAttribute,
  FloatType,
  Mesh,
  MeshBasicNodeMaterial,
  type Node,
  type Object3D,
  RedFormat,
  Vector3,
} from "three/webgpu";
import {
  attribute,
  color,
  cross,
  float,
  ivec2,
  mix,
  normalWorld,
  positionGeometry,
  positionWorld,
  smoothstep,
  textureLoad,
  uniform,
  varying,
  vec2,
  vec3,
} from "three/tsl";
import { createRng } from "../sim/rng";
import { CELL, type Cover } from "./rain-cover";

/** Gouttes, et éclaboussures au sol : un seul dessin */
const DROPS = 1000;
const SPLASHES = 320;
/** Côté et hauteur de la boîte où la pluie tourne en rond, devant l'œil (m) */
const BOX = 26;
const TALL = 14;
const AHEAD = 7;
/** Vitesse d'une goutte (m/s), longueur de son trait (m), et comment le vent la couche */
const SPEED = 15;
const LONG = 0.42;
const LEAN = { x: 0.09, z: 0.035 } as const;
/** Durée d'une éclaboussure (s), et sa taille (m) */
const LIFE = 0.36;
const SPLASH = 0.05;
/** Le temps revient à zéro sans qu'on le voie : un nombre entier de chutes (s) */
const LOOP = (TALL / SPEED) * 600;
/** Un abri compte à partir de cette hauteur (m) : un tonneau n'en est pas un */
const SHELTER = 1.9;
/** Ce qu'il reste de la couleur d'un sol mouillé */
export const SOAKED = [0.64, 0.65, 0.7] as const;

/**
 * La pluie d'une carte faite de modules. La carte graphique fait tout : elle place les
 * gouttes autour de l'œil, et les cache sous les toits grâce à la hauteur du dessus de la
 * carte (rain-cover.ts), qui dit aussi où le sol est mouillé.
 */
export class Rain {
  readonly mesh: Mesh;
  private readonly time = uniform(0);
  private readonly middle = uniform(new Vector3());
  private readonly eye = uniform(new Vector3());
  private readonly look = new Vector3();
  private readonly tops: DataTexture;

  constructor(
    private readonly cover: Cover,
    tint: string,
  ) {
    const { wide, deep, tops } = cover;
    this.tops = new DataTexture(tops, wide, deep, RedFormat, FloatType);
    this.tops.needsUpdate = true;
    const material = new MeshBasicNodeMaterial({
      ...{ transparent: true, depthWrite: false },
      ...{ side: 2, forceSinglePass: true },
    });
    const { place, alpha } = this.fall();
    material.positionNode = place;
    material.colorNode = color(tint);
    material.opacityNode = varying(alpha);
    // (libérée avec sa matière : disposeTree ne voit pas les textures d'un calcul)
    material.addEventListener("dispose", () => this.tops.dispose());
    this.mesh = new Mesh(quads(), material);
    this.mesh.frustumCulled = false;
    // (avant les vitres : on la voit au travers)
    this.mesh.renderOrder = -1;
  }

  update(dt: number, eye: Object3D): void {
    this.time.value = (this.time.value + dt) % LOOP;
    this.eye.value.copy(eye.position);
    eye.getWorldDirection(this.look).setY(0);
    this.middle.value.copy(this.look).multiplyScalar(AHEAD).add(this.eye.value);
  }

  /** La couleur d'une matière, plus sombre là où il pleut dessus */
  soak(paint: Node<"vec3">): Node<"vec3"> {
    const over = this.topAt(positionWorld.xz).sub(positionWorld.y);
    const open = over.lessThan(SHELTER).select(1, 0);
    const flat = smoothstep(0.35, 0.6, normalWorld.y);
    return paint.mul(mix(vec3(1), vec3(...SOAKED), open.mul(flat)));
  }

  /** La hauteur du dessus de la carte à cet endroit ; ailleurs, le sol */
  private topAt(at: Node<"vec2">): Node<"float"> {
    const { low, wide, deep } = this.cover;
    const cell = at
      .sub(vec2(...low))
      .div(CELL)
      .add(0.5)
      .floor()
      .clamp(vec2(0), vec2(wide - 1, deep - 1));
    return textureLoad(this.tops, ivec2(cell)).r;
  }

  /** Où est chaque coin d'une goutte ou d'une éclaboussure, et combien on la voit */
  private fall(): { place: Node<"vec3">; alpha: Node<"float"> } {
    const { time, middle, eye } = this;
    const corner = positionGeometry;
    const seed = attribute<"vec3">("seed", "vec3");
    /** Ramène autour du milieu ce qui en sort, sans que rien ne bouge dans le monde */
    const wrap = (at: Node<"vec2">) => {
      const from = middle.xz.sub(BOX / 2);
      return at.sub(from).mod(BOX).add(from);
    };
    const near = (at: Node<"vec3">) =>
      smoothstep(BOX * 0.62, BOX * 0.3, at.sub(eye).length());

    // ---- une goutte : un trait couché par le vent, tourné vers l'œil
    const bottom = middle.y.sub(TALL * 0.4);
    const y = seed.y
      .mul(TALL)
      .sub(time.mul(SPEED))
      .sub(bottom)
      .mod(TALL)
      .add(bottom)
      .toVar();
    const lean = vec2(LEAN.x, LEAN.z);
    const spot = wrap(seed.xz.mul(BOX).add(lean.mul(y))).toVar();
    const drop = vec3(spot.x, y, spot.y).toVar();
    const way = vec3(LEAN.x, 1, LEAN.z).normalize();
    const side = cross(way, eye.sub(drop)).normalize();
    const thick = drop.sub(eye).length().mul(0.0011).add(0.0035);
    const wet = y.greaterThan(this.topAt(spot)).select(1, 0);
    const streak = drop
      .add(way.mul(corner.y).mul(LONG).mul(wet))
      .add(side.mul(corner.x).mul(thick).mul(wet));

    // ---- une éclaboussure : une petite corolle qui s'ouvre, retombe, et change de place
    const beat = time.div(LIFE).add(seed.y.mul(7));
    const turn = beat.floor();
    const age = beat.fract();
    const at = wrap(
      seed.xz.mul(BOX).add(turn.mul(vec2(5.17, 8.31)).mod(BOX)),
    ).toVar();
    const ground = vec3(at.x, this.topAt(at), at.y).toVar();
    const across = vec3(eye.z.sub(ground.z), 0, ground.x.sub(eye.x));
    const size = age.mul(Math.PI).sin().mul(SPLASH);
    const crown = ground
      .add(across.normalize().mul(corner.x).mul(corner.y).mul(size))
      .add(vec3(0, 1, 0).mul(corner.y).mul(size));

    const landed = corner.z.greaterThan(0.5);
    return {
      place: landed.select(crown, streak),
      alpha: landed.select(near(ground).mul(0.42), near(drop).mul(float(0.34))),
    };
  }
}

/** Un rectangle par goutte puis par éclaboussure ; `z` dit laquelle des deux */
function quads(): BufferGeometry {
  const rng = createRng(9);
  const corners: number[] = [];
  const seeds: number[] = [];
  const index: number[] = [];
  for (let i = 0; i < DROPS + SPLASHES; i++) {
    const kind = i < DROPS ? 0 : 1;
    const seed = [rng(), rng(), rng()];
    for (const [x, y] of [
      ...([
        [-1, 0],
        [1, 0],
        [1, 1],
        [-1, 1],
      ] as const),
    ]) {
      corners.push(x, y, kind);
      seeds.push(...seed);
    }
    index.push(...[0, 1, 2, 0, 2, 3].map((k) => 4 * i + k));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(corners, 3));
  geometry.setAttribute("seed", new Float32BufferAttribute(seeds, 3));
  geometry.setIndex(index);
  return geometry;
}
