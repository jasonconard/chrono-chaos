import type { Blueprint, Era, Thing } from "../craft/blueprint";
import { shiftOf } from "../craft/build-room";
import { landing } from "../craft/landing";
import { Lattice } from "../craft/lattice";
import type { Spot } from "../craft/pick";
import { latticeFor } from "../craft/retouch";
import { erasOf, joined } from "../craft/sheets";
import { Sight } from "../craft/sight";
import type { Baked } from "../craft/workshop";
import { Sounds } from "../audio/sounds";
import type { Ambience } from "../audio/ambience-player";
import { craftScenery } from "../audio/craft-scenery";
import { type Device, emptyActions } from "../input/actions";
import { Controls } from "../input/controls";
import { GamepadSource, firstPad } from "../input/gamepad";
import { GyroSource } from "../input/gyro";
import { KeyboardMouseSource } from "../input/keyboard-mouse";
import { createMotionSensor } from "../input/motion-sensors";
import { type StickView, TouchSource } from "../input/touch";
import type { Carried } from "../render/marks";
import { pixelRatio } from "../render/pixel-ratio";
import { Relight } from "../render/relight";
import {
  type CreatedRenderer,
  createRenderer,
} from "../render/renderer-factory";
import { VisitScene } from "../render/visit-scene";
import type { Ray } from "../sim/ray";
import { type Craft, showCraft } from "./craft";
import { type Settings, aimGain, gyroGain } from "./settings";
import { type VisitOrder, VisitOrders } from "./visit-orders";
import { type Eye, type Ground, type Pose, Walker } from "./walker";

/** Ce qu'on montre de la carte */
export interface Wish {
  /** Sans ce qu'on tient */
  readonly seen: Blueprint;
  readonly held: readonly Thing[];
  /** Le cadre de ce qu'on vise, ou de ce qu'on tient */
  readonly marks: Carried | null;
  /** La carte telle qu'elle est enregistrée : c'est elle qu'on éclaire */
  readonly saved: Blueprint;
}

/** Où l'on arrive : là où l'on regardait la maquette, ou là où l'on était en jeu */
export type Arrival =
  | (Spot & { readonly level: number; readonly yaw: number })
  | { readonly pose: Pose };

export interface VisitOptions {
  readonly canvas: HTMLCanvasElement;
  /** Reçoit les doigts et la souris */
  readonly surface: HTMLElement;
  readonly settings: Settings;
  readonly wish: Wish;
  readonly from: Arrival;
  /** La lumière déjà calculée, si c'est celle de cette carte */
  readonly baked: Baked | null;
  readonly forceWebGL?: boolean;
  /** À chaque mouvement du joystick : à écrire dans le DOM, pas dans un signal */
  onStick(view: StickView | null): void;
  /** Le regard, plusieurs fois par seconde */
  onGaze(sight: Sight, ray: Ray): void;
  onOrder(order: VisitOrder): void;
  /** Avec quoi l'on joue, et si la souris est prise */
  onDevice(device: Device, locked: boolean): void;
  /** La carte se rouvre tout entière : rien ne bouge en attendant */
  onWait(on: boolean): void;
}

/** La visite telle que la page la voit */
export interface Visitor {
  show(wish: Wish): void;
  /** Marcher et viser ; sinon, la main est aux boutons */
  roam(on: boolean): void;
  pose(): Pose;
  photo(): Promise<string>;
  /** La carte du moment, éclairée : attend la fin du calcul s'il y en a un */
  baked(): Promise<Baked | null>;
  dispose(): void;
}

const IDLE = emptyActions();
/** Entre deux regards (s) : souvent quand on tient quelque chose, il suit */
const GAZE = { holding: 1 / 30, looking: 1 / 15 } as const;

const coarse = () => window.matchMedia("(pointer: coarse)").matches;

