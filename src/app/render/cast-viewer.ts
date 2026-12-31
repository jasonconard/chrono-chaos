import {
  CircleGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  type Object3D,
  PerspectiveCamera,
  Scene,
  Timer,
  Vector3,
} from "three/webgpu";
import type { CastId } from "../sim/cast";
import { type Look, MOODS, type Mood, POSES, type Pose } from "../sim/look";
import { Expression } from "../sim/expression";
import { GESTES, type GesteId } from "../sim/idles";
import type { GaitId } from "../sim/gait";
import { createRng } from "../sim/rng";
import { Alive } from "./alive/alive";
import { CharacterView } from "./character-view";
import { disposeTree } from "./dispose";
import { Flourish } from "./flourish";
import { type GaitRun, learnGait } from "./gait-run";
import { Latest } from "./latest";
import { type Living, loadLiving, loadLook, loadTroupe } from "./look/body";
import type { Showing } from "./look/live-face";
import { pixelRatio } from "./pixel-ratio";
import { portraitOf } from "./portrait";
import { CreatedRenderer, createRenderer } from "./renderer-factory";

/** Tour sur lui-même tant qu'on ne le tourne pas soi-même (rad/s) */
const SPIN = 0.5;
const BACK = 2.4;
/** Vitesse à laquelle la caméra rejoint la tête, de près (par seconde) */
const CHASE = 6;
/** De face, à peine de côté */
const FRONT = 0.35;
/** Au stick, à fond (rad/s) */
const STEER = 3;

const chance = () => createRng(Math.random() * 2 ** 32);

