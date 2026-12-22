import { Vector3 } from "three/webgpu";
import { Sounds } from "../audio/sounds";
import { Haptics } from "../haptics/haptics";
import type { CharacterView } from "../render/character-view";
import { Effects } from "../render/effects";
import type { Stage } from "../render/stage";
import { TargetsView } from "../render/targets-view";
import { WeaponView } from "../render/weapon-view";
import type { Carrier } from "../render/weapon-motion";
import type { World, WorldEvent } from "../sim/world";
import type { HitMark } from "./hud-state";

/** Moment du rechargement où les douilles tombent (s) */
const EJECT = 0.42;

/** Traduit ce qui se passe dans la simulation en images, en sons et en vibrations */
export class Shooting {
  readonly haptics = new Haptics();
  private readonly sounds = new Sounds();
  mark: HitMark | null = null;
  private readonly effects = new Effects();
  private readonly spot = new Vector3();
  private eject = 0;
  private grounded = true;

  private constructor(
    private readonly stage: Stage,
    private readonly world: World,
    private readonly host: CharacterView,
    private readonly weapon: WeaponView,
    private readonly targets: TargetsView,
  ) {
    stage.camera.add(weapon.root);
    stage.scene.add(this.effects.root, targets.root);
  }

  static async load(
    stage: Stage,
    world: World,
    host: CharacterView,
  ): Promise<Shooting> {
    const [weapon, targets] = await Promise.all([
      WeaponView.load("assets/weapons/revolver.glb"),
      TargetsView.load("assets/props/target.glb", world.targets),
    ]);
    return new Shooting(stage, world, host, weapon, targets);
  }

  /** Appelé pendant un pas de simulation */
  on(event: WorldEvent): void {
    if (event.type === "reload") {
      this.weapon.play("Reload");
      this.sounds.play("reload");
      this.haptics.play("reload");
      this.eject = EJECT;
    } else if (event.type === "shot") {
      this.shot(event);
    }
  }

  /** `ahead` : temps écoulé depuis le dernier pas de simulation (s) */
  update(dt: number, ahead: number, by: Carrier): void {
    this.weapon.update(dt, by);
    this.targets.update(ahead);
    if (this.eject > 0 && (this.eject -= dt) <= 0) {
      this.stage.camera.localToWorld(this.spot.set(0.07, -0.12, -0.3));
      this.effects.casings(this.spot);
    }
    this.effects.update(dt);
    if (by.grounded !== this.grounded) {
      this.grounded = by.grounded;
      this.sounds.play(by.grounded ? "land" : "jump");
      if (by.grounded) {
        this.haptics.play("land");
      }
    }
  }

  pause(on: boolean): void {
    this.sounds.mute(on);
    if (on) {
      this.haptics.stop();
    }
  }

  dispose(): void {
    this.haptics.stop();
    this.sounds.dispose();
    this.weapon.dispose();
    this.targets.dispose();
  }

  private shot({ hit, down }: Extract<WorldEvent, { type: "shot" }>): void {
    this.weapon.fire();
    this.sounds.play("shot");
    // (un motif remplace le précédent : un seul par tir)
    this.haptics.play(down ? "down" : hit?.target ? "hit" : "shot");
    if (!hit) {
      return;
    }
    this.effects.tracer(this.weapon.muzzleAt(this.spot), hit.x, hit.y, hit.z);
    this.effects.impact(hit);
    if (hit.target) {
      const { bull } = hit;
      this.mark = { id: (this.mark?.id ?? 0) + 1, bull, down };
      this.sounds.play(bull ? "bull" : "knock");
      if (down) {
        this.sounds.play("down");
      }
    } else if (hit.block?.look === "hidden") {
      this.host.play("Hit", true);
    }
  }
}
