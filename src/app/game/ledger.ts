import type { Award, FeatId } from "../sim/feats";
import type { Fighter } from "../sim/fighter";
import { sided } from "../sim/quests";
import { isOut, knockout, wins } from "../sim/score";
import type { WeaponId } from "../sim/weapon";
import type { World, WorldEvent } from "../sim/world";
import {
  type Place,
  addEnding,
  addFeats,
  addStretch,
  editProfile,
} from "./profile";

/** Note la partie du joueur dans sa fiche : une fois finie, ou ce qu'il en a joué */
export class Ledger {
  /** Depuis la dernière écriture */
  private time = 0;
  private fresh = 0;
  private arms = new Map<WeaponId, number>();
  /** Depuis le début de la partie */
  private kills = 0;
  private streak = 0;
  private best = 0;
  private closed = false;
  /** Ses succès : en ligne, ils arrivent avant ou après la fin */
  private feats: readonly FeatId[] | null = null;
  private honoured = false;

  constructor(
    private readonly world: World,
    /** Nulle : cette partie ne compte pas dans les records */
    private readonly place: Place | null,
  ) {}

  step(dt: number): void {
    if (!this.world.match?.over) {
      this.time += dt;
    }
  }

  hear(event: WorldEvent): void {
    const { me } = this.world;
    if (event.type === "expire" || event.type === "plunge") {
      if (event.who === me) {
        this.streak = 0;
      } else if (event.type === "plunge" && event.by === me) {
        // (poussé dans le vide : une victime, sans arme)
        this.score(event.who);
      }
      return;
    }
    if (event.type !== "hurt" || !event.dead) {
      return;
    }
    const { who, by, crush, burn, cat } = event;
    if (who === me) {
      this.streak = 0;
      return;
    }
    if (by === me && this.score(who) && !crush && !burn && !cat) {
      const { id } = me.weapon.def;
      this.arms.set(id, (this.arms.get(id) ?? 0) + 1);
    }
  }

  /** Une victime de plus, sauf de son camp */
  private score({ camp }: Fighter): boolean {
    const { me, rules } = this.world;
    if (sided(rules.mode) && camp === me.camp) {
      return false;
    }
    this.kills++;
    this.fresh++;
    this.best = Math.max(this.best, ++this.streak);
    return true;
  }

  honour(awards: readonly Award[]): void {
    const { id } = this.world.me;
    this.feats = awards.filter(({ who }) => who === id).map(({ feat }) => feat);
    this.reward();
  }

  /** Écrit ce qui s'est joué jusqu'ici : la page peut disparaître sans prévenir */
  flush(): void {
    const { time, fresh: kills, arms } = this;
    if (time > 0 || kills > 0) {
      editProfile((from) => addStretch(from, { time, kills, arms }));
    }
    this.time = this.fresh = 0;
    this.arms = new Map();
  }

  finish(): void {
    if (this.closed) {
      return;
    }
    this.closed = true;
    this.flush();
    const { world, place, kills, best: streak } = this;
    const { me, match, rules, siege, fighters } = world;
    const { mode } = rules;
    const out = isOut(world, me) ? me.since : 0;
    const held = knockout(mode) ? (match?.played ?? 0) - out : 0;
    editProfile((from) =>
      addEnding(from, {
        cast: me.made?.id ?? me.cast,
        // (seul face à des cibles, il n'y a personne à battre)
        won: fighters.length > 1 && wins(world, me),
        ...{ mode, place },
        best: { kills, streak, held, wave: siege?.wave ?? 0 },
      }),
    );
    this.reward();
  }

  /** Il s'en va : une partie déjà jouée compte, même avant le classement */
  leave(): void {
    if (this.world.match?.over) {
      this.finish();
    } else {
      this.flush();
    }
  }

  /** Une nouvelle partie commence */
  clear(): void {
    this.leave();
    this.kills = this.streak = this.best = 0;
    this.closed = this.honoured = false;
    this.feats = null;
  }

  private reward(): void {
    const { feats } = this;
    if (this.closed && feats && !this.honoured) {
      this.honoured = true;
      editProfile((from) => addFeats(from, feats));
    }
  }
}
