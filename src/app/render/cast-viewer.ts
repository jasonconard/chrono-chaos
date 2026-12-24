import {
  CircleGeometry,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Scene,
  Timer,
  Vector3,
} from "three/webgpu";
import type { CastId } from "../sim/cast";
import type { Look } from "../sim/look";
import { CharacterView } from "./character-view";
import { disposeTree } from "./dispose";
import { Latest } from "./latest";
import { loadLook } from "./look/body";
import { pixelRatio } from "./pixel-ratio";
import { portraitOf } from "./portrait";
import { CreatedRenderer, createRenderer } from "./renderer-factory";

/** Tour sur lui-même tant qu'on ne le tourne pas soi-même (rad/s) */
const SPIN = 0.5;
const BACK = 2.4;
/** De face, à peine de côté */
const FRONT = 0.35;
/** Au stick, à fond (rad/s) */
const STEER = 3;

/** Un personnage seul sur un socle, qu'on tourne du doigt */
export class CastViewer {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.1, 30);
  private readonly timer = new Timer();
  private readonly abort = new AbortController();
  private readonly resize = new ResizeObserver(() => this.fit());
  private readonly head = new Vector3();
  private body: CharacterView | null = null;
  private readonly latest = new Latest();
  /** Où en est l'animation : un nouvel habit la reprend au même endroit */
  private time = 0;
  /** Tourne sans le doigt, de -1 à 1 (stick droit) */
  steer: () => number = () => 0;
  private height = 1.9;
  private close = false;
  private tight = false;
  private turn = FRONT;
  private spin = SPIN;
  private clip = "Idle";
  /** Temps avant la fin de la réaction (s) */
  private back = 0;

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
    return this.put(() => CharacterView.load(`assets/cast/${cast}.glb`));
  }

  /** Un personnage créé ; rend faux si une autre demande l'a remplacé */
  wear(look: Look): Promise<boolean> {
    return this.put(() => loadLook(look));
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

  rotate(by: number): void {
    this.spin = 0;
    this.turn += by;
  }

  /** Le dernier demandé l'emporte, même si un autre finit de se charger après */
  private put(load: () => Promise<CharacterView>): Promise<boolean> {
    return this.latest.run(async () => {
      const body = await load();
      if (this.abort.signal.aborted) {
        body.dispose();
        return;
      }
      this.clear();
      this.body = body;
      this.clip = "Idle";
      this.back = 0;
      this.scene.add(body.root);
      body.root.rotation.y = 0;
      body.update(0);
      body.root.updateMatrixWorld(true);
      body.root.getObjectByName("head")?.getWorldPosition(this.head);
      this.height = this.head.y + 0.35;
      body.update(this.time);
      this.fit();
    });
  }

  /** De près : la tête et les épaules ; de tout près : le visage seul */
  frame(close: boolean, tight = false): void {
    if (this.bare && close && !this.close) {
      this.turn = FRONT;
    }
    this.close = close;
    this.tight = tight;
    this.fit();
  }

  play(clip: string): void {
    this.clip = clip;
    this.back = 0;
    this.body?.play(clip);
  }

  /** Une réaction, puis il reprend ce qu'il faisait */
  act(clip: string): void {
    this.body?.act(clip);
    this.back = BACK;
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
  }

  private draw(): void {
    this.timer.update();
    const dt = Math.min(0.1, this.timer.getDelta());
    this.time += dt;
    this.turn += (this.spin + this.steer() * STEER) * dt;
    if (this.body) {
      if (this.back > 0 && (this.back -= dt) <= 0) {
        this.body.play(this.clip);
      }
      this.body.root.rotation.y = this.turn;
      this.body.update(dt);
    }
    this.gpu.renderer.render(this.scene, this.camera);
  }

  private fit(): void {
    const { canvas, camera, close, tight, height } = this;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (w === 0 || h === 0) {
      return;
    }
    const { renderer } = this.gpu;
    renderer.setPixelRatio(pixelRatio(devicePixelRatio, true));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // (en hauteur ou en largeur, ce qui manque le plus)
    const near = tight ? 0.38 : 0.62;
    const tall = close ? near : height * 1.12;
    const wide = close ? near : 1.5;
    const show = Math.max(tall, wide / camera.aspect);
    const far = show / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const y = close ? this.head.y + 0.1 : height / 2;
    camera.position.set(0, y + (close ? 0.03 : 0.25), far);
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
  }
}
