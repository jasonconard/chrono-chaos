import {
  type Camera,
  Euler,
  Group,
  Matrix4,
  type Mesh,
  MeshLambertNodeMaterial,
  type Node,
  Quaternion,
  type UniformNode,
  Vector3,
  Vector4,
} from "three/webgpu";
import {
  attribute,
  float,
  mix,
  texture,
  uniformArray,
  uv,
  vec4,
} from "three/tsl";
import { BRIGHT, STRIDE, TONE } from "../../craft/bake";
import { BEASTS, type BeastId } from "../../craft/extras";
import type { Extra } from "../../craft/extras-at";
import { type Flyway, flywayOf } from "../../craft/flyway";
import { type Nerves, isBird } from "../../craft/startle";
import type { Block } from "../../sim/room";
import { glance } from "../alley-life";
import { discard } from "../dispose";
import { Swarm } from "../swarm";
import type { Glow } from "../works/matter";
import { type Mood, moveBeast, still } from "./beast-moves";
import type { Limb, Menagerie } from "./wardrobe";

type Beast = Extra & { readonly kind: "beast" };

/** Au fond d'une pièce sans fenêtre, comme sur ses murs (craft-view.ts) */
export const INDOORS = 0.16;
/** Un chat suit des yeux ce qui passe à moins de (m) */
const WATCH = 14;
/** L'éditeur en ajoute une à la fois : on prévoit la place de quelques autres */
const SPARE = 4;
/** Un tour sur soi, et un coup d'œil, plus ou moins vifs (1/s) */
const TURNS = 4;
const LOOKS: Readonly<Record<BeastId, number>> = {
  ...{ poule: 14, corbeau: 18, pigeon: 20, chat: 5, chien: 2, rat: 9 },
};
/** Où l'on prend la lumière, au-dessus de ses pattes (m) */
const CHEST = 0.25;

/** Une bête, et où elle en est */
interface Critter {
  readonly beast: Beast;
  /** Son rang parmi tous les figurants, et dans son espèce */
  readonly rank: number;
  readonly slot: number;
  readonly flyway: Flyway | null;
  yaw: number;
  look: number;
  /** Où elle était à l'image d'avant, depuis sa place : elle vole devant elle */
  px: number;
  pz: number;
}

/** Le chemin le plus court d'un angle à un autre */
const toward = (from: number, to: number): number =>
  Math.atan2(Math.sin(to - from), Math.cos(to - from));

const CALM: Mood = { fear: 0, since: Infinity };

/** Toutes les bêtes d'une carte, d'un seul dessin */
export class Herd {
  readonly root = new Group();
  private swarm: Swarm<string> | null = null;
  private menagerie: Menagerie | null = null;
  /** De la place pour combien de chaque espèce */
  private room = new Map<BeastId, number>();
  private critters: readonly Critter[] = [];
  private readonly motion = still();
  private readonly mood = { ...CALM };
  private time = 0;
  /** La lumière sur chaque morceau : ses quatre lampes, puis leur teinte et le ciel ; `nearby` : où la lire */
  private nearby: Glow["nearby"] | null;
  private lamps: Vector4[] = [];
  private tones: Vector4[] = [];
  private readonly body = new Matrix4();
  private readonly limb = new Matrix4();
  private readonly spot = new Vector3();
  private readonly size = new Vector3();
  private readonly turn = new Quaternion();
  private readonly bend = new Quaternion();
  private readonly angles = new Euler(0, 0, 0, "YXZ");

  /** `blocks` : les murs, qu'un oiseau effrayé contourne ; sans eux, il ne s'envole pas */
  constructor(
    private readonly glow?: Glow,
    private readonly blocks: readonly Block[] | null = null,
  ) {
    this.nearby = glow?.nearby ?? null;
  }

  /** Les bêtes de cette liste ; aucune tant que leurs modèles ne sont pas là */
  show(all: readonly Extra[], menagerie: Menagerie | null): void {
    const counts = new Map<BeastId, number>();
    this.critters = (menagerie ? all : []).flatMap((beast, rank) => {
      if (beast.kind !== "beast") {
        return [];
      }
      const slot = counts.get(beast.id) ?? 0;
      counts.set(beast.id, slot + 1);
      const { blocks } = this;
      return {
        ...{ beast, rank, slot, yaw: 0, look: 0, px: 0, pz: 0 },
        flyway: blocks && isBird(beast) ? flywayOf(beast, blocks) : null,
      };
    });
    const fits = [...counts].every(([id, n]) => n <= (this.room.get(id) ?? 0));
    if (!fits) {
      this.gather(menagerie!, counts);
    }
    this.hide(counts);
    if (this.nearby) {
      this.soak(this.nearby);
    }
    if (this.swarm) {
      this.swarm.mesh.visible = this.critters.length > 0;
    }
    this.update(0, null, null);
  }

