import {
  type Bone,
  type Camera,
  Group,
  type Material,
  Mesh,
  type Object3D,
  SkinnedMesh,
  Sphere,
  Vector3,
} from "three/webgpu";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import type { Extra } from "../../craft/extras-at";
import type { Nerves } from "../../craft/startle";
import type { CastId } from "../../sim/cast";
import { GESTES, Idles } from "../../sim/idles";
import { Expression } from "../../sim/expression";
import { createRng } from "../../sim/rng";
import { forget } from "../dispose";
import { LiveFace } from "../look/live-face";
import type { Glow } from "../works/matter";
import { lampLit, type Presence, present, soak } from "./presence";
import { lean, postureOf, wear } from "./reel";
import { bonesIn } from "./rehearse";
import type { Role } from "./wardrobe";

/** D'une pose à un geste, et retour (s) */
const GLIDE = 0.35;
/** Leurs ombres : comme celles des adversaires, jusqu'à cette distance (m) */
const SHADE = 20;
/** Au-delà, ou derrière nous, on les anime moins souvent : distance (m), puis temps (s) */
const NEAR = 14;
const FAR = 32;
const SOME = 1 / 24;
const RARE = 1 / 8;

/** Il suit des yeux qui passe aussi près (m), et devant lui ; à fond, l'œil est tourné d'autant (rad) */
const NOTICED = 7;
const ASIDE = 0.8;
/** La lumière qu'il reçoit : celle de sa poitrine (m) */
const CHEST = 1.2;

const soft = (t: number): number => {
  const u = Math.min(1, Math.max(0, t));
  return u * u * (3 - 2 * u);
};

/** Quelqu'un qui attend, sur place */
class Actor {
  readonly root = new Group();
  private readonly meshes: Mesh[] = [];
  private readonly bones: readonly Bone[];
  private readonly hips: Bone;
  private readonly idles: Idles;
  /** Sa posture, et celle vers laquelle il glisse */
  private readonly now: Float32Array;
  private readonly next: Float32Array;
  private time: number;
  rank = 0;
  /** Son visage, sa lumière */
  private readonly own: Presence[] = [];
  private readonly shown: LiveFace[] = [];
  private readonly mood: Expression;
  private matter: Material;
  private scared = false;
  private aside: number | null = null;
  private gaze = 0;
  private geste: string | null = null;
  /** Le temps passé depuis qu'on l'a bougé (s) */
  private owed = 0;

  constructor(
    readonly id: CastId,
    readonly role: Role,
    seed: number,
  ) {
    const { model, repertoire } = role;
    const body = clone(model) as Object3D;
    this.root.add(body);
    body.traverse((object) => {
      if (object instanceof Mesh) {
        this.meshes.push(object);
        this.own.push(present(object));
        object.castShadow = true;
      }
      if (object instanceof SkinnedMesh) {
        // (elle ne suit pas les os : assez large pour tous ses gestes)
        object.boundingSphere = new Sphere(new Vector3(0, 1, 0), 1.6);
      }
    });
    const { bones, hips } = bonesIn(body, repertoire.bones);
    [this.bones, this.hips] = [bones, hips];
    [this.now, this.next] = [postureOf(bones), postureOf(bones)];
    // (deux jumeaux ne respirent pas ensemble)
    const rng = createRng(1 + seed * 7919);
    this.time = rng() * 12;
    this.idles = new Idles(rng, [...repertoire.gestes.keys()]);
    this.mood = new Expression(rng);
    this.matter = role.matter;
    if (role.alive) {
      for (const mesh of this.meshes) {
        this.shown.push(new LiveFace(mesh.morphTargetInfluences ?? [], null));
      }
      this.own.forEach((one) => (one.face = this.mood.face));
    }
    this.act(0);
  }

  /** `rank` : le sien, parmi ceux de la carte */
  put({ x, y, z, turn, scale }: Extra, rank: number): void {
    this.rank = rank;
    this.root.position.set(x, y, z);
    this.root.rotation.y = turn;
    this.root.scale.setScalar(scale);
  }

  /** Éclairé comme le décor autour de lui */
  light(matter: Material, nearby: Glow["nearby"]): void {
    this.matter = matter;
    this.meshes.forEach((mesh) => (mesh.material = matter));
    const { x, y, z } = this.root.position;
    const at = { x, y: y + CHEST * this.root.scale.y, z };
    this.own.forEach((one) => soak(one, nearby, at));
  }

  /** `aside` : où est celui qui passe, d'un côté ou de l'autre (rad) ; nul : personne à regarder */
  watch(aside: number | null): void {
    this.aside = aside;
  }

  /** `every` : on ne le bouge pas plus souvent (s) ; `fear` : de 0, tranquille, à 1 */
  update(dt: number, fear: number, every: number): void {
    this.owed += dt;
    if (this.owed >= every) {
      this.act(this.owed, fear);
      this.owed = 0;
    }
  }

  shade(on: boolean): void {
    for (const mesh of this.meshes) {
      mesh.castShadow = on;
    }
  }

  /** Dans l'ombre de l'étage regardé, ou non */
  dim(on: boolean): void {
    const worn = on ? this.role.dim : this.matter;
    this.meshes.forEach((mesh) => (mesh.material = worn));
  }

