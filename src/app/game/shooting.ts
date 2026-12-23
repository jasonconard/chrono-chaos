import { Vector3 } from "three/webgpu";
import { SoundName, Sounds } from "../audio/sounds";
import { Haptics } from "../haptics/haptics";
import { ArrowsView } from "../render/arrows-view";
import { DecorView } from "../render/decor-view";
import { Effects } from "../render/effects";
import { HandsView } from "../render/hands-view";
import { PebblesView } from "../render/pebbles-view";
import { PickupsView } from "../render/pickups-view";
import type { Stage } from "../render/stage";
import { TargetsView } from "../render/targets-view";
import type { Carrier } from "../render/weapon-motion";
import type { Fighter } from "../sim/fighter";
import type { Mode } from "../sim/stance";
import { BOW, SLING } from "../sim/weapon";
import type { ShotHit, World, WorldEvent } from "../sim/world";
import type { HitMark, Hurt, Notice } from "./hud-state";
import { Troupe } from "./troupe";

/** Moment du rechargement où les douilles tombent (s) */
const EJECT = 0.42;

const FOUND = {
  revolver: "Un revolver !",
  pair: "Deux revolvers !",
  bow: "Un arc ! Tenir le tir pour tendre, relâcher",
  sling: "Un lance-pierre ! Tenir le tir, relâcher",
} as const;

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
  private readonly arrows: ArrowsView;
  private readonly pebbles: PebblesView;
  private readonly spot = new Vector3();
  private drawn = 0;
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
    private readonly decor: DecorView | null,
    readonly troupe: Troupe,
  ) {
    stage.camera.add(hands.root);
    this.arrows = new ArrowsView(world.arrows);
    stage.scene.add(this.effects.root, targets.root, pickups.root);
    this.pebbles = new PebblesView(world.arrows);
    stage.scene.add(this.arrows.mesh, this.pebbles.mesh);
    if (decor) {
      stage.scene.add(decor.root);
    }
  }

  static async load(stage: Stage, world: World): Promise<Shooting> {
    const [hands, pickups, targets, decor, troupe] = await Promise.all([
      HandsView.load("assets/weapons"),
      PickupsView.load(world.pickups),
      TargetsView.load("assets/props/target.glb", world.targets),
      world.room.id === "town" ? DecorView.load("assets/town/town.glb") : null,
      Troupe.load(stage, world),
    ]);
    return new Shooting(stage, world, hands, pickups, targets, decor, troupe);
  }

  /** Appelé pendant un pas de simulation */
  on(event: WorldEvent): void {
    switch (event.type) {
      case "shot":
        return this.shot(event);
      case "loose":
        return this.loose(event);
      case "strike":
        return this.strike(event);
      case "hurt":
        return this.wound(event);
      case "reload":
        return this.reload(event.by);
      case "respawn":
        return this.respawn(event.who);
      case "pick":
        return this.pick(event.who);
      case "swap":
        return this.swap(event.who);
      case "over":
        return this.sounds.play("over");
    }
  }

  /**
   * `ahead` : temps écoulé depuis le dernier pas de simulation (s) ; `keep` : part de
   * l'image gardée par le zoom
   */
  update(
    dt: number,
    ahead: number,
    alpha: number,
    by: Carrier,
    keep: number,
  ): void {
    const { me } = this.world;
    this.hands.root.visible = me.alive;
    this.hands.update(dt, by, me.weapon, keep);
    this.arrows.update(alpha);
    this.pebbles.update(alpha);
    this.creak(me.weapon.drawn);
    this.pickups.update(dt);
    this.targets.update(ahead);
    this.troupe.update(dt, alpha);
    this.decor?.update(dt, this.world.fighters);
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
    this.arrows.clean();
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
    this.land(hit, down, mine);
    if (!hit.target && mine && hit.fighter && !good) {
      this.haptics.play("shot");
    }
  }

  /** L'arme du joueur se tend : elle grince, puis un signal à fond */
  private creak(drawn: number): void {
    if (drawn > 0 && this.drawn === 0) {
      this.sounds.play(this.world.me.weapon.def === SLING ? "stretch" : "draw");
    } else if (drawn === 1 && this.drawn < 1) {
      this.sounds.play("taut");
      this.haptics.play("taut");
    }
    this.drawn = drawn;
  }

  private loose({ by, arrow }: Of<"loose">): void {
    const view = this.troupe.of(by);
    const pebble = arrow.def === SLING;
    const name = pebble ? "snap" : "loose";
    if (by === this.world.me) {
      this.hands.tipAt(this.spot);
      this.hands.fire(by.weapon);
      this.sounds.play(name, 0.5 + arrow.power * 0.5);
      this.haptics.play("loose");
    } else if (view) {
      view.muzzleAt(this.spot);
      view.fire();
      this.from(by, name, 0.8);
    }
    (pebble ? this.pebbles : this.arrows).launch(arrow, this.spot);
  }

  private strike({ by, arrow, hit, down }: Of<"strike">): void {
    const mine = by === this.world.me;
    if (hit.block) {
      const flown = this.world.arrows.find(
        (one) => one.by === by && one.id === arrow.id,
      );
      if (flown && arrow.def === BOW) {
        this.arrows.stick(flown, hit.x, hit.y, hit.z);
      }
      const { volume, pan } = this.heard(hit);
      this.sounds.play(arrow.def === BOW ? "stick" : "clack", volume, pan);
    }
    this.land(hit, down, mine);
    if (mine && hit.target) {
      this.haptics.play("strike");
    }
  }

  /** Une balle ou une flèche arrive : éclats, tache, et cible qui sonne */
  private land(hit: ShotHit, down: boolean, mine: boolean): void {
    const { fighter, target, bull } = hit;
    if (fighter !== this.world.me) {
      this.effects.impact(hit);
    }
    if (fighter && fighter.safe <= 0) {
      this.troupe.of(fighter)?.stain(hit);
    }
    if (mine && target) {
      this.mark = { id: ++this.count, bull, down };
      this.sounds.play(bull ? "bull" : "knock");
      if (down) {
        this.sounds.play("down");
      }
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
    const { volume, pan } = this.heard(who.body);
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
    const mine = by === this.world.me;
    if (by.weapon.def.charge) {
      if (mine) {
        this.hands.play("Reload", by.weapon);
        this.sounds.play("nock");
      }
    } else if (mine) {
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
      this.hands.pick(who.weapon);
      this.sounds.play("pick");
      this.haptics.play("pick");
      this.eject = 0;
      this.say(FOUND[who.weapon.def.id]);
    } else {
      this.from(who, "pick", 0.7);
    }
  }

  private swap(who: Fighter): void {
    if (who === this.world.me) {
      this.hands.play("Draw", who.weapon);
      this.sounds.play("swap");
      this.haptics.play("swap");
      this.eject = 0;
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
    const { volume, pan } = this.heard(who.body);
    this.sounds.play(name, loud * volume, pan);
  }

  private heard(at: { x: number; z: number }): { volume: number; pan: number } {
    const { body: ear } = this.world.me;
    const x = at.x - ear.x;
    const z = at.z - ear.z;
    const far = Math.hypot(x, z);
    const right = (x * Math.cos(ear.yaw) - z * Math.sin(ear.yaw)) / (far + 1);
    return { volume: 1 / (1 + (far / 7) ** 2), pan: right * 0.8 };
  }
}
