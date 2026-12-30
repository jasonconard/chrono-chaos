import {
  Pose,
  WireEvent,
  applyEvent,
  applyPose,
  concerns,
  isPose,
  packArrow,
  packHit,
  packPose,
} from "../sim/wire";
import { readAwards } from "../sim/feats";
import { WEAPONS } from "../sim/armory";
import { groping } from "../sim/horde";
import { touched } from "../sim/quests";
import { applyState } from "../sim/wire-modes";
import { PlayerInput, World, limitOf, restart, stepWorld } from "../sim/world";
import type { Link, LinkInfo } from "./link";
import { EVERY, Emit, Play, PlayState } from "./play";
import { Timeline } from "./timeline";

/** Sans nouvelles : on prévient, puis on abandonne (s) */
const WORRY = 1.5;
const GIVE_UP = 15;
/** L'hôte a prévenu qu'il s'absentait : on l'attend plus longtemps (s) */
const GIVE_UP_AWAY = 60;
/** Une nouvelle plus vieille que cela s'applique sans bruit (s) */
const STALE = 1;
/** Entre deux annonces d'une touche au virus (s) */
const AGAIN = 0.2;

/**
 * Un invité : il bouge et tire chez lui sans attendre, et rejoue ce que raconte
 * l'hôte pour tous les autres.
 */
export class GuestPlay implements Play {
  readonly host = false;
  say: (text: string) => void = () => undefined;
  onAgain: () => void = () => undefined;
  onHonour: Play["onHonour"] = () => undefined;
  private readonly states = new Timeline<readonly Pose[]>();
  private news: { at: number; wire: WireEvent }[] = [];
  private started = false;
  private gone = false;
  private hostAway = false;
  /** L'heure du dernier état reçu, chez l'hôte (s) */
  private latest = -1;
  /** Avant de pouvoir annoncer une autre touche (s) */
  private rest = 0;
  private silent = 0;
  private time = 0;
  private count = 0;
  private life = 0;

  constructor(
    private readonly world: World,
    private readonly link: Link,
  ) {
    link.listen(
      (message) => this.hear(message),
      () => (this.gone = true),
    );
    link.send(true, ["ready"]);
  }

  get state(): PlayState {
    if (this.gone) {
      return "lost";
    }
    if (!this.started) {
      return "waiting";
    }
    return this.hostAway || this.silent > WORRY ? "away" : "on";
  }

  step(input: PlayerInput, dt: number, emit: Emit): void {
    const { world, link } = this;
    this.time += dt;
    this.silent += dt;
    if (this.gone) {
      return;
    }
    const limit = this.hostAway || !this.started ? GIVE_UP_AWAY : GIVE_UP;
    if (this.silent > limit) {
      this.leave();
      return;
    }
    if (!this.started) {
      return;
    }
    const moment = this.states.advance(dt);
    this.replay(emit);
    if (moment) {
      for (const fighter of world.fighters) {
        const from = moment.from[fighter.id];
        const to = moment.to[fighter.id];
        // (sans tête, un corps marche encore un peu)
        const moves = fighter.alive || groping(fighter);
        if (fighter.remote && moves && from && to) {
          applyPose(fighter, from, to, moment.k);
        }
      }
    }
    // (l'hôte absent, la partie est arrêtée pour tous)
    if (this.state !== "on") {
      return;
    }
    stepWorld(world, input, dt, (event) => {
      emit(event);
      if (event.type === "shot") {
        const { def, power } = world.me.weapon;
        const hit = packHit(world, event.hit);
        link.send(true, ["shot", hit, WEAPONS.indexOf(def), power]);
      } else if (event.type === "loose" && event.by === world.me) {
        link.send(true, ["loose", packArrow(event.arrow)]);
      } else if (event.type === "strike" && event.hit.fighter) {
        link.send(true, ["strike", event.arrow.id, packHit(world, event.hit)]);
      } else if (event.type === "door") {
        link.send(true, ["door", event.at, event.open]);
      } else if (event.type === "beg") {
        link.send(true, ["seal", event.at]);
      } else if (event.type === "switch") {
        link.send(true, ["switch", event.at, event.on]);
      } else if (event.type === "move") {
        link.send(true, ["leaf", event.at, event.goal]);
      } else if (event.type === "warp") {
        link.send(true, ["warp", event.at, event.from]);
      } else if (event.type === "tumble") {
        link.send(true, ["fell", event.speed]);
      } else if (event.type === "fling") {
        link.send(true, ["fling", event.at]);
      } else if (event.type === "reload") {
        link.send(true, ["reload"]);
      } else if (event.type === "seat") {
        link.send(true, ["seat", event.on]);
      } else if (event.type === "click") {
        link.send(true, ["click"]);
      }
    });
    this.reach(dt);
    if (++this.count % EVERY === 0) {
      const at = Math.round(this.time * 1000) / 1000;
      link.send(false, ["p", at, this.life, packPose(world.me)]);
    }
  }