  /** La lumière de la carte, à la place de chacune ; à redonner quand elle change */
  soak(nearby: Glow["nearby"]): void {
    this.nearby = nearby;
    const found = new Float32Array(STRIDE);
    for (const { beast, slot } of this.critters) {
      const { id, x, y, z, scale } = beast;
      nearby.at(x, y + CHEST * scale, z, found);
      const [one, two, three, four] = [1, 2, 3, 4].map((k) =>
        Math.min(1, found[k]! / BRIGHT),
      ) as [number, number, number, number];
      for (const { key } of this.limbs(id)) {
        const at = this.swarm!.rank(key, slot);
        this.lamps[at]!.set(one, two, three, four);
        this.tones[at]!.set(
          ...([found[TONE]!, found[TONE + 1]!, found[TONE + 2]!] as const),
          Math.min(1, found[0]!),
        );
      }
    }
  }

  /** `nerves` : ceux de la liste reçue par `show` ; sans eux, rien ne leur fait peur */
  update(dt: number, eye: Camera | null, nerves: Nerves | null): void {
    this.time += dt;
    for (const critter of this.critters) {
      this.move(critter, dt, eye, nerves);
    }
  }

  /** Rien de ce qui part de plus haut que `top` (m), et plus sombre sous `deep` */
  under(top: number, deep: number): void {
    this.update(0, null, null);
    for (const { beast, slot } of this.critters) {
      const { id, y } = beast;
      for (const { key } of this.limbs(id)) {
        this.tones[this.swarm!.rank(key, slot)]!.w = y < deep ? 0.5 : 1;
        if (y >= top) {
          this.swarm!.put(key, slot, null);
        }
      }
    }
  }

  dispose(): void {
    this.drop();
    this.critters = [];
    this.root.removeFromParent();
  }

  private limbs(id: BeastId): readonly Limb[] {
    return this.menagerie!.limbs[id];
  }

  /** Un nouveau dessin, avec de la place pour toutes celles-là */
  private gather(
    menagerie: Menagerie,
    counts: ReadonlyMap<BeastId, number>,
  ): void {
    const again = this.swarm !== null;
    this.drop();
    this.menagerie = menagerie;
    const models: Record<string, Limb["geometry"]> = {};
    const copies: Record<string, number> = {};
    for (const id of BEASTS) {
      const n = Math.max(counts.get(id) ?? 0, this.room.get(id) ?? 0);
      const room = again ? Math.ceil(n / SPARE) * SPARE : n;
      this.room.set(id, room);
      for (const { key, geometry } of room > 0 ? menagerie.limbs[id] : []) {
        models[key] = geometry;
        copies[key] = room;
      }
    }
    this.swarm = new Swarm(models, copies, new MeshLambertNodeMaterial());
    const total = Object.values(copies).reduce((sum, n) => sum + n, 0);
    this.lamps = Array.from({ length: total }, () => new Vector4());
    this.tones = Array.from({ length: total }, () => new Vector4(1, 1, 1, 1));
    const { mesh } = this.swarm;
    this.paint(mesh.material as MeshLambertNodeMaterial, menagerie);
    mesh.castShadow = mesh.receiveShadow = true;
    this.root.add(mesh);
  }

