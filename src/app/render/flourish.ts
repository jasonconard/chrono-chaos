import type { Object3D } from "three/webgpu";
import type { CastId } from "../sim/cast";
import type { CharacterView } from "./character-view";
import { Bowl } from "./bowl";
import { Faceless } from "./faceless";
import { awake, knackOf } from "./fighter-view";
import { Fingers } from "./fingers";
import { Flair } from "./flair";
import { LongNeck } from "./long-neck";
import { Stains } from "./stains";
import { Tresses } from "./tresses";

/** Dans un menu, il le fait peu après son arrivée, puis de temps en temps (s) */
const PAUSE = { first: 1.1, next: 11 } as const;

/**
 * Un yōkai dans un menu : ce qui bouge sur lui hors de ses animations (doigts, cou, cheveux,
 * coupelle), et le geste qui n'est qu'à lui. En partie, `FighterView` s'en charge.
 */
export class Flourish {
  static of(view: CharacterView, cast: CastId): Flourish | null {
    const body = { x: 0, y: 0, z: 0, yaw: 0 };
    const flair = Flair.of(cast, body);
    return flair && new Flourish(view, flair, body);
  }

  private readonly root: Object3D;
  private readonly neck: LongNeck | null;
  private readonly fingers: Fingers | null;
  private readonly eyes: Bowl | null;
  private readonly bowl: Bowl | null;
  private readonly faceless: Faceless | null;
  private readonly hair: Tresses | null;
  private wait: number = PAUSE.first;
  private on = false;

  private constructor(
    private readonly view: CharacterView,
    private readonly flair: Flair,
    private readonly body: { yaw: number },
  ) {
    const { root } = view;
    this.root = root;
    this.neck = LongNeck.of(root);
    this.fingers = Fingers.of(root);
    this.eyes = this.fingers && Bowl.of(root, ["Eveil"]);
    this.bowl = Bowl.of(root, ["Vide"]);
    this.faceless = Faceless.of(root);
    this.hair = Tresses.of(root);
    if (this.hair) {
      // (c'est la peinture du corps qui les fait onduler)
      new Stains(root, this.hair);
    }
  }

  get clip(): string {
    return this.flair.clip;
  }

  get time(): number {
    return this.flair.time;
  }

  /** Ce qu'il prend de haut en plus (m) */
  get tall(): number {
    return this.flair.tall;
  }

  /** La largeur à montrer (m) : des doigts posés autour d'elle en prennent bien plus */
  get wide(): number {
    return this.fingers ? 2.7 : 1.5;
  }

  /** Il est temps de le refaire */
  due(dt: number): boolean {
    this.wait -= dt;
    return !this.on && this.wait <= 0;
  }

  /** Avec son animation (`clip`), jouée à côté */
  play(): void {
    this.flair.stop();
    this.on = true;
    this.wait = PAUSE.next;
  }

  /** Avant l'animation */
  release(): void {
    this.neck?.release();
  }

  /** Après l'animation, le corps tourné comme il faut */
  update(dt: number): void {
    const { flair, root } = this;
    if (this.on && flair.step(dt) === "rest") {
      this.on = false;
      flair.stop();
    }
    if (flair.lash) {
      this.view.tongue?.lash();
    }
    this.body.yaw = root.rotation.y - Math.PI;
    this.faceless?.show(flair.face);
    this.bowl?.show(flair.who.stunt?.dry ?? false);
    this.neck?.update(flair.who, root, 1);
    this.hair?.update(dt, flair.who, root, flair.lift);
    if (this.fingers) {
      const knack = knackOf(flair.who, 0);
      this.eyes?.show(awake(knack));
      root.updateMatrixWorld(true);
      this.fingers.update(dt, ...knack);
    }
  }
}
