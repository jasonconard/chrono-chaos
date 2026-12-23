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
import { CharacterView } from "./character-view";
import { disposeTree } from "./dispose";
import { pixelRatio } from "./pixel-ratio";
import { CreatedRenderer, createRenderer } from "./renderer-factory";

/** Tour sur lui-même tant qu'on ne le tourne pas soi-même (rad/s) */
const SPIN = 0.5;
const BACK = 2.4;

/** Un personnage seul sur un socle, qu'on tourne du doigt */
export class CastViewer {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(30, 1, 0.1, 30);
  private readonly timer = new Timer();
  private readonly abort = new AbortController();
  private readonly resize = new ResizeObserver(() => this.fit());
  private readonly head = new Vector3();
  private body: CharacterView | null = null;
  private wanted: CastId | null = null;
  private height = 1.9;
  private close = false;
  private turn = 0.35;
  private spin = SPIN;
  private clip = "Idle";
  /** Temps avant la fin de la réaction (s) */
  private back = 0;

  static async start(canvas: HTMLCanvasElement): Promise<CastViewer> {
    return new CastViewer(canvas, await createRenderer(canvas));
  }

  private constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly gpu: CreatedRenderer,
  ) {
    const { scene, resize, abort } = this;
    scene.background = new Color("#3b1a22");
    const sun = new DirectionalLight("#ffe0b8", 2.6);
    sun.position.set(-2, 4, 5);
    const floor = new Mesh(
      new CircleGeometry(0.75, 40).rotateX(-Math.PI / 2),
      new MeshStandardMaterial({ color: "#7a4638", roughness: 1 }),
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

  /** Le dernier demandé l'emporte, même si un autre finit de se charger après */
  async show(cast: CastId): Promise<void> {
    this.wanted = cast;
    const body = await CharacterView.load(`assets/cast/${cast}.glb`);
    if (this.wanted !== cast || this.abort.signal.aborted) {
      body.dispose();
      return;
    }
    this.clear();
    this.body = body;
    this.clip = "Idle";
    this.scene.add(body.root);
    body.update(0);
    body.root.updateMatrixWorld(true);
    body.root.getObjectByName("head")?.getWorldPosition(this.head);
    this.height = this.head.y + 0.35;
    this.fit();
  }

  /** De près : le visage */
  frame(close: boolean): void {
    this.close = close;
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
    this.turn += this.spin * dt;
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
    const { canvas, camera, close, height } = this;
    const { clientWidth: w, clientHeight: h } = canvas;
    if (w === 0 || h === 0) {
      return;
    }
    const { renderer } = this.gpu;
    renderer.setPixelRatio(pixelRatio(devicePixelRatio, true));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // (en hauteur ou en largeur, ce qui manque le plus)
    const tall = close ? 0.62 : height * 1.12;
    const wide = close ? 0.6 : 1.5;
    const show = Math.max(tall, wide / camera.aspect);
    const far = show / 2 / Math.tan((camera.fov * Math.PI) / 360);
    const y = close ? this.head.y + 0.1 : height / 2;
    camera.position.set(0, y + (close ? 0.03 : 0.25), far);
    camera.lookAt(0, y, 0);
    camera.updateProjectionMatrix();
  }
}