  /** Sa géométrie et sa matière servent aussi à ses doubles : il ne rend que ses os */
  dispose(): void {
    this.root.removeFromParent();
    this.meshes.forEach((mesh) => {
      forget(mesh);
      (mesh as Partial<SkinnedMesh>).skeleton?.dispose();
    });
  }

  private act(dt: number, fear = 0): void {
    const { now, next, idles } = this;
    const { stand, cower, gestes } = this.role.repertoire;
    this.time += dt;
    stand.at(this.time, now);
    if (fear === 0) {
      // (effrayé, il reprendra son geste où il en était)
      idles.step(dt);
    }
    const { geste, at } = idles;
    const reel = geste && gestes.get(geste);
    if (reel) {
      reel.at(at, next);
      const left = GESTES[geste].time - at;
      lean(now, next, soft(Math.min(at, left) / GLIDE));
    }
    if (fear > 0) {
      cower.at(this.time, next);
      lean(now, next, fear);
    }
    wear(now, this.bones, this.hips);
    if (this.shown.length > 0) {
      this.look(dt, fear, geste);
    }
  }

  /** Il cligne, regarde qui passe, bâille pour de vrai, et s'effraie */
  private look(dt: number, fear: number, geste: string | null): void {
    const { mood, shown, aside } = this;
    const scared = fear > 0;
    if (scared !== this.scared) {
      this.scared = scared;
      mood.feel(scared ? "surprise" : "neutre");
    }
    if (geste !== this.geste) {
      this.geste = geste;
      const air = geste === "bailler" ? "dormeur" : "joie";
      if (!scared && (geste === "bailler" || geste === "saluer")) {
        mood.feel(air, GESTES[geste].time - 2 * GLIDE);
      }
    }
    mood.update(dt);
    if (aside !== null) {
      const to = Math.max(-1, Math.min(1, aside / ASIDE));
      this.gaze += (to - this.gaze) * Math.min(1, dt * 9);
      mood.face.gaze = this.gaze;
    } else {
      this.gaze = mood.face.gaze;
    }
    shown.forEach((face) => face.show(mood.face));
  }
}

/** Les gens d'une carte : chacun un dessin, et son ombre s'il est près */
export class People {
  readonly root = new Group();
  private actors: Actor[] = [];
  private readonly ahead = new Vector3();
  private readonly gap = new Vector3();

  /** Les matières éclairées par les lampes, une par personnage */
  private readonly lit = new Map<Role, Material>();
  private nearby: Glow["nearby"] | null;

  constructor(
    private readonly role: (id: CastId) => Role | null,
    private readonly glow?: Glow,
  ) {
    this.nearby = glow?.nearby ?? null;
  }

  /** Les gens de cette liste ; un corps déjà là sert à celui qui lui ressemble */
  show(all: readonly Extra[]): void {
    const spare = this.actors;
    this.actors = all.flatMap((one, i) => {
      if (one.kind !== "person") {
        return [];
      }
      const role = this.role(one.id);
      if (!role) {
        return [];
      }
      const same = spare.findIndex(({ id }) => id === one.id);
      const actor =
        same < 0 ? new Actor(one.id, role, i) : spare.splice(same, 1)[0]!;
      actor.put(one, i);
      this.root.add(actor.root);
      return actor;
    });
    spare.forEach((actor) => actor.dispose());
    if (this.nearby) {
      this.soak(this.nearby);
    }
  }

  /** La lumière de la carte, à la place de chacun ; à redonner quand elle change */
  soak(nearby: Glow["nearby"]): void {
    const { glow, lit } = this;
    this.nearby = nearby;
    if (!glow) {
      return;
    }
    for (const actor of this.actors) {
      const { role } = actor;
      let matter = lit.get(role);
      if (!matter) {
        matter = lampLit(role.matter, glow);
        lit.set(role, matter);
      }
      actor.light(matter, nearby);
    }
  }

  /** `nerves` : ceux de la liste reçue par `show` ; sans eux, rien ne leur fait peur */
  update(dt: number, eye: Camera | null, nerves: Nerves | null): void {
    const { actors, ahead, gap } = this;
    eye?.getWorldDirection(ahead);
    for (let i = 0; i < actors.length; i++) {
      const actor = actors[i]!;
      let every = 0;
      if (eye) {
        gap.copy(actor.root.position).sub(eye.position);
        const far = gap.length();
        actor.shade(far < SHADE);
        const behind = gap.dot(ahead) < -1.5;
        every = behind || far > FAR ? RARE : far > NEAR ? SOME : 0;
        const { y } = actor.root.rotation;
        const toward = Math.atan2(-gap.x, -gap.z) - y;
        const aside = Math.atan2(Math.sin(toward), Math.cos(toward));
        const seen = far < NOTICED && Math.abs(aside) < Math.PI / 2;
        actor.watch(seen ? aside : null);
      }
      actor.update(dt, nerves ? nerves.fear(actor.rank) : 0, every);
    }
  }

  /** Rien de ce qui part de plus haut que `top` (m), et plus sombre sous `deep` */
  under(top: number, deep: number): void {
    for (const actor of this.actors) {
      const { y } = actor.root.position;
      actor.root.visible = y < top;
      actor.dim(y < deep);
    }
  }

  dispose(): void {
    this.actors.forEach((actor) => actor.dispose());
    this.actors = [];
    this.lit.forEach((matter) => matter.dispose());
    this.lit.clear();
    this.root.removeFromParent();
  }
}
