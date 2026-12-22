import {
  Color,
  DirectionalLight,
  HemisphereLight,
  PerspectiveCamera,
  Scene,
} from "three/webgpu";
import { CharacterView } from "../render/character-view";
import { disposeTree } from "../render/dispose";
import { pixelRatio } from "../render/pixel-ratio";
import { CreatedRenderer, createRenderer } from "../render/renderer-factory";
import { buildRoom } from "../render/room-view";
import { FixedLoop } from "../sim/fixed-loop";
import { TEST_ROOM } from "../sim/room";
import { FrameMeter, FrameStats } from "./frame-stats";

export interface RuntimeOptions {
  canvas: HTMLCanvasElement;
  forceWebGL: boolean;
  /** Deux fois par seconde : le seul lien vers Angular */
  onStats: (stats: FrameStats) => void;
}

/** Tour de la salle : hauteur des yeux, distance (m) et vitesse (rad/s) */
const EYE = 1.65;
const ORBIT = 3.4;
const TURN = 0.25;

/**
 * Relie la simulation, le rendu et l'écran. Une seule boucle, hors d'Angular :
 * pas fixes pour la simulation, puis une image interpolée.
 */
export class GameRuntime {
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(65, 1, 0.05, 60);
  private readonly meter = new FrameMeter();
  private readonly loop = new FixedLoop((step) => this.tick(step));
  private readonly resize = new ResizeObserver(() => this.fit());
  private last: number | null = null;
  /** État simulé, gardé à deux pas pour l'interpolation */
  private angle = { before: 0, now: 0 };
  private nextShow = 5;
  private clock = 0;
  private readonly crowd: CharacterView[] = [];

  private constructor(
    private readonly options: RuntimeOptions,
    private readonly gpu: CreatedRenderer,
    private readonly hero: CharacterView,
  ) {
    const { renderer } = gpu;
    this.scene.background = new Color("#1c1420");
    const sky = new HemisphereLight("#ffe9cf", "#6b5a66", 2);
    const sun = new DirectionalLight("#ffe0b0", 2.4);
    sun.position.set(-3, 6, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, {
      left: -7,
      right: 7,
      top: 7,
      bottom: -7,
      near: 1,
      far: 16,
    });
    sun.shadow.normalBias = 0.03;
    this.scene.add(sky, sun, buildRoom(TEST_ROOM), hero.root);
    renderer.shadowMap.enabled = true;
    this.fit();
    this.resize.observe(options.canvas);
    void renderer.setAnimationLoop((now: number) => this.frame(now));
  }

  static async start(options: RuntimeOptions): Promise<GameRuntime> {
    const gpu = await createRenderer(options.canvas, options.forceWebGL);
    try {
      const hero = await CharacterView.load("assets/cast/cowboy.glb");
      return new GameRuntime(options, gpu, hero);
    } catch (error) {
      gpu.renderer.dispose();
      throw error;
    }
  }

  /** Banc d'essai : `count` personnages de plus, en rangs autour du premier */
  addCrowd(count: number): number {
    for (let i = 0; i < count; i++) {
      const extra = this.hero.copy();
      const n = this.crowd.length;
      const ring = 1 + Math.floor(n / 16);
      const a = ((n % 16) + ring * 0.5) * (Math.PI / 8);
      const r = 3.6 + ring * 0.8;
      extra.root.position.set(Math.sin(a) * r, 0, Math.cos(a) * r);
      extra.root.rotation.y = a + Math.PI;
      extra.update(n * 0.37);
      this.scene.add(extra.root);
      this.crowd.push(extra);
    }
    return this.crowd.length;
  }

  dispose(): void {
    this.resize.disconnect();
    void this.gpu.renderer.setAnimationLoop(null);
    this.crowd.forEach((extra) => extra.dispose());
    this.hero.dispose();
    this.scene.children.slice().forEach((child) => disposeTree(child));
    this.gpu.renderer.dispose();
  }

  private tick(step: number): void {
    this.clock += step;
    this.angle.before = this.angle.now;
    this.angle.now += TURN * step;
    if (this.clock >= this.nextShow) {
      this.nextShow += 8;
      this.hero.play("Flourish", true);
    }
  }

  private frame(now: number): void {
    const elapsed = this.last === null ? 0 : (now - this.last) / 1000;
    this.last = now;
    const start = performance.now();
    const alpha = this.loop.advance(elapsed);
    const { before, now: after } = this.angle;
    const a = before + (after - before) * alpha;
    this.camera.position.set(Math.sin(a) * ORBIT, EYE, Math.cos(a) * ORBIT);
    this.camera.lookAt(0, 1.05, 0);
    const animated = Math.min(elapsed, 0.1);
    this.hero.update(animated);
    for (const extra of this.crowd) {
      extra.update(animated);
    }
    const { renderer, api } = this.gpu;
    renderer.render(this.scene, this.camera);
    const summary = this.meter.frame(
      elapsed,
      (performance.now() - start) / 1000,
    );
    if (summary) {
      const { drawCalls, triangles } = renderer.info.render;
      this.options.onStats({ ...summary, drawCalls, triangles, api });
    }
  }

  private fit(): void {
    const { clientWidth: w, clientHeight: h } = this.options.canvas;
    if (w === 0 || h === 0) {
      return;
    }
    const phone = window.matchMedia("(pointer: coarse)").matches;
    this.gpu.renderer.setPixelRatio(pixelRatio(devicePixelRatio, phone));
    this.gpu.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }
}
