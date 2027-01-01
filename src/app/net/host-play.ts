import { claimFall } from "../sim/falls";
import type { Dart } from "../sim/arrows";
import { BOOST, has } from "../sim/boosts";
import { createBrain } from "../sim/bot";
import { setDoor } from "../sim/doors";
import { stick } from "../sim/wards";
import { Award, packAwards } from "../sim/feats";
import { FIGHT, Fighter } from "../sim/fighter";
import { claimTouch } from "../sim/quests";
import { createRng } from "../sim/rng";
import { claimSeat } from "../sim/wire-life";
import { claimWork } from "../sim/wire-works";
import {
  Pose,
  applyPose,
  claimShot,
  claimStrike,
  isPose,
  hold,
  launch,
  packEvent,
  packPose,
} from "../sim/wire";
import { packState } from "../sim/wire-modes";
import {
  PlayerInput,
  World,
  WorldEvent,
  restart,
  stepWorld,
} from "../sim/world";
import { WeaponDef, flightOf, pullOf, refill, spend } from "../sim/weapon";
import type { Link, LinkInfo } from "./link";
import { EVERY, Emit, Play, PlayState } from "./play";
import { Timeline } from "./timeline";

/** Attente des autres au chargement, puis silence toléré (s) */
const PATIENCE = 25;
const SILENCE = 15;
/** Flèches en vol suivies à la fois, par joueur */
const QUIVER = 8;
/** D'où un invité peut manœuvrer une porte, retard compris (m) */
const REACH = 3;
/** Ce qu'un invité annonce */
const WORKS = new Set<unknown>(["switch", "leaf", "warp", "fling"]);
const CLAIMS = new Set<unknown>([
  ...[
    "shot",
    "fell",
    "reload",
    "click",
    "seat",
    "loose",
    "strike",
    "door",
    "touch",
    "seal",
  ],
  ...WORKS,
]);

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
  /** Ses flèches en vol, telles qu'annoncées à leur départ */
  readonly quiver: Map<number, Dart>;
  /** Compte ses réapparitions : ses positions d'avant ne comptent plus */
  life: number;
  /** Temps avant de pouvoir tirer de nouveau (s), pour chaque arme portée */
  readonly waits: Map<WeaponDef, number>;
}

/** Temps pour charger à fond l'arme, avant le coup (s) ; viser n'est pas obligatoire */
const pullTime = (def: WeaponDef): number =>
  def.steady ? 0 : (pullOf(def)?.time ?? 0);

/** L'arme qu'il a en main peut-elle déjà resservir, chargée à cette force ? */
function ready(
  { fighter: { weapon }, waits }: Guest,
  power: unknown = 0,
): boolean {
  const { def } = weapon;
  const pull = pullTime(def);
  const force = typeof power === "number" ? Math.min(1, power) : 0;
  return (waits.get(def) ?? -pull) + pull * force * 0.9 < def.interval;
}

function busy({ fighter: { weapon }, waits }: Guest, seconds: number): void {
  const { def } = weapon;
  waits.set(def, Math.max(0, waits.get(def) ?? 0) + seconds * 0.9);
}

