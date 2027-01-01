import {
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  Group,
  LoopOnce,
  Mesh,
  Object3D,
  Vector3,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import type { Weapon } from "../sim/weapon";
import { disposeTree } from "./dispose";
import { type HandKit, graft } from "./hand-kit";
import { Carrier, WeaponMotion } from "./weapon-motion";
import { SHRINK, STILL, WeaponClip } from "./weapon-view";

/** Place de la poignée devant l'œil (m), comme dans design/viewmodels/bow.py */
const HOLD = {
  bow: { x: 0.065, y: -0.165, z: -0.52 },
  sling: { x: 0.08, y: -0.245, z: -0.45 },
} as const;
/** Passage d'un geste à la corde qu'on tend (s) */
const BLEND = 0.09;

/** L'arc, ou le lance-pierre, et les deux mains, accrochés à la caméra. La corde suit la charge. */
export class BowView {
  readonly root = new Group();
  private readonly motion = new WeaponMotion();
  private readonly mixer: AnimationMixer;
  private readonly actions = new Map<string, AnimationAction>();
  private readonly tip: Object3D;
  /** Le geste en cours ; nul quand la corde suit la charge */
  private gesture: AnimationAction | null = null;
  private drawn = 0;
  private readonly pinch: Mesh;
  /** Dans une vraie main (casque), plus devant l'œil */
  private loose = false;

  private constructor(
    private readonly model: Group,
    private readonly hold: { x: number; y: number; z: number },
    clips: readonly AnimationClip[],
    kit: HandKit,
  ) {
    model.rotation.y = Math.PI;
    model.traverse((object) => {
      if (object instanceof Mesh) {
        object.receiveShadow = true;
        object.frustumCulled = false;
      }
    });
    graft(model, "weapon", kit.make("Bow", "L"));
    this.pinch = kit.make("Pinch", "R");
    graft(model, "handR", this.pinch);
    this.tip = model.getObjectByName("muzzle") ?? model;
    this.root.scale.setScalar(SHRINK);
    this.root.add(model);
    this.mixer = new AnimationMixer(model);
    for (const clip of clips) {
      const action = this.mixer.clipAction(clip);
      if (action) {
        action.setLoop(LoopOnce, 1).clampWhenFinished = true;
        this.actions.set(clip.name, action);
      }
    }
    this.play("Draw");
  }

  static async load(
    url: string,
    kind: keyof typeof HOLD,
    kit: HandKit,
  ): Promise<BowView> {
    const { scene, animations } = await new GLTFLoader().loadAsync(url);
    return new BowView(scene, HOLD[kind], animations, kit);
  }

  play(name: WeaponClip): void {
    this.mixer.stopAllAction();
    this.gesture = this.actions.get(name)?.reset() ?? null;
    this.gesture?.play();
  }

  fire(): void {
    this.play("Fire");
    this.drawn = 0;
  }

  show(on: boolean): void {
    this.model.visible = on;
  }

  loosen(on: boolean): void {
    this.loose = on;
    this.root.scale.setScalar(on ? 1 : SHRINK);
    this.pinch.visible = !on;
  }

  /** La main droite est sur la corde, ou ailleurs */
  clasp(on: boolean): void {
    this.pinch.visible = on;
  }

  update(dt: number, by: Carrier, weapon: Weapon): void {
    const { motion, root, gesture, hold } = this;
    const pull = this.actions.get("Pull");
    this.drawn += (weapon.drawn - this.drawn) * (1 - Math.exp(-30 * dt));
    if (pull && gesture && !gesture.isRunning()) {
      pull.reset().play().crossFadeFrom(gesture, BLEND, false);
      pull.paused = true;
      this.gesture = null;
    }
    if (pull && !this.gesture) {
      pull.time = this.drawn * pull.getClip().duration;
    }
    this.mixer.update(dt);
    motion.update(dt, this.loose ? STILL : by);
    if (this.loose) {
      root.position.set(0, 0, 0);
      root.rotation.x = 0;
      return;
    }
    root.position
      .set(hold.x + motion.x, hold.y + motion.y, hold.z + motion.z)
      .multiplyScalar(SHRINK);
    root.rotation.x = motion.pitch;
  }

  /** Pointe de la flèche, dans le monde */
  tipAt(out: Vector3): Vector3 {
    return this.tip.getWorldPosition(out);
  }

  dispose(): void {
    this.mixer.stopAllAction();
    disposeTree(this.root);
  }
}
