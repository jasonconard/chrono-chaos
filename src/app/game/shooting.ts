import { Vector3 } from "three/webgpu";
import { SoundName, Sounds } from "../audio/sounds";
import { Haptics } from "../haptics/haptics";
import { Effects } from "../render/effects";
import { HandsView } from "../render/hands-view";
import { PickupsView } from "../render/pickups-view";
import type { Stage } from "../render/stage";
import { TargetsView } from "../render/targets-view";
import type { Carrier } from "../render/weapon-motion";
import type { Fighter } from "../sim/fighter";
import type { Mode } from "../sim/stance";
import type { World, WorldEvent } from "../sim/world";
import type { HitMark, Hurt, Notice } from "./hud-state";
import { Troupe } from "./troupe";

/** Moment du rechargement où les douilles tombent (s) */
const EJECT = 0.42;

type Of<T extends WorldEvent["type"]> = Extract<WorldEvent, { type: T }>;

/** Traduit la simulation en images, en sons et en vibrations */
export class Shooting {
  readonly haptics = new Haptics();
  mark: HitMark | null = null;
  hurt: Hurt | null = null;
  notice: Notice | null = null;
  private count = 0;
  private readonly sounds = new Sounds();
  private readonly effects = new Effects();
  private readonly spot = new Vector3();
  private eject = 0;
  private grounded = true;
  private stance: Mode = "stand";
  private readonly rolling = new Set<Fighter>();

  private constructor(
    private readonly stage: Stage,
    private readonly world: World,
    private readonly hands: HandsView,
    private readonly pickups: PickupsView,
    private readonly targets: TargetsView,
    readonly troupe: Troupe,
  ) {
    stage.camera.add(hands.root);
    stage.scene.add(this.effects.root, targets.root, pickups.root);
  }

  static async load(stage: Stage, world: World): Promise<Shooting> {
    const [hands, pickups, targets, troupe] = await Promise.all([
      HandsView.load("assets/weapons/revolver.glb"),
      PickupsView.load("assets/props/pistol.glb", world.pickups),
      TargetsView.load("assets/props/target.glb", world.targets),
      Troupe.load(stage, world),
    ]);
    return new Shooting(stage, world, hands, pickups, targets, troupe);
  }

  /** Appelé pendant un pas de simulation */
  on(event: WorldEvent): void {
    switch (event.type) {
      case "shot":
        return this.shot(event);
      case "hurt":
        return this.wound(event);
      case "reload":
        return this.reload(event.by);
      case "respawn":
        return this.respawn(event.who);
      case "pick":
        return this.pick(event.who);
      case "over":
        return this.sounds.play("over");
    }
  }

  /** `ahead` : temps écoulé depuis le dernier pas de simulation (s) */
  update(dt: number, ahead: number, alpha: number, by: Carrier): void {
    const { me } = this.world;
    this.hands.root.visible = me.alive;
    this.hands.update(dt, by, me.weapon);
    this.pickups.update(dt);
    this.targets.update(ahead);
    this.troupe.update(dt, alpha);
    if (this.eject > 0 && (this.eject -= dt) <= 0) {
      this.stage.camera.localToWorld(this.spot.set(0.07, -0.12, -0.3));
      this.effects.casings(this.spot);
    }
    this.effects.update(dt);
    const { mode } = me.body.stance;
    if (mode !== this.stance) {
      this.stance = mode;
      if (mode === "slide" || mode === "cover") {
        this.sounds.play(mode);
      }
    }
    for (const who of this.world.fighters) {
      const rolling = who.body.stance.mode === "roll";
      if (rolling && !this.rolling.has(who)) {
        this.rolling.add(who);
        this.from(who, "roll");
      } else if (!rolling) {
        this.rolling.delete(who);
      }
    }
    if (by.grounded !== this.grounded) {
      this.grounded = by.grounded;
      this.sounds.play(by.grounded ? "land" : "jump");
      if (by.grounded) {
        this.haptics.play("land");
      }
    }
  }

  say(text: string): void {
    this.notice = { id: ++this.count, text };
  }

  /** Une nouvelle partie commence */
  reset(): void {
    this.mark = this.hurt = this.notice = null;
    this.troupe.views.forEach((view) => view.clean());
    this.eject = 0;
    this.hands.play("Draw", this.world.me.weapon);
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
    this.hands.dispose();
    this.pickups.dispose();
    this.targets.dispose();
    this.troupe.dispose();
  }

