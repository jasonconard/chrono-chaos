import {
  AdditiveBlending,
  AnimationAction,
  AnimationClip,
  AnimationMixer,
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  LoopOnce,
  Mesh,
  MeshBasicMaterial,
  Object3D,
  PointLight,
  Vector3,
} from "three/webgpu";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { disposeTree } from "./dispose";
import { type HandKit, graft } from "./hand-kit";
import { Carrier, WeaponMotion } from "./weapon-motion";

/** Place de la poignée devant l'œil (m), comme dans design/viewmodels */
export const HOLD = { x: 0.128, y: -0.178, z: -0.35 } as const;
/**
 * L'arme est dessinée réduite et plus près de l'œil : même image, mais elle reste
 * dans le corps du joueur et ne traverse donc jamais un mur.
 */
export const SHRINK = 0.4;
/** Dans la main d'un casque, elle a sa vraie taille ; le bout du canon, vu de la poignée (m) */
export const BARREL = { y: 0.105, z: -0.352 } as const;
const STILL: Carrier = { yaw: 0, pitch: 0, speed: 0, grounded: true };
const FLASH = 0.045;
/** De combien l'arme descend pour sortir de l'écran (m) */
const DIP = 0.42;

export type WeaponClip = "Draw" | "Fire" | "Reload";

/** Le revolver et ses mains, accrochés à la caméra. Le gauche est le droit en miroir. */
export class WeaponView {
  readonly root = new Group();
  private readonly motion = new WeaponMotion();
  private readonly mixer: AnimationMixer;
  private readonly actions = new Map<string, AnimationAction>();
  private readonly flash = muzzleFlash();
  /**
   * L'éclair d'un tir. Une seule pour les deux mains, et à part de l'arme : une lumière
   * qu'on cache fait refaire toutes les matières de la scène, et le jeu se fige.
   */
  readonly light = new PointLight("#ffb45a", 0, 9, 1.6);
  private readonly muzzle: Object3D;
  private readonly fore: Mesh;
  private lit = 0;
  /** Tenue pour de vrai : c'est la main qui la porte, plus la caméra */
  private loose = false;

  private constructor(
    private readonly model: Group,
    clips: readonly AnimationClip[],
    private readonly side: 1 | -1,
    kit: HandKit,
  ) {
    model.rotation.y = Math.PI;
    model.traverse((object) => {
      if (object instanceof Mesh) {
        object.receiveShadow = true;
        object.frustumCulled = false;
      }
    });
    const hand = side > 0 ? "R" : "L";
    graft(model, "weapon", kit.make("Grip", hand, false));
    graft(model, "finger", kit.finger(hand));
    this.fore = kit.make("Fore", "L");
    graft(model, "handL", this.fore);
    this.root.scale.set(SHRINK * side, SHRINK, SHRINK);
    this.muzzle = model.getObjectByName("muzzle") ?? model;
    this.muzzle.add(this.flash);
    this.root.add(model);
    this.mixer = new AnimationMixer(model);
    for (const clip of clips) {
      const action = this.mixer.clipAction(clip);
      if (action) {
        this.actions.set(clip.name, action.setLoop(LoopOnce, 1));
      }
    }
    this.play("Draw");
  }

  static async loadPair(
    url: string,
    kit: HandKit,
  ): Promise<[WeaponView, WeaponView]> {
    const { scene, animations } = await new GLTFLoader().loadAsync(url);
    const twin = clone(scene) as Group;
    return [
      new WeaponView(scene, animations, 1, kit),
      new WeaponView(twin, animations, -1, kit),
    ];
  }

  /** Chaque mouvement part de la pose de repos et y revient */
  play(name: WeaponClip): void {
    this.mixer.stopAllAction();
    this.actions.get(name)?.reset().play();
  }

  fire(): void {
    this.play("Fire");
    this.motion.kick();
    this.lit = FLASH;
    this.flash.rotation.y = Math.random() * Math.PI;
    this.flash.scale.setScalar(0.85 + Math.random() * 0.4);
  }

  /** La lumière d'un tir, quand une autre arme est en main */
  blaze(): void {
    this.lit = FLASH;
  }

  /** Dans une vraie main (casque), ou devant l'œil */
  loosen(on: boolean): void {
    const size = on ? 1 : SHRINK;
    this.loose = on;
    this.root.scale.set(size * this.side, size, size);
    // (l'autre main est ailleurs : celle du modèle flotterait)
    this.fore.visible = !on;
  }

  /** `dip` : de 0, arme levée, à 1, hors de l'écran */
  update(dt: number, by: Carrier, dip: number): void {
    this.mixer.update(dt);
    const { motion, root } = this;
    motion.update(dt, this.loose ? STILL : by);
    if (this.loose) {
      root.position.set(0, 0, motion.z);
    } else {
      root.position
        .set(
          HOLD.x * this.side + motion.x,
          HOLD.y + motion.y - dip * DIP,
          HOLD.z + motion.z,
        )
        .multiplyScalar(SHRINK);
    }
    root.rotation.x = motion.pitch - dip * 0.6;
    this.lit -= dt;
    this.flash.visible = this.lit > 0;
    this.light.intensity = this.lit > 0 ? 14 : 0;
  }

  /** Cache l'arme seule */
  show(on: boolean): void {
    this.model.visible = on;
  }

  /** Bout du canon, dans le monde */
  muzzleAt(out: Vector3): Vector3 {
    return this.muzzle.getWorldPosition(out);
  }

  dispose(): void {
    this.mixer.stopAllAction();
    disposeTree(this.root);
  }
}

/** Une étoile de feu à facettes, face au tireur */
export function muzzleFlash(): Mesh {
  const points: number[] = [];
  const colors: number[] = [];
  const spikes = 7;
  const star = (size: number, z: number, [r, g, b]: number[]) => {
    const at = (i: number) => {
      const a = (i / (spikes * 2)) * Math.PI * 2;
      const long = i % 4 === 0 ? 1 : 0.72;
      const radius = size * (i % 2 === 0 ? long : 0.36);
      return [Math.cos(a) * radius, Math.sin(a) * radius, z];
    };
    for (let i = 0; i < spikes * 2; i++) {
      points.push(0, 0, z, ...at(i), ...at((i + 1) % (spikes * 2)));
      colors.push(r!, g!, b!, r!, g!, b!, r!, g!, b!);
    }
  };
  star(0.15, 0, [1, 0.42, 0.08]);
  star(0.09, -0.004, [1, 0.9, 0.6]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(colors, 3));
  // (dans le repère du canon, l'avant est l'axe y)
  geometry.rotateX(Math.PI / 2);
  const mesh = new Mesh(
    geometry,
    new MeshBasicMaterial({
      vertexColors: true,
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
      side: 2,
    }),
  );
  mesh.frustumCulled = false;
  return mesh;
}
