import { Controls } from "../input/controls";
import { GamepadSource } from "../input/gamepad";
import { KeyboardMouseSource } from "../input/keyboard-mouse";
import { StickView, TouchSource } from "../input/touch";
import { CharacterView } from "../render/character-view";
import { disposeTree } from "../render/dispose";
import { pixelRatio } from "../render/pixel-ratio";
import { CreatedRenderer, createRenderer } from "../render/renderer-factory";
import { Stage } from "../render/stage";
import { FixedLoop } from "../sim/fixed-loop";
import { ROOM } from "../sim/room";
import { FrameMeter, FrameStats } from "./frame-stats";
import { HudState, sameHud } from "./hud-state";
import { LocalPlayer } from "./local-player";

export interface RuntimeOptions {
  canvas: HTMLCanvasElement;
  /** Reçoit les doigts et la souris : le canvas et les boutons tactiles */
  surface: HTMLElement;
  forceWebGL: boolean;
  /** Deux fois par seconde */
  onStats: (stats: FrameStats) => void;
  /** Seulement quand une valeur change */
  onHud: (state: HudState) => void;
  /** À chaque mouvement du joystick : à écrire dans le DOM, pas dans un signal */
  onStick: (view: StickView | null) => void;
}

const coarse = () => window.matchMedia("(pointer: coarse)").matches;

/**
 * Relie les contrôles, la simulation, le rendu et l'écran. Une seule boucle, hors
 * d'Angular : pas fixes pour la simulation, puis une image interpolée.
 */
export class GameRuntime {
  private readonly stage = new Stage(ROOM);
  private readonly player = new LocalPlayer(ROOM);
  private readonly meter = new FrameMeter();
  private readonly loop = new FixedLoop((step) => this.player.tick(step));
  private readonly resize = new ResizeObserver(() => this.fit());
  private readonly mouse: KeyboardMouseSource;
  private readonly controls: Controls;
  private readonly crowd: CharacterView[] = [];
  private last: number | null = null;
  private paused = false;
  private firing = false;
  private hud: HudState | null = null;

  private constructor(
    private readonly options: RuntimeOptions,
    private readonly gpu: CreatedRenderer,
    private readonly hero: CharacterView,
  ) {
    const { surface, canvas, onStick } = options;
    this.mouse = new KeyboardMouseSource(surface, (locked) => {
      // (Échap libère la souris sans envoyer la touche)
      if (!locked) {
        this.pause();
      }
      this.updateHud();
    });
    this.controls = new Controls(
      [this.mouse, new TouchSource(surface, onStick), new GamepadSource()],
      coarse() ? "touch" : "keyboard",
    );
    this.controls.enable(true);
    document.addEventListener("visibilitychange", this.onHidden);

    const { x, y, z, yaw } = ROOM.host;
    hero.root.position.set(x, y, z);
    hero.root.rotation.y = yaw;
    this.stage.scene.add(hero.root);
    gpu.renderer.shadowMap.enabled = true;
    this.fit();
    this.resize.observe(canvas);
    this.updateHud();
    if (!coarse()) {
      void this.mouse.lock();
    }
    void gpu.renderer.setAnimationLoop((now: number) => this.frame(now));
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

  pause(): void {
    if (this.paused) {
      return;
    }
    this.paused = true;
    this.firing = false;
    this.controls.enable(false);
    if (this.mouse.locked) {
      document.exitPointerLock();
    }
    this.updateHud();
  }

  resume(): void {
    if (!this.paused) {
      return;
    }
    this.paused = false;
    this.controls.enable(true);
    if (this.controls.device === "keyboard") {
      void this.mouse.lock();
    }
    this.updateHud();
  }

  /** Banc d'essai : `count` personnages de plus, en rangs autour de la salle */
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
      this.stage.scene.add(extra.root);
      this.crowd.push(extra);
    }
    return this.crowd.length;
  }

  dispose(): void {
    document.removeEventListener("visibilitychange", this.onHidden);
    this.resize.disconnect();
    this.controls.dispose();
    void this.gpu.renderer.setAnimationLoop(null);
    this.crowd.forEach((extra) => extra.dispose());
    this.hero.dispose();
    this.stage.scene.children.slice().forEach((child) => disposeTree(child));
    this.gpu.renderer.dispose();
  }

  private readonly onHidden = () => {
    if (document.hidden) {
      this.pause();
    }
  };

  private frame(now: number): void {
    const elapsed = this.last === null ? 0 : (now - this.last) / 1000;
    this.last = now;
    const start = performance.now();
    if (!this.paused) {
      this.play(elapsed);
    }
    this.draw();
    const busy = (performance.now() - start) / 1000;
    const summary = this.meter.frame(elapsed, busy);
    if (summary) {
      const { drawCalls, triangles } = this.gpu.renderer.info.render;
      const { api } = this.gpu;
      this.options.onStats({ ...summary, drawCalls, triangles, api });
    }
  }

  private play(elapsed: number): void {
    const actions = this.controls.read(Math.min(elapsed, 0.1));
    this.player.look(actions);
    this.firing = actions.fire;
    if (actions.pause) {
      this.pause();
      return;
    }
    const alpha = this.loop.advance(elapsed);
    const { x, y, z, yaw, pitch } = this.player.view(alpha);
    this.stage.look(x, y, z, yaw, pitch);
    const animated = Math.min(elapsed, 0.1);
    this.hero.update(animated);
    for (const extra of this.crowd) {
      extra.update(animated);
    }
    this.updateHud();
  }

  private draw(): void {
    this.gpu.renderer.render(this.stage.scene, this.stage.camera);
  }

  private updateHud(): void {
    const next: HudState = {
      paused: this.paused,
      device: this.controls.device,
      locked: this.mouse.locked,
      firing: this.firing,
    };
    if (!this.hud || !sameHud(this.hud, next)) {
      this.hud = next;
      this.options.onHud(next);
    }
  }

  private fit(): void {
    const { clientWidth: w, clientHeight: h } = this.options.canvas;
    if (w === 0 || h === 0) {
      return;
    }
    const { renderer } = this.gpu;
    renderer.setPixelRatio(pixelRatio(devicePixelRatio, coarse()));
    renderer.setSize(w, h, false);
    this.stage.fit(w / h);
  }
}
