import { Vector3 } from "three/webgpu";
import { type Ear, heardFrom } from "../audio/heard";
import type { Sounds } from "../audio/sounds";
import {
  type WorksSound,
  goSound,
  stopSound,
  switchSound,
  watchSound,
} from "../audio/works-sounds";
import type { Haptics } from "../haptics/haptics";
import type { Effects } from "../render/effects";
import { WarpFlash } from "../render/works/warp-flash";
import type { Setting } from "../render/works/matter";
import { WorksView } from "../render/works-view";
import type { Fixtures } from "../craft/fixtures";
import type { Fighter } from "../sim/fighter";
import { SCREEN } from "../sim/screens";
import type { Works } from "../sim/works";
import type { World, WorldEvent } from "../sim/world";
import { PortalHum } from "./portal-hum";

type Of<T extends WorldEvent["type"]> = Extract<WorldEvent, { type: T }>;
type Point = { readonly x: number; readonly y: number; readonly z: number };

export type WorksEvent = Of<
  "switch" | "move" | "warp" | "fling" | "watch" | "blind"
>;

/** Les gouttes de lumière qui jaillissent d'un téléporteur */
const SPARK = "#28dfff";
/** Une caméra cassée lâche une volute toutes les (s) */
const PUFF = 0.28;

/** Ce que les mécanismes partagent avec le reste de l'arène */
interface Stagehands {
  readonly sounds: Sounds;
  readonly haptics: Haptics;
  readonly effects: Effects;
  /** Celui qu'on suit : d'où l'on entend */
  readonly ear: () => Ear;
}

/** Les mécanismes d'une partie, en images, en sons et en vibrations */
export class WorksShow {
  readonly view: WorksView;
  readonly flash = new WarpFlash();
  private readonly hum = new PortalHum();
  private readonly spot = new Vector3();
  /** Ceux qui regardent par une caméra */
  private readonly seated = new Set<Fighter>();
  private puff = 0;

  constructor(
    private readonly world: World,
    private readonly works: Works,
    fixtures: Fixtures,
    private readonly hands: Stagehands,
    setting: Pick<Setting, "glow">,
  ) {
    this.view = new WorksView(fixtures, setting);
    this.view.onStop = (at) => this.move(at, stopSound, 0.9);
  }

  /** Avant chaque pas de la simulation */
  remember(): void {
    this.view.remember(this.world);
  }

  update(dt: number, alpha: number): void {
    const { hum, hands, works } = this;
    this.view.update(dt, this.world, alpha);
    this.flash.update(dt);
    hum.listen(works, hands.ear());
    hands.sounds.hum(hum.level, hum.pan);
    this.fume(dt);
  }

  /** Une nouvelle partie commence */
  reset(): void {
    this.seated.clear();
  }

  on(event: WorksEvent): void {
    switch (event.type) {
      case "switch":
        return this.toggle(event);
      case "move":
        return this.move(event.at, goSound);
      case "warp":
        return this.warp(event);
      case "fling":
        return this.fling(event);
      case "watch":
        return this.watch(event);
      case "blind":
        return this.blind(event);
    }
  }

  private toggle({ by, at, on }: Of<"switch">): void {
    const { spot } = this.works.switches[at]!;
    // (une cible sonne : c'est de loin qu'on la touche)
    const reach = spot.kind === "target" ? 14 : undefined;
    this.play(spot, switchSound(spot, on), 1, reach);
    // (une dalle remonte toute seule)
    if (by === this.world.me && (on || spot.kind !== "plate")) {
      this.hands.haptics.play("swap");
    }
  }

  private move(at: number, sound: typeof goSound, loud = 1): void {
    const { spot, block } = this.works.movers[at]!;
    const { min, max } = block;
    this.play(
      {
        x: (min[0] + max[0]) / 2,
        y: spot.kind === "platform" ? max[1] : spot.min[1],
        z: (min[2] + max[2]) / 2,
      },
      sound(spot.kind),
      loud,
    );
  }

  private warp({ who, at, from }: Of<"warp">): void {
    const { ends } = this.works.spec.portals[at]!;
    this.view.warp(at);
    if (who === this.world.me) {
      this.flash.start();
      this.hands.sounds.play("warp");
      this.hands.haptics.play("go");
      return;
    }
    this.play(ends[from], "warp", 0.8);
    this.play(ends[from === 0 ? 1 : 0], "warp", 0.8);
    for (const { x, y, z } of ends) {
      this.hands.effects.splat(this.spot.set(x, y + 0.5, z), SPARK);
    }
  }

  private fling({ who, at }: Of<"fling">): void {
    this.view.fling(at);
    this.play(this.works.spec.springs[at]!, "sproing");
    if (who === this.world.me) {
      this.hands.haptics.play("loose");
    }
  }

  /** Il s'assoit devant un ordinateur, change de caméra, ou se lève */
  private watch({ who, at }: Of<"watch">): void {
    const { seated } = this;
    const name = watchSound(at, seated.has(who));
    if (at < 0) {
      seated.delete(who);
    } else {
      seated.add(who);
    }
    if (who === this.world.me) {
      this.hands.sounds.play(name);
      this.hands.haptics.play("swap");
    } else {
      this.play(who.body, name, 0.7);
    }
  }

  private blind({ at, by }: Of<"blind">): void {
    const { effects, haptics } = this.hands;
    const eye = this.eyeOf(at);
    effects.splat(eye, SPARK);
    effects.splat(eye, "#dff3f7");
    effects.smoke(eye);
    this.play(eye, "blind", 1.3, 12);
    if (by === this.world.me) {
      haptics.play("hit");
    }
  }

  /** Les caméras cassées fument, tant qu'elles ne sont pas revenues */
  private fume(dt: number): void {
    this.puff += dt;
    if (this.puff < PUFF) {
      return;
    }
    this.puff = 0;
    const { cameras } = this.works;
    for (let k = 0; k < cameras.length; k++) {
      if (cameras[k]!.left > 0) {
        this.hands.effects.smoke(this.eyeOf(k));
      }
    }
  }

  /** Le milieu de la tête d'une caméra */
  private eyeOf(at: number): Vector3 {
    const { x, y, z, yaw } = this.works.cameras[at]!.spot;
    const out = SCREEN.out / 2;
    return this.spot.set(x - Math.sin(yaw) * out, y, z - Math.cos(yaw) * out);
  }

  private play(at: Point, name: WorksSound, loud = 1, reach?: number): void {
    const { volume, pan } = heardFrom(this.hands.ear(), at, reach);
    this.hands.sounds.play(name, Math.min(1, volume * loud), pan);
  }
}