/** Un personnage seul sur un socle, qu'on tourne du doigt */
export class CastViewer {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.1, 30);
  private readonly timer = new Timer();
  private readonly abort = new AbortController();
  private readonly resize = new ResizeObserver(() => this.fit());
  private readonly head = new Vector3();
  /** Ce que la caméra vise de près : la tête, suivie en douceur */
  private readonly aim = new Vector3();
  private neck: Object3D | null = null;
  private body: CharacterView | null = null;
  /** Les courses déjà apprises à ce corps */
  private readonly runs = new Map<GaitId, GaitRun | null>();
  private readonly latest = new Latest();
  /** Tourne sans le doigt, de -1 à 1 (stick droit) */
  steer: () => number = () => 0;
  private height = 1.9;
  private far = 4;
  private close = false;
  private tight = false;
  private turn = FRONT;
  private spin = SPIN;
  private clip = "Idle";
  private pose: Pose = POSES[0];
  private mood: Mood = MOODS[0];
  /** Temps avant la fin de la réaction (s) */
  private back = 0;
  /** Au repos, il tient sa pose et fait des gestes ; nul pendant une autre animation */
  private alive: Alive | null = null;
  /** L'air qu'il prend, et le visage qui le montre : nul s'il est masqué */
  private readonly expression = new Expression(chance());
  private face: Showing | null = null;
  private gesture: GesteId | null = null;
  /** Le geste d'un yōkai ; `tall` : la place que la caméra lui laisse en plus (m) */
  private flourish: Flourish | null = null;
  private tall = 0;

  /** `bare` : sans fond, et il attend qu'on le tourne */
  static async start(
    canvas: HTMLCanvasElement,
    bare = false,
  ): Promise<CastViewer> {
    return new CastViewer(canvas, await createRenderer(canvas), bare);
  }

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly gpu: CreatedRenderer,
    private readonly bare: boolean,
  ) {
    const { scene, resize, abort } = this;
    if (bare) {
      this.spin = 0;
    } else {
      scene.background = new Color("#062236");
    }
    const sun = new DirectionalLight("#ffe0b8", 2.6);
    sun.position.set(-2, 4, 5);
    const floor = new Mesh(
      new CircleGeometry(0.75, 40).rotateX(-Math.PI / 2),
      new MeshStandardMaterial({ color: "#1b5a76", roughness: 1 }),
    );
    scene.add(new HemisphereLight("#fff0dc", "#8a6470", 2.1), sun, floor);
    resize.observe(canvas);
    canvas.addEventListener(
      "pointerdown",
      (event) => canvas.setPointerCapture(event.pointerId),
      { signal: abort.signal },
    );
    canvas.addEventListener(
      "pointermove",
      (event) => {
        if (canvas.hasPointerCapture(event.pointerId)) {
          this.spin = 0;
          this.turn += event.movementX * 0.01;
        }
      },
      { signal: abort.signal },
    );
    void gpu.renderer.setAnimationLoop(() => this.draw());
  }

  show(cast: CastId): Promise<boolean> {
    this.live(POSES[0], MOODS[0]);
    return this.put(() => loadTroupe(cast), cast);
  }

  /** Un personnage créé, dans sa pose ; rend faux si une autre demande l'a remplacé */
  wear(look: Look): Promise<boolean> {
    this.live(look.pose ?? POSES[0], look.mood ?? MOODS[0]);
    return this.put(() => loadLiving(look));
  }

  /** L'image en pied d'une apparence, au repos, sur fond transparent */
  async portrait(look: Look): Promise<string> {
    const body = await loadLook(look);
    try {
      return await portraitOf(this.gpu, body);
    } finally {
      body.dispose();
    }
  }

  /** Sa façon de se tenir et son air habituel */
  live(pose: Pose, mood: Mood): void {
    this.pose = pose;
    this.alive?.take(pose);
    this.expression.feel(mood);
    if (mood !== this.mood) {
      // (tout de suite, même au milieu d'un geste)
      this.mood = mood;
      this.expression.feel(mood, 2);
    }
  }

  /** Il court un instant sur place ; nulle : la course ordinaire */
  run(gait: GaitId | null): void {
    const { body, runs } = this;
    if (gait && body && !runs.has(gait)) {
      runs.set(gait, learnGait(body, gait));
    }
    this.alive?.run((gait && runs.get(gait)) ?? null);
  }

  /** Un signe de la main */
  greet(): void {
    if (this.flourish) {
      this.flaunt();
    } else {
      this.alive?.play("saluer");
    }
  }

  private flaunt(): void {
    const { flourish, alive } = this;
    if (flourish && alive && this.clip === "Idle") {
      alive.act(flourish.clip, flourish.time);
      flourish.play();
    }
  }

  rotate(by: number): void {
    this.spin = 0;
    this.turn += by;
  }

  /** Le dernier demandé l'emporte, même si un autre finit de se charger après */
  private put(load: () => Promise<Living>, cast?: CastId): Promise<boolean> {
    return this.latest.run(async () => {
      const { view: body, face } = await load();
      if (this.abort.signal.aborted) {
        body.dispose();
        return;
      }
      this.clear();
      this.body = body;
      this.face = face;
      this.clip = "Idle";
      this.back = 0;
      this.scene.add(body.root);
      body.root.rotation.y = 0;
      body.update(0);
      body.root.updateMatrixWorld(true);
      this.neck = body.root.getObjectByName("head") ?? null;
      this.neck?.getWorldPosition(this.head);
      this.height = this.head.y + 0.35;
      if (this.alive) {
        this.alive.wear(body);
      } else {
        this.alive = new Alive(body, chance(), this.pose);
      }
      this.flourish = cast ? Flourish.of(body, cast) : null;
      this.fit();
    });
  }

  /** De près : la tête et les épaules ; de tout près : le visage seul */
  frame(close: boolean, tight = false): void {
    if (this.bare && close && !this.close) {
      this.turn = FRONT;
    }
    const near = close && !this.close;
    this.close = close;
    this.tight = tight;
    if (near) {
      this.follow(1);
    }
    this.fit();
  }

  play(clip: string): void {
    this.clip = clip;
    this.back = 0;
    this.body?.play(clip);
    if (this.body && clip === "Idle") {
      this.alive?.wear(this.body);
    }
  }

  /** Une réaction, puis il reprend ce qu'il faisait */
  act(clip: string): void {
    if (this.clip === "Idle") {
      this.alive?.act(clip, BACK);
    } else {
      this.body?.act(clip);
      this.back = BACK;
    }
  }

  dispose(): void {
    this.abort.abort();
    this.resize.disconnect();
    void this.gpu.renderer.setAnimationLoop(null);
    this.clear();
    this.scene.children.slice().forEach((child) => disposeTree(child));
    this.gpu.renderer.dispose();
  }

  private clear(): void {
    this.body?.root.removeFromParent();
    this.body?.dispose();
    this.body = null;
    this.flourish = null;
    this.tall = 0;
    this.runs.clear();
  }

  private draw(): void {
    this.timer.update();
    const dt = Math.min(0.1, this.timer.getDelta());
    this.turn += (this.spin + this.steer() * STEER) * dt;
    if (this.body) {
      if (this.back > 0 && (this.back -= dt) <= 0) {
        this.body.play(this.clip);
      }
      this.expression.update(dt);
      this.face?.show(this.expression.face);
      this.body.root.rotation.y = this.turn;
      const { flourish } = this;
      flourish?.release();
      if (flourish?.due(dt) && this.alive?.geste === null) {
        this.flaunt();
      }
      if (this.clip === "Idle") {
        this.alive?.update(dt);
        this.feel();
      } else {
        this.body.update(dt);
      }
      if (flourish) {
        flourish.update(dt);
        this.widen(flourish.tall, dt);
      }
      if (this.close) {
        this.follow(1 - Math.exp(-dt * CHASE));
      }
    }
    this.gpu.renderer.render(this.scene, this.camera);
  }

  /** La caméra recule en douceur devant un cou qui se dresse */
  private widen(tall: number, dt: number): void {
    const goal = this.close ? 0 : tall;
    if (Math.abs(goal - this.tall) > 0.002) {
      this.tall += (goal - this.tall) * (1 - Math.exp(-dt * CHASE));
      this.stand();
    }
  }

  /** Le visage accompagne chaque geste, puis reprend son humeur */
  private feel(): void {
    const { geste = null, emotion = "neutre" } = this.alive ?? {};
    if (geste !== this.gesture) {
      this.gesture = geste;
      // (un geste neutre laisse l'humeur choisie)
      if (geste && emotion !== "neutre") {
        this.expression.feel(emotion, GESTES[geste].time);
      }
    }
  }

  /** (ses gestes déplacent la tête : la caméra la garde au milieu) */
  private follow(share: number): void {
    if (this.neck) {
      this.neck.getWorldPosition(this.head);
      this.aim.lerp(this.head, share);
      this.point();
    }
  }

  private point(): void {
    const { camera, close, aim, far } = this;
    const height = this.height + this.tall;
    const x = close ? aim.x : 0;
    const y = close ? aim.y + 0.1 : height / 2;
    // (penché vers nous, il ne grossit pas)
    const z = close ? aim.z : 0;
    camera.position.set(x, y + (close ? 0.03 : 0.25), z + far);
    camera.lookAt(x, y, z);
  }

  private fit(): void {
    const { canvas, camera } = this;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (w === 0 || h === 0) {
      return;
    }
    const { renderer } = this.gpu;
    renderer.setPixelRatio(pixelRatio(devicePixelRatio, true));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    this.stand();
  }

  /** À la bonne distance pour tout montrer */
  private stand(): void {
    const { camera, close, tight } = this;
    const height = this.height + this.tall;
    // (en hauteur ou en largeur, ce qui manque le plus)
    const near = tight ? 0.38 : 0.62;
    const tall = close ? near : height * 1.12;
    const wide = close ? near : (this.flourish?.wide ?? 1.5);
    const show = Math.max(tall, wide / camera.aspect);
    const far = show / 2 / Math.tan((camera.fov * Math.PI) / 360);
    this.far = far;
    this.point();
    camera.updateProjectionMatrix();
  }
}