  /** L'image du fichier, à facettes ; éclairée comme les mécanismes (works/matter.ts) */
  private paint(material: MeshLambertNodeMaterial, { map }: Menagerie): void {
    material.flatShading = true;
    const who = attribute<"float">("who", "float").toInt();
    // (lus par sommet : d'un point à l'autre, un rang s'arrondirait mal)
    const tone = uniformArray<"vec4">(this.tones, "vec4")
      .element(who)
      .toVarying();
    const paint: Node<"vec3"> = texture(map, uv()).rgb;
    if (!this.glow) {
      material.colorNode = paint.mul(tone.w);
      return;
    }
    const [one, two, three, four] = this.glow.power as [
      ...[UniformNode<"float", number>, UniformNode<"float", number>],
      ...[UniformNode<"float", number>, UniformNode<"float", number>],
    ];
    const lamp = uniformArray<"vec4">(this.lamps, "vec4")
      .element(who)
      .toVarying();
    const force = lamp.dot(vec4(one, two, three, four));
    material.colorNode = paint;
    material.aoNode = mix(float(INDOORS), float(1), tone.w);
    material.emissiveNode = paint
      .mul(tone.rgb)
      .mul(force.mul(this.glow.bright));
  }

  /** Les places vides */
  private hide(counts: ReadonlyMap<BeastId, number>): void {
    for (const [id, room] of this.room) {
      for (let slot = counts.get(id) ?? 0; slot < room; slot++) {
        for (const { key } of this.limbs(id)) {
          this.swarm!.put(key, slot, null);
        }
      }
    }
  }

  private move(
    critter: Critter,
    dt: number,
    eye: Camera | null,
    nerves: Nerves | null,
  ): void {
    const { motion, mood, time, swarm } = this;
    const { beast, rank, slot, flyway } = critter;
    const { id, x, y, z, turn, scale } = beast;
    mood.fear = nerves ? nerves.fear(rank) : 0;
    mood.since = nerves ? nerves.since(rank) : Infinity;
    moveBeast(motion, id, time, rank, mood);
    let ox = 0;
    let oy = motion.hop * scale;
    let oz = 0;
    let goal = motion.yaw;
    if (motion.away > 0 && flyway) {
      // Il part devant lui, tourne un peu là-bas, et revient
      const far = motion.away;
      const loop = time * 1.3 + rank;
      ox = far * (flyway.dx + Math.sin(loop) * flyway.wide * far);
      oz = far * (flyway.dz + Math.cos(loop) * flyway.wide * far);
      oy = Math.min(1, far * 1.7) * flyway.up + Math.sin(time * 9) * 0.04 * far;
    }
    const vx = ox - critter.px;
    const vz = oz - critter.pz;
    if (motion.away > 0 && vx * vx + vz * vz > 1e-7) {
      goal = Math.atan2(vx, vz) - turn;
    }
    critter.px = ox;
    critter.pz = oz;
    const ease = dt > 0 ? Math.min(1, dt * TURNS) : 1;
    critter.yaw += toward(critter.yaw, goal) * ease;
    let look = motion.look;
    if (id === "chat" && eye && motion.away === 0 && mood.fear === 0) {
      const dx = eye.position.x - x;
      const dz = eye.position.z - z;
      if (dx * dx + dz * dz < WATCH * WATCH) {
        look = glance(dx, dz, turn + critter.yaw);
      }
    }
    critter.look +=
      (look - critter.look) * (dt > 0 ? Math.min(1, dt * LOOKS[id]) : 1);
    const { body, limb, spot, size, bend, angles } = this;
    const whole = this.turn;
    whole.setFromEuler(angles.set(motion.pitch, turn + critter.yaw, 0));
    // (tassée, elle s'élargit)
    const wide = scale * (1 + (1 - motion.squat) * 0.35);
    size.set(wide, scale * motion.squat, wide);
    body.compose(spot.set(x + ox, y + oy, z + oz), whole, size);
    for (const { name, key, pivot } of this.limbs(id)) {
      if (name === "corps") {
        swarm!.put(key, slot, body);
        continue;
      }
      switch (name) {
        case "tete":
          angles.set(motion.nod, critter.look, 0);
          break;
        case "queue":
          angles.set(0, motion.tail, 0);
          break;
        default:
          angles.set(0, 0, name === "aile-g" ? motion.wings : -motion.wings);
      }
      // (elle suit le corps sans s'écraser avec lui)
      bend.setFromEuler(angles).premultiply(whole);
      spot.copy(pivot).applyMatrix4(body);
      size.setScalar(scale);
      swarm!.put(key, slot, limb.compose(spot, bend, size));
    }
  }

  private drop(): void {
    if (this.swarm) {
      const mesh = this.swarm.mesh as Mesh;
      discard(mesh);
      (mesh.material as MeshLambertNodeMaterial).dispose();
      this.swarm = null;
    }
  }
}