/** De quoi marcher dans une carte ouverte, et y viser */
function groundOf(
  { room }: Craft,
  lattice: Lattice,
): Ground & { readonly sight: Sight } {
  const [dx, dz] = shiftOf(lattice);
  const { blocks, waters } = room;
  return {
    ...{ blocks, waters },
    sight: new Sight(lattice, blocks),
    refuge: (x, z, level) =>
      landing(lattice, blocks, { x: x - dx, z: z - dz }, level),
  };
}

/**
 * On marche dans sa carte, vue comme en jeu, pendant qu'on la retouche. Une retouche se
 * voit tout de suite ; la lumière se refait derrière, puis remplace l'ancienne.
 */
export class Visit implements Visitor {
  private readonly walker: Walker;
  private readonly mouse: KeyboardMouseSource;
  private readonly controls: Controls;
  private readonly gyro = new GyroSource(createMotionSensor());
  private readonly orders = new VisitOrders();
  private readonly resize = new ResizeObserver(() => this.fit());
  private readonly sounds = new Sounds();
  private air: Ambience | null = null;
  /** Ce qu'on entend, écrit : il ne change que si un piano arrive ou s'en va */
  private heard = "";
  private readonly ray: Ray = { x: 0, y: 0, z: 0, dx: 0, dy: 0, dz: -1 };
  private wish: Wish;
  /** La carte dont la lumière est là, ou en cours de calcul */
  private lit: Blueprint;
  private lighting: Promise<Baked | null> = Promise.resolve(null);
  /** La carte qu'on rouvre tout entière, et ses univers */
  private reopening: {
    readonly plan: Blueprint;
    readonly eras: readonly Era[];
  } | null = null;
  /** Les univers prêts à servir : il s'en ajoute, mais aucun ne part avant la fin */
  private eras: readonly Era[];
  private roaming = true;
  private last: number | null = null;
  private since = 0;
  private grounded = true;
  private device: Device | null = null;
  private locked = false;
  private gone = false;

  private constructor(
    private readonly options: VisitOptions,
    private readonly gpu: CreatedRenderer,
    private scene: VisitScene,
    private craft: Craft,
    private lattice: Lattice,
    private ground: ReturnType<typeof groundOf>,
    start: Pose,
    private readonly relight: Relight,
  ) {
    const { surface, canvas, settings, onStick, wish } = options;
    this.wish = wish;
    this.lit = craft.plan;
    this.eras = scene.view.baked.made.layout.eras;
    this.walker = new Walker(ground, start);
    this.mouse = new KeyboardMouseSource(surface, () => this.tell());
    this.controls = new Controls(
      [
        ...[this.mouse, new TouchSource(surface, onStick)],
        ...[new GamepadSource(), this.gyro],
      ],
      coarse() ? "touch" : "keyboard",
    );
    this.controls.aim = aimGain(settings.aim);
    this.gyro.setGain(gyroGain(settings.gyro));
    this.controls.enable(true);
    this.sounds.level(settings);
    this.fit();
    this.resize.observe(canvas);
    this.listen();
    if (!coarse()) {
      void this.mouse.lock();
    }
    this.show(wish);
    void gpu.renderer.setAnimationLoop((now: number) => this.frame(now));
  }

  /** Nul : cette carte n'a aucun sol où se tenir */
  static async start(options: VisitOptions): Promise<Visit | null> {
    const { wish, from, baked, canvas, forceWebGL = false } = options;
    const plan = wish.saved;
    const lattice = new Lattice(plan);
    const known = baked?.plan === plan ? baked : undefined;
    const craft = showCraft("", plan, known, lattice);
    const ground = groundOf(craft, lattice);
    const start = startOf(from, lattice, craft);
    if (!start) {
      return null;
    }
    const gpu = await createRenderer(canvas, forceWebGL);
    try {
      const scene = await VisitScene.open(craft, shiftOf(lattice));
      const { stage } = scene;
      gpu.renderer.shadowMap.enabled = true;
      // (une première image cachée : les matières se préparent)
      stage.look(start.x, start.y + 1.6, start.z, start.yaw, start.pitch);
      gpu.renderer.render(stage.scene, stage.camera);
      const relight = new Relight();
      return new Visit(
        ...([options, gpu, scene, craft, lattice] as const),
        ...([ground, start, relight] as const),
      );
    } catch (error) {
      gpu.renderer.dispose();
      throw error;
    }
  }