  private shot({ by, hit, down }: Of<"shot">): void {
    const { me } = this.world;
    const mine = by === me;
    const view = this.troupe.of(by);
    if (mine) {
      this.hands.fire(me.weapon);
      this.sounds.play("shot");
      this.hands.muzzleAt(this.spot);
    } else if (view) {
      view.fire();
      this.from(by, "shot", 0.8);
      this.effects.flash(view.muzzleAt(this.spot));
    }
    const good = !!hit?.target || (!!hit?.fighter && hit.fighter.safe <= 0);
    if (mine && !hit?.fighter) {
      // (un motif remplace le précédent : un seul par tir)
      this.haptics.play(down ? "down" : good ? "hit" : "shot");
    }
    if (!hit) {
      return;
    }
    this.effects.tracer(this.spot, hit.x, hit.y, hit.z);
    if (hit.fighter !== me) {
      this.effects.impact(hit);
    }
    if (hit.fighter && good) {
      this.troupe.of(hit.fighter)?.stain(hit);
    }
    if (mine && hit.target) {
      this.mark = { id: ++this.count, bull: hit.bull, down };
      this.sounds.play(hit.bull ? "bull" : "knock");
      if (down) {
        this.sounds.play("down");
      }
    } else if (mine && hit.fighter && !good) {
      this.haptics.play("shot");
    }
  }

  private wound({ who, by, zone, dead }: Of<"hurt">): void {
    const { me } = this.world;
    if (who === me) {
      const { body } = me;
      const x = by.body.x - body.x;
      const z = by.body.z - body.z;
      // 0 : devant ; positif vers la droite
      const angle = body.yaw - Math.atan2(-x, -z);
      this.hurt = { id: ++this.count, angle };
      this.sounds.play(dead ? "die" : "hurt");
      this.sounds.cry(me.id, me.cast, { dead, mine: true }, 0.8);
      this.haptics.play(dead ? "die" : "hurt");
      if (dead) {
        this.notice = { id: this.count, text: `Coup fatal de ${by.name}` };
      }
      return;
    }
    this.from(who, dead ? `fall-${zone}` : `gag-${zone}`);
    const { volume, pan } = this.heard(who);
    const mine = by === me;
    this.sounds.cry(who.id, who.cast, { dead, mine }, volume, pan);
    if (by === me) {
      this.mark = { id: ++this.count, bull: zone === "head", down: dead };
      this.sounds.play(dead ? "point" : "tick");
      this.haptics.play(dead ? "down" : "hit");
      if (dead) {
        this.notice = { id: this.count, text: `Vous avez eu ${who.name} !` };
      }
    }
  }

  private reload(by: Fighter): void {
    if (by === this.world.me) {
      this.hands.play("Reload", by.weapon);
      this.sounds.play("reload");
      this.haptics.play("reload");
      this.eject = EJECT;
    } else {
      this.from(by, "reload", 0.5);
    }
  }

  private pick(who: Fighter): void {
    if (who === this.world.me) {
      this.hands.pick();
      this.sounds.play("pick");
      this.haptics.play("pick");
      this.eject = 0;
      this.say("Deux revolvers !");
    } else {
      this.from(who, "pick", 0.7);
    }
  }

  private respawn(who: Fighter): void {
    const { x, y, z } = who.body;
    if (who === this.world.me) {
      this.hands.play("Draw", who.weapon);
      this.eject = 0;
    } else {
      this.troupe.of(who)?.clean();
      this.effects.puff(x, y, z);
      this.from(who, "pop");
    }
  }

  /** Un son placé dans l'espace : plus faible au loin, à gauche ou à droite */
  private from(who: Fighter, name: SoundName, loud = 1): void {
    const { volume, pan } = this.heard(who);
    this.sounds.play(name, loud * volume, pan);
  }

  private heard({ body }: Fighter): { volume: number; pan: number } {
    const { body: ear } = this.world.me;
    const x = body.x - ear.x;
    const z = body.z - ear.z;
    const far = Math.hypot(x, z);
    const right = (x * Math.cos(ear.yaw) - z * Math.sin(ear.yaw)) / (far + 1);
    return { volume: 1 / (1 + (far / 7) ** 2), pan: right * 0.8 };
  }
}
