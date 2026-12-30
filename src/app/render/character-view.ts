import {
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  LoopOnce,
  LoopRepeat,
  Mesh,
  Object3D,
  Quaternion,
  SkinnedMesh,
  Sphere,
  Vector3,
} from "three/webgpu";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { disposeTree } from "./dispose";
import { Tongue } from "./tongue";

const LEGS = /^(root|hips|thigh|shin|foot)/;

export interface Halves {
  readonly name: string;
  readonly legs: AnimationClip;
  readonly arms: AnimationClip;
}

/** Une moitié du corps, qui passe d'une animation à l'autre en fondu */
class Half {
  name = "";
  current: AnimationAction | null = null;
  private readonly actions = new Map<string, AnimationAction>();

  constructor(mixer: AnimationMixer, clips: Halves[], part: "legs" | "arms") {
    for (const clip of clips) {
      const action = mixer.clipAction(clip[part]);
      if (action) {
        this.actions.set(clip.name, action);
      }
    }
  }

  add(name: string, action: AnimationAction): void {
    this.actions.set(name, action);
  }

  play(name: string, once: boolean, speed: number, restart: boolean): void {
    const next = this.actions.get(name);
    if (!next) {
      return;
    }
    next.timeScale = speed;
    if (next === this.current && !restart) {
      return;
    }
    // (rejouer le même gag repart de zéro, sans fondu possible avec lui-même)
    const same = next === this.current;
    next.reset().setLoop(once ? LoopOnce : LoopRepeat, once ? 1 : Infinity);
    next.clampWhenFinished = once;
    next.play();
    if (this.current && !same) {
      this.current.crossFadeTo(next, once ? 0.07 : 0.16, false);
    }
    this.current = next;
    this.name = name;
  }
}

/**
 * Un personnage animé, chargé depuis un .glb. Jambes et buste jouent chacun leur
 * animation : on peut courir en rechargeant.
 */
export class CharacterView {
  private readonly mixer: AnimationMixer;
  private readonly legs: Half;
  private readonly arms: Half;
  /** Elle vit sa vie par-dessus les animations ; nulle pour presque tous */
  readonly tongue: Tongue | null;
  private readonly poses = new Map<string, ReadonlyMap<string, Quaternion>>();

  private constructor(
    readonly root: Object3D,
    private readonly clips: Halves[],
  ) {
    this.mixer = new AnimationMixer(root);
    this.legs = new Half(this.mixer, clips, "legs");
    this.arms = new Half(this.mixer, clips, "arms");
    this.tongue = Tongue.of(root);
    this.play("Idle");
  }

  static async load(url: string): Promise<CharacterView> {
    const { scene, animations } = await new GLTFLoader().loadAsync(url);
    return CharacterView.of(scene, animations);
  }

  static of(scene: Object3D, animations: AnimationClip[]): CharacterView {
    scene.traverse((object) => {
      if (object instanceof Mesh) {
        object.castShadow = true;
      }
      if (object instanceof SkinnedMesh) {
        // (elle ne suit pas les os : assez large pour toutes les animations)
        object.boundingSphere = new Sphere(new Vector3(0, 1, 0), 3);
      }
    });
    return new CharacterView(scene, animations.map(split));
  }

  /** Un double, animé à part : géométrie et texture partagées */
  copy(): CharacterView {
    const root = clone(this.root);
    // (l'original a pu tourner : recopié, un demi-tour se lirait sur deux autres axes)
    root.rotation.set(0, 0, 0);
    return new CharacterView(root, this.clips);
  }

  /** Connaît-il cette animation ? */
  has(name: string): boolean {
    return this.clips.some((clip) => clip.name === name);
  }

  /** Une animation des jambes qui n'est pas dans son fichier */
  teach(clip: AnimationClip): void {
    this.legs.add(clip.name, this.mixer.clipAction(clip));
  }

  /** Une boucle, jambes et buste ensemble ou séparés, chacun à son allure */
  play(legs: string, arms = legs, speed = 1, armSpeed = speed): void {
    this.legs.play(legs, false, speed, false);
    this.arms.play(arms, false, armSpeed, false);
  }

  /** Une fois, depuis le début ; la dernière pose est tenue */
  act(name: string): void {
    this.legs.play(name, true, 1, true);
    this.arms.play(name, true, 1, true);
  }

  /** Un geste du buste, une fois, sans toucher aux jambes */
  gesture(name: string, legs: string, speed: number, pace = 1): void {
    this.legs.play(legs, false, pace, false);
    this.arms.play(name, true, speed, false);
  }

  /** Une pose, `at` secondes après le début, à mélanger à la main : l'orientation des os */
  pose(name: string, at = 0): ReadonlyMap<string, Quaternion> {
    let pose = this.poses.get(name);
    if (!pose) {
      const clip = this.clips.find((c) => c.name === name);
      pose = new Map(
        clip?.arms.tracks.map((track) => [
          track.name.split(".")[0]!,
          new Quaternion().fromArray(track.values, 4 * keyAt(track.times, at)),
        ]),
      );
      this.poses.set(name, pose);
    }
    return pose;
  }

  update(elapsed: number): void {
    this.mixer.update(elapsed);
    this.tongue?.update(elapsed);
  }

  dispose(): void {
    this.mixer.stopAllAction();
    disposeTree(this.root);
  }
}

function split({ name, tracks, duration }: AnimationClip): Halves {
  const isLeg = (track: { name: string }) => LEGS.test(track.name);
  return {
    name,
    legs: new AnimationClip(`${name}.legs`, duration, tracks.filter(isLeg)),
    arms: new AnimationClip(
      `${name}.arms`,
      duration,
      tracks.filter((track) => !isLeg(track)),
    ),
  };
}

/** Le numéro de la dernière clé à cet instant */
function keyAt(times: ArrayLike<number>, at: number): number {
  let key = 0;
  while (key + 1 < times.length && times[key + 1]! <= at + 1e-3) {
    key++;
  }
  return key;
}
