import {
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  LoopOnce,
  LoopRepeat,
  Mesh,
  Object3D,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { disposeTree } from "./dispose";

/** Un personnage animé, chargé depuis un .glb */
export class CharacterView {
  private readonly mixer: AnimationMixer;
  private readonly actions = new Map<string, AnimationAction>();
  private current: AnimationAction | null = null;

  private constructor(
    readonly root: Object3D,
    private readonly clips: AnimationClip[],
  ) {
    this.mixer = new AnimationMixer(root);
    for (const clip of clips) {
      const action = this.mixer.clipAction(clip);
      if (action) {
        this.actions.set(clip.name, action);
      }
    }
    this.mixer.addEventListener("finished", () => this.play("Idle"));
    this.play("Idle");
  }

  static async load(url: string): Promise<CharacterView> {
    const { scene, animations } = await new GLTFLoader().loadAsync(url);
    scene.traverse((object) => {
      if (object instanceof Mesh) {
        object.castShadow = true;
        // (la boîte englobante d'un maillage animé ne suit pas ses os)
        object.frustumCulled = false;
      }
    });
    return new CharacterView(scene, animations);
  }

  /** Un double, animé à part : géométrie et texture partagées */
  copy(): CharacterView {
    return new CharacterView(clone(this.root), this.clips);
  }

  play(name: string, once = false): void {
    const next = this.actions.get(name);
    if (!next || next === this.current) {
      return;
    }
    next.reset().setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    next.play();
    this.current?.crossFadeTo(next, 0.2, false);
    this.current = next;
  }

  update(elapsed: number): void {
    this.mixer.update(elapsed);
  }

  dispose(): void {
    this.mixer.stopAllAction();
    disposeTree(this.root);
  }
}
