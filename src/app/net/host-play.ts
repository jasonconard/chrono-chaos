import { createBrain } from "../sim/bot";
import { FIGHT, Fighter } from "../sim/fighter";
import { createRng } from "../sim/rng";
import {
  Pose,
  applyPose,
  claimShot,
  isPose,
  packEvent,
  packPose,
} from "../sim/wire";
import {
  PlayerInput,
  World,
  WorldEvent,
  restart,
  stepWorld,
} from "../sim/world";
import type { Link, LinkInfo } from "./link";
import { EVERY, Emit, Play, PlayState } from "./play";
import { Timeline } from "./timeline";

/** Attente des autres au chargement, puis silence toléré (s) */
const PATIENCE = 25;
const SILENCE = 15;

export interface GuestSeat {
  readonly seat: number;
  readonly link: Link;
}

interface Guest {
  readonly fighter: Fighter;
  readonly link: Link;
  readonly poses: Timeline<Pose>;
  readonly claims: (readonly unknown[])[];
  ready: boolean;
  silent: number;
  /** Compte ses réapparitions : ses positions d'avant ne comptent plus */
  life: number;
  /** Temps avant de pouvoir tirer de nouveau (s) */
  wait: number;
}

/** L'hôte : il calcule la partie et la raconte aux autres */
export class HostPlay implements Play {
  readonly host = true;
  state: PlayState = "waiting";
  say: (text: string) => void = () => undefined;
  onAgain: () => void = () => undefined;
  private guests: Guest[];
  private time = 0;
  private count = 0;

  constructor(
    private readonly world: World,
    seats: readonly GuestSeat[],
  ) {
    this.guests = seats.map(({ seat, link }) => ({
      ...{ fighter: world.fighters[seat]!, link, claims: [] },
      ...{ poses: new Timeline<Pose>(), ready: false, silent: 0 },
      ...{ life: 0, wait: 0 },
    }));
    for (const guest of [...this.guests]) {
      guest.link.listen(
        (message) => this.hear(guest, message),
        () => this.drop(guest),
      );
    }
  }

  step(input: PlayerInput, dt: number, emit: Emit): void {
    this.time += dt;
    if (this.state === "waiting") {
      if (this.guests.every((g) => g.ready) || this.time > PATIENCE) {
        this.state = "on";
        this.guests.forEach((g) => (g.silent = 0));
      } else {
        return;
      }
    }
    const tell: Emit = (event) => {
      emit(event);
      this.tell(event);
    };
    for (const guest of [...this.guests]) {
      this.move(guest, dt, tell);
    }
    stepWorld(this.world, input, dt, tell);
    if (++this.count % EVERY === 0) {
      const { fighters, match } = this.world;
      const poses = fighters.map(packPose);
      this.send(false, ["s", stamp(this.time), stamp(match?.left ?? 0), poses]);
    }
  }

  again(): void {
    restart(this.world);
    for (const guest of this.guests) {
      this.renew(guest);
    }
    this.send(true, ["again"]);
    this.onAgain();
  }

  away(on: boolean): void {
    this.send(true, ["away", on]);
  }

  async info(): Promise<LinkInfo> {
    const all = await Promise.all(this.guests.map(({ link }) => link.info()));
    return {
      ping: all.reduce<number | null>(
        (most, { ping }) => (ping === null ? most : Math.max(most ?? 0, ping)),
        null,
      ),
      relay: all.some(({ relay }) => relay),
    };
  }

  leave(): void {
    const { guests } = this;
    this.guests = [];
    this.state = "lost";
    for (const { link } of guests) {
      link.listen(null);
      link.close();
    }
  }

  private move(guest: Guest, dt: number, emit: Emit): void {
    const { fighter, poses, claims } = guest;
    guest.silent += dt;
    guest.wait = Math.max(0, guest.wait - dt);
    if (guest.silent > SILENCE) {
      guest.link.close();
      return;
    }
    const moment = poses.advance(dt);
    if (moment && fighter.alive) {
      applyPose(fighter, moment.from, moment.to, moment.k);
    }
    for (const claim of claims.splice(0)) {
      if (claim[0] === "reload") {
        emit({ type: "reload", by: fighter });
      } else if (guest.wait < fighter.weapon.def.interval) {
        // (un peu de marge : deux tirs peuvent arriver ensemble)
        guest.wait += fighter.weapon.def.interval * 0.9;
        claimShot(this.world, fighter, claim[1], emit);
      }
    }
  }

  private hear(guest: Guest, message: readonly unknown[]): void {
    const [type, at, life, pose] = message;
    guest.silent = 0;
    if (type === "ready") {
      guest.ready = true;
    } else if (type === "p" && typeof at === "number" && isPose(pose)) {
      if (life === guest.life) {
        guest.poses.push(at, pose);
      }
    } else if ((type === "shot" || type === "reload") && this.state === "on") {
      guest.claims.push(message);
    }
  }

  private tell(event: WorldEvent): void {
    const wire = packEvent(this.world, event);
    if (!wire) {
      return;
    }
    const mine = event.type === "shot" || event.type === "reload";
    for (const guest of this.guests) {
      if (event.type === "respawn" && event.who === guest.fighter) {
        this.renew(guest);
      }
      // (il a déjà vu et entendu ses propres tirs)
      if (!mine || event.by !== guest.fighter) {
        guest.link.send(true, ["e", stamp(this.time), wire]);
      }
    }
  }

  private renew(guest: Guest): void {
    guest.life++;
    guest.poses.clear();
    guest.claims.length = 0;
  }

  /** Parti : un bot prend sa place, avec son score */
  private drop(guest: Guest): void {
    if (!this.guests.includes(guest)) {
      return;
    }
    this.guests = this.guests.filter((g) => g !== guest);
    const { fighter } = guest;
    this.say(`${fighter.name} est parti : un bot le remplace`);
    fighter.brain = createBrain(createRng(fighter.id * 977 + this.count));
    fighter.strength = FIGHT.botStrength;
    fighter.human = fighter.remote = false;
    fighter.weapon.reloading = 0;
    this.send(true, ["left", fighter.id]);
  }

  private send(sure: boolean, message: readonly unknown[]): void {
    for (const { link } of this.guests) {
      link.send(sure, message);
    }
  }
}

const stamp = (seconds: number) => Math.round(seconds * 1000) / 1000;