  /** Au virus, il voit les autres en retard : c'est lui qui sait qui il a touché */
  private reach(dt: number): void {
    this.rest -= dt;
    const who = this.rest <= 0 ? touched(this.world) : undefined;
    if (who) {
      this.rest = AGAIN;
      this.link.send(true, ["touch", who.id]);
    }
  }

  /** Seul l'hôte relance */
  again(): void {
    return;
  }

  /** Seul l'hôte compte */
  honour(): void {
    return;
  }

  away(): void {
    return;
  }

  info(): Promise<LinkInfo> {
    return this.link.info();
  }

  leave(): void {
    this.gone = true;
    this.link.listen(null);
    this.link.close();
  }

  private hear(message: readonly unknown[]): void {
    const { world } = this;
    const [type, a, b, c, d] = message;
    this.silent = 0;
    switch (type) {
      case "s":
        if (typeof a === "number" && typeof b === "number" && isPoses(c)) {
          this.started = true;
          this.hostAway = false;
          this.states.push(a, c);
          // (un état en retard ne ramène pas en arrière)
          if (a > this.latest) {
            this.latest = a;
            applyState(world, d);
          }
          if (world.match) {
            // (sans limite, il reste toujours l'infini)
            world.match.played = b;
            world.match.left = Math.max(0, limitOf(world.rules) - b);
          }
        }
        break;
      case "e":
        if (typeof a === "number" && Array.isArray(b)) {
          this.news.push({ at: a, wire: b as unknown as WireEvent });
        }
        break;
      case "feats":
        this.onHonour(readAwards(a, world));
        break;
      case "away":
        this.hostAway = a === true;
        break;
      case "left": {
        const fighter = typeof a === "number" ? world.fighters[a] : undefined;
        if (fighter) {
          fighter.human = false;
          fighter.handicap = null;
          this.say(`${fighter.name} est parti : un bot le remplace`);
        }
        break;
      }
      case "again":
        this.news = [];
        this.life++;
        this.states.clear();
        restart(world);
        this.onAgain();
    }
  }

  /**
   * Les nouvelles des autres attendent que l'image en soit là ; les miennes (touché,
   * réapparu, point marqué) passent tout de suite.
   */
  private replay(emit: Emit): void {
    const { world, states } = this;
    const { me } = world;
    this.news = this.news.filter(({ at, wire }) => {
      if (at > states.now && !concerns(wire, me.id)) {
        return true;
      }
      if (wire[0] === "respawn" && wire[1] === me.id) {
        this.life++;
      }
      const event = applyEvent(world, wire, (e) => emit(e));
      if (event && at > states.now - STALE) {
        emit(event);
      }
      return false;
    });
  }
}

const isPoses = (value: unknown): value is readonly Pose[] =>
  Array.isArray(value) && value.every(isPose);