/** L'hôte : il calcule la partie et la raconte aux autres */
export class HostPlay implements Play {
  readonly host = true;
  state: PlayState = "waiting";
  say: (text: string) => void = () => undefined;
  onAgain: () => void = () => undefined;
  onHonour: Play["onHonour"] = () => undefined;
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
      quiver: new Map<number, Dart>(),
      ...{ life: 0, waits: new Map<WeaponDef, number>() },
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
      this.send(false, [
        "s",
        stamp(this.time),
        stamp(match?.played ?? 0),
        poses,
        packState(this.world),
      ]);
    }
  }

  again(): void {
    restart(this.world);
    for (const guest of this.guests) {
      this.renew(guest);
    }
    this.send(true, ["again"]);
    const { escort, fighters } = this.world;
    if (escort) {
      // (le sort a changé les rôles et les places : chaque appareil a tiré les siens)
      fighters.forEach((who) => this.tell({ type: "respawn", who }));
      const who = escort.vips[escort.camp];
      this.tell({ type: "round", step: "ready", who });
    }
    this.onAgain();
  }

  honour(awards: readonly Award[]): void {
    this.send(true, ["feats", packAwards(awards)]);
  }

  /** Avant la fin (s) ; 0 : finie ; nul : sans limite de temps */
  get left(): number | null {
    const { match } = this.world;
    return match?.over
      ? 0
      : match && Number.isFinite(match.left)
        ? Math.max(1, Math.ceil(match.left))
        : null;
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
    // (sous zéro : du temps déjà passé à charger le prochain coup)
    guest.waits.forEach((wait, def) =>
      guest.waits.set(def, Math.max(-pullTime(def), wait - dt)),
    );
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
        // (son chargeur, compté ici pour savoir ce qu'il peut ramasser)
        refill(fighter.weapon);
        emit({ type: "reload", by: fighter });
      } else if (claim[0] === "seat") {
        this.seat(guest, claim[1], emit);
      } else if (claim[0] === "click") {
        emit({ type: "click", by: fighter });
      } else if (claim[0] === "door") {
        this.door(guest, claim, emit);
      } else if (claim[0] === "seal") {
        this.seal(guest, claim[1], emit);
      } else if (WORKS.has(claim[0])) {
        const event = claimWork(this.world, fighter, claim, emit);
        if (event) {
          const wire = packEvent(this.world, event);
          guest.link.send(true, ["e", stamp(this.time), wire]);
        }
      } else if (claim[0] === "fell") {
        claimFall(this.world, fighter, claim[1], emit);
      } else if (claim[0] === "touch") {
        claimTouch(this.world, fighter, claim[1], emit);
      } else if (claim[0] === "strike") {
        this.strike(guest, claim, emit);
      } else if (claim[0] === "loose") {
        this.loose(guest, claim[1], emit);
      } else if (hold(fighter, claim[2]) && ready(guest, claim[3])) {
        // (un peu de marge : deux tirs peuvent arriver ensemble)
        const { interval } = fighter.weapon.def;
        claimShot(this.world, fighter, claim[1], claim[3], emit);
        busy(guest, interval / (has(fighter, "rapid") ? BOOST.rapid : 1));
        fighter.noise = 0;
        spend(fighter.weapon);
      }
    }
  }

  /** Refusée, il doit se relever : quelqu'un d'autre tient la place */
  private seat({ fighter, link }: Guest, on: unknown, emit: Emit): void {
    if (claimSeat(this.world, fighter, on)) {
      emit({ type: "seat", who: fighter, on: on === true });
    } else if (on === true) {
      link.send(true, ["e", stamp(this.time), ["seat", fighter.id, 0]]);
    }
  }

  /** Refusée ici (quelqu'un est dans le passage) : on lui rend la porte telle qu'elle est */
  private door(
    { fighter, link }: Guest,
    [, at, open]: readonly unknown[],
    emit: Emit,
  ): void {
    const door = typeof at === "number" ? this.world.doors[at] : undefined;
    if (!door || typeof at !== "number") {
      return;
    }
    const { x, y, z } = fighter.body;
    const near = Math.hypot(x - door.x, y - door.y, z - door.z) < REACH;
    const by = fighter;
    if (
      !fighter.alive ||
      !near ||
      !setDoor(this.world, at, open === true, by, emit)
    ) {
      const wire = packEvent(this.world, {
        type: "door",
        by,
        at,
        open: door.open,
      });
      link.send(true, ["e", stamp(this.time), wire]);
    }
  }

  /** Refusé, lui seul l'apprend */
  private seal({ fighter, link }: Guest, at: unknown, emit: Emit): void {
    const spot = typeof at === "number" ? this.world.wards?.spots[at] : null;
    const { x, y, z } = fighter.body;
    if (
      !spot ||
      !fighter.alive ||
      Math.hypot(x - spot.x, y - spot.y, z - spot.z) > REACH
    ) {
      return;
    }
    stick(this.world, at as number, fighter, (event) => {
      if (event.type === "refuse") {
        const wire = packEvent(this.world, event);
        link.send(true, ["e", stamp(this.time), wire]);
      } else {
        emit(event);
      }
    });
  }

  private loose(guest: Guest, value: unknown, emit: Emit): void {
    const { fighter, quiver } = guest;
    if (!Array.isArray(value)) {
      return;
    }
    hold(fighter, value[0]);
    const { def } = fighter.weapon;
    if (!fighter.alive || !flightOf(def, 1) || !ready(guest, value[2])) {
      return;
    }
    const dart = launch(this.world, fighter, value, emit);
    if (dart) {
      const { interval, reload, magazine } = def;
      const quick = has(fighter, "rapid");
      const rest = magazine === 1 ? reload / (quick ? BOOST.reload : 1) : 0;
      fighter.noise = 0;
      busy(guest, interval / (quick ? BOOST.rapid : 1) + rest);
      spend(fighter.weapon);
      quiver.set(dart.id, dart);
      const [oldest] = quiver.keys();
      if (quiver.size > QUIVER && oldest !== undefined) {
        quiver.delete(oldest);
      }
    }
  }

  /** Une flèche ne compte qu'une fois, avec la force annoncée à son départ */
  private strike(
    { fighter, quiver }: Guest,
    [, id, hit]: readonly unknown[],
    emit: Emit,
  ): void {
    const dart = typeof id === "number" ? quiver.get(id) : undefined;
    if (dart) {
      quiver.delete(dart.id);
      claimStrike(this.world, fighter, dart, hit, emit);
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
    } else if (CLAIMS.has(type) && this.state === "on") {
      guest.claims.push(message);
    }
  }

  private tell(event: WorldEvent): void {
    const wire = packEvent(this.world, event);
    if (!wire) {
      return;
    }
    // (ni le lustre, ni le piège, ni une mine ne tombent chez personne sans l'hôte)
    // (et une porte finit comme l'hôte l'a laissée, même poussée à deux)
    const told = [
      ...["hurt", "snap", "mine", "boom", "plunge", "door", "shatter"],
      ...[
        "growl",
        "engine",
        "spring",
        "free",
        "switch",
        "infect",
        "claw",
        "seal",
      ],
    ];
    const mine = "by" in event && !told.includes(event.type);
    for (const guest of this.guests) {
      if (event.type === "respawn" && event.who === guest.fighter) {
        this.renew(guest);
      }
      // (il s'est déjà téléporté de lui-même)
      const own =
        ["warp", "fling", "seat"].includes(event.type) &&
        "who" in event &&
        event.who === guest.fighter;
      // (il a déjà vu et entendu ses propres tirs)
      if (!own && (!mine || ("by" in event && event.by !== guest.fighter))) {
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
    fighter.handicap = null;
    fighter.human = fighter.remote = false;
    fighter.weapon.reloading = fighter.weapon.drawn = 0;
    this.send(true, ["left", fighter.id]);
  }

  private send(sure: boolean, message: readonly unknown[]): void {
    for (const { link } of this.guests) {
      link.send(sure, message);
    }
  }
}

const stamp = (seconds: number) => Math.round(seconds * 1000) / 1000;