  show(wish: Wish): void {
    this.wish = wish;
    const { seen, held, marks, saved } = wish;
    const things = [...(seen.things ?? []), ...held];
    this.eras = joined(this.eras, [...erasOf(saved), ...erasOf({ things })]);
    const lattice = latticeFor(seen, this.lattice);
    const { id, plan } = this.craft;
    const craft =
      seen === plan ? this.craft : showCraft(id, seen, undefined, lattice);
    if (!this.scene.retouch(craft, held)) {
      void this.reopen(saved);
      return;
    }
    if (this.reopening) {
      this.reopening = null;
      this.options.onWait(false);
    }
    if (craft !== this.craft) {
      this.craft = craft;
      this.lattice = lattice;
      this.ground = groundOf(craft, lattice);
      this.walker.settle(this.ground);
    }
    this.scene.mark(marks);
    if (saved !== this.lit) {
      this.lit = saved;
      this.lighting = this.brighten(saved);
      this.listen();
    }
  }

  roam(on: boolean): void {
    if (on === this.roaming) {
      return;
    }
    this.roaming = on;
    this.controls.enable(on);
    this.orders.reset();
    if (!on && this.mouse.locked) {
      document.exitPointerLock();
    } else if (on && this.controls.device === "keyboard") {
      void this.mouse.lock();
    }
  }

  pose(): Pose {
    return this.walker.pose;
  }

  photo(): Promise<string> {
    return this.scene.photo(this.gpu);
  }

  async baked(): Promise<Baked | null> {
    const { baked } = this.scene.view;
    return baked.plan === this.wish.saved ? baked : this.lighting;
  }

  dispose(): void {
    this.gone = true;
    this.resize.disconnect();
    this.controls.dispose();
    this.relight.dismiss();
    this.sounds.dispose();
    void this.gpu.renderer.setAnimationLoop(null);
    this.scene.dispose();
    this.gpu.renderer.dispose();
  }

  /** Refait la lumière de cette carte, puis la montre */
  private async brighten(plan: Blueprint): Promise<Baked | null> {
    try {
      const baked = await this.relight.ask(plan, this.eras);
      if (baked && !this.gone && this.lit === plan) {
        this.scene.view.renew(baked);
      }
      return baked;
    } catch (error) {
      // (l'ancienne lumière reste : on voit toujours sa carte)
      console.warn(error);
      return null;
    }
  }

  /**
   * Une salle est revenue ou partie, ou un objet vient d'un autre univers : toute la carte se
   * rouvre, et l'on reste où l'on est
   */
  private async reopen(plan: Blueprint): Promise<void> {
    const { eras } = this;
    if (this.reopening?.plan === plan && this.reopening.eras === eras) {
      return;
    }
    const mine = (this.reopening = { plan, eras });
    this.lit = plan;
    this.options.onWait(true);
    const over = () => this.gone || this.reopening !== mine;
    try {
      const baked = await this.relight.ask(plan, eras);
      if (!baked || over()) {
        return;
      }
      const lattice = new Lattice(plan);
      const craft = showCraft(this.craft.id, plan, baked, lattice);
      const shift = shiftOf(lattice);
      const [ox, oz] = shiftOf(this.lattice);
      const scene = await VisitScene.open(craft, shift, eras);
      if (over()) {
        scene.dispose();
        return;
      }
      this.scene.dispose();
      this.scene = scene;
      this.craft = craft;
      this.lattice = lattice;
      this.ground = groundOf(craft, lattice);
      // (une salle de plus peut décaler toute la carte)
      this.walker.shift(shift[0] - ox, shift[1] - oz);
      this.walker.settle(this.ground);
      this.fit();
      this.listen();
      this.show(this.wish);
    } catch (error) {
      console.warn(error);
      if (!over()) {
        this.reopening = null;
        this.options.onWait(false);
      }
    }
  }

  /** Les alentours de cette carte ; un piano de plus s'entend */
  private listen(): void {
    const { plan, room } = this.craft;
    const scenery = craftScenery(plan, this.lattice);
    const heard = JSON.stringify(scenery);
    if (heard !== this.heard) {
      this.heard = heard;
      this.sounds.quit();
      this.air = scenery && this.sounds.live(room.blocks, scenery);
    }
  }

  private frame(now: number): void {
    const elapsed = this.last === null ? 0 : (now - this.last) / 1000;
    this.last = now;
    const dt = Math.min(elapsed, 0.1);
    const { walker, scene } = this;
    const still = !this.roaming || !!this.reopening;
    const actions = still ? IDLE : this.controls.read(dt);
    walker.look(actions);
    const eye = walker.advance(this.reopening ? 0 : elapsed);
    scene.stage.look(eye.x, eye.y, eye.z, eye.yaw, eye.pitch, eye.roll);
    if (!still) {
      this.tell();
      this.gaze(dt, eye);
      for (const order of this.orders.read(actions, firstPad())) {
        this.options.onOrder(order);
      }
    }
    this.follow(eye);
    // (un ordre a pu rouvrir la carte)
    this.scene.update(dt);
    this.air?.update(dt, eye);
    this.gpu.renderer.render(this.scene.stage.scene, this.scene.stage.camera);
  }

  private gaze(dt: number, eye: Readonly<Eye>): void {
    this.since += dt;
    const every = GAZE[this.wish.held.length > 0 ? "holding" : "looking"];
    if (this.since < every) {
      return;
    }
    this.since = 0;
    const { ray } = this;
    const flat = Math.cos(eye.pitch);
    Object.assign(ray, { x: eye.x, y: eye.y, z: eye.z });
    ray.dx = -Math.sin(eye.yaw) * flat;
    ray.dy = Math.sin(eye.pitch);
    ray.dz = -Math.cos(eye.yaw) * flat;
    this.options.onGaze(this.ground.sight, ray);
  }

  /** Les portes battantes s'ouvrent devant lui, et ses pieds s'entendent */
  private follow(eye: Readonly<Eye>): void {
    const { x, y, z } = this.walker.pose;
    Object.assign(this.scene.world.me.body, { x, y, z, yaw: eye.yaw });
    if (this.walker.grounded !== this.grounded) {
      this.grounded = this.walker.grounded;
      this.sounds.play(this.grounded ? "land" : "jump");
    }
  }

  private tell(): void {
    const { device } = this.controls;
    const { locked } = this.mouse;
    if (device !== this.device || locked !== this.locked) {
      this.device = device;
      this.locked = locked;
      this.options.onDevice(device, locked);
    }
  }

  private fit(): void {
    const { clientWidth: w, clientHeight: h } = this.options.canvas;
    if (w > 0 && h > 0) {
      const { renderer } = this.gpu;
      renderer.setPixelRatio(pixelRatio(devicePixelRatio, coarse()));
      renderer.setSize(w, h, false);
      this.scene.stage.fit(w / h);
    }
  }
}

/** Au plus près de ce qu'on regardait sur la maquette, ou là où l'on était en jeu */
function startOf(from: Arrival, lattice: Lattice, craft: Craft): Pose | null {
  if ("pose" in from) {
    return from.pose;
  }
  const { x, z, level, yaw } = from;
  const spot = landing(lattice, craft.room.blocks, { x, z }, level);
  return spot && { ...spot, yaw, pitch: 0 };
}
