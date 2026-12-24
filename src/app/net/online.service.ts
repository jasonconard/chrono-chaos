import { Injectable, signal } from "@angular/core";
import { cleanName, randomCode } from "./code";
import { fitSet, loadLoadout, saveLoadout } from "../game/loadout";
import { WeaponSet, readSet } from "../sim/armory";
import { CASTS, CastId, drawCast } from "../sim/fighter";
import { MapId, drawMap, knownMap } from "../sim/maps";
import { SEATS, VERSION } from "./config";
import { GuestPlay } from "./guest-play";
import { HostPlay } from "./host-play";
import { iceServers } from "./ice";
import type { Link } from "./link";
import type { Party, Plan } from "./play";
import { RtcLink } from "./rtc-link";
import { Room, RoomError, RoomRefused } from "./signal";

type Trouble = RoomError | "link" | "version" | "left";

export type Lobby =
  | { readonly step: "idle"; readonly trouble: Trouble | null }
  | { readonly step: "connecting" }
  | {
      readonly step: "lobby";
      readonly code: string;
      readonly host: boolean;
      readonly players: readonly Seated[];
      readonly me: number;
      /** Choisie par l'hôte ; nul : au hasard */
      readonly map: MapId | null;
    }
  | { readonly step: "ready" };

/** Un joueur du salon */
export interface Seated {
  readonly name: string;
  /** Nul : au hasard */
  readonly cast: CastId | null;
  /** Sur l'écran de choix */
  readonly busy: boolean;
}

/** La liste reçue de l'hôte, si elle est utilisable */
export function readLobby(value: unknown): readonly Seated[] | null {
  if (!Array.isArray(value) || !value.length || value.length > SEATS) {
    return null;
  }
  return value.map((player: Partial<Seated> | null, i) => ({
    name: cleanName(player?.name, `Joueur ${i + 1}`),
    cast: knownCast(player?.cast),
    busy: player?.busy === true,
  }));
}

/** Les places : les joueurs d'abord, puis des bots pour finir à huit */
export function makePlan(
  players: readonly Player[],
  seed: number,
  set: WeaponSet,
  map: MapId | null,
): Plan {
  const taken = players.flatMap(({ cast }) => cast ?? []);
  const cast = drawCast(seed, Math.max(SEATS, players.length), taken);
  // (deux joueurs peuvent choisir le même personnage, pas un bot)
  const humans = players.map(({ name, cast: own }) => ({
    ...{ name, cast: own ?? cast.shift()! },
  }));
  const where = map ?? drawMap(seed);
  const arms = fitSet(set, where);
  return {
    seed,
    set: arms,
    map: where,
    humans,
    bots: cast.slice(0, SEATS - players.length),
  };
}

interface Player {
  readonly name: string;
  /** Nul : au hasard */
  readonly cast: CastId | null;
}

const knownCast = (value: unknown): CastId | null =>
  CASTS.find((cast) => cast === value) ?? null;

/** Le plan reçu de l'hôte, s'il est utilisable */
export function readPlan(value: unknown): Plan | null {
  const plan = value as Partial<Plan> | null;
  const known = (cast: unknown) => knownCast(cast) !== null;
  const set = readSet(plan?.set);
  const map = knownMap(plan?.map);
  const good =
    typeof plan?.seed === "number" &&
    Array.isArray(plan.humans) &&
    Array.isArray(plan.bots) &&
    plan.humans.length + plan.bots.length <= SEATS &&
    plan.humans.every((human) => known(human?.cast)) &&
    plan.bots.every(known);
  if (!good || !set || !map) {
    return null;
  }
  const { seed, humans, bots } = plan as Plan;
  return {
    ...{ seed, bots, set, map },
    humans: humans.map(({ name, cast }, i) => ({
      name: cleanName(name, `Joueur ${i + 1}`),
      cast,
    })),
  };
}

interface Guest {
  readonly id: string;
  readonly link: RtcLink;
  name: string | null;
  cast: CastId | null;
  busy: boolean;
}

/**
 * Le salon d'une partie en ligne : créer, rejoindre, lancer. Les liaisons vivent
 * ici, pour survivre au passage de l'écran du salon à celui du jeu.
 */
@Injectable({ providedIn: "root" })
export class OnlineService {
  readonly lobby = signal<Lobby>({ step: "idle", trouble: null });
  private party: Party | null = null;
  private room: Room | null = null;
  private guests: Guest[] = [];
  private host: RtcLink | null = null;
  private name = "";
  private code = "";
  /** Sur l'écran de choix : les autres le voient */
  private busy = false;
  /** Change à chaque essai : les réponses d'un essai abandonné ne comptent plus */
  private attempt = 0;

  async create(typed: string): Promise<void> {
    const attempt = this.begin();
    this.name = cleanName(typed, "Joueur 1");
    try {
      const servers = await iceServers();
      let room: Room | null = null;
      while (!room) {
        this.code = randomCode();
        room = await Room.open(this.code, "hote").catch((error: unknown) => {
          if (error instanceof RoomRefused && error.reason === "taken") {
            return null;
          }
          throw error;
        });
      }
      if (attempt !== this.attempt) {
        room.close();
        return;
      }
      this.room = room;
      room.onJoin = (id) => this.welcome(id, servers);
      room.onData = (from, data) =>
        this.guests.find(({ id }) => id === from)?.link.take(data);
      room.onClose = () => this.fail("network");
      this.show();
    } catch (error) {
      this.stop(attempt, error);
    }
  }

  async join(code: string, typed: string): Promise<void> {
    const attempt = this.begin();
    this.name = cleanName(typed, "Joueur");
    this.code = code;
    try {
      const servers = await iceServers();
      const room = await Room.open(code, "invite");
      if (attempt !== this.attempt) {
        room.close();
        return;
      }
      this.room = room;
      const link = new RtcLink(servers, true, (letter) => room.send(letter));
      this.host = link;
      room.onData = (_, data) => link.take(data);
      await link.ready();
      if (attempt !== this.attempt) {
        return;
      }
      room.close();
      this.room = null;
      link.listen(
        (message) => this.hearHost(link, message),
        () => this.fail("left"),
      );
      link.send(true, ["hello", VERSION, this.name, loadLoadout().cast]);
    } catch (error) {
      this.stop(attempt, error);
    }
  }

  /** L'hôte lance la partie avec ceux qui sont là */
  start(): void {
    const present = this.guests.filter(({ name }) => name !== null);
    const { cast, set, map } = loadLoadout();
    const players = [
      { name: this.name, cast },
      ...present.map((guest) => ({ name: guest.name!, cast: guest.cast })),
    ];
    const plan = makePlan(players, Math.floor(Math.random() * 1e9), set, map);
    this.guests
      .filter((guest) => !present.includes(guest))
      .forEach(({ link }) => link.close());
    const seats = present.map(({ link }, i) => {
      link.listen(null);
      link.send(true, ["start", plan, i + 1]);
      return { seat: i + 1, link };
    });
    this.closeRoom();
    this.guests = [];
    this.launch({
      ...{ plan, me: 0, host: true },
      join: (world) => new HostPlay(world, seats),
    });
  }

  /** Le joueur ouvre ou quitte l'écran de choix pendant que le salon attend */
  choose(busy: boolean): void {
    if (this.lobby().step !== "lobby") {
      return;
    }
    this.busy = busy;
    if (this.host) {
      this.host.send(true, ["choose", loadLoadout().cast, busy]);
    } else {
      this.show();
    }
  }

  /** L'hôte change de carte ; les invités le voient aussitôt */
  pickMap(map: MapId | null): void {
    saveLoadout({ ...loadLoadout(), map });
    const lobby = this.lobby();
    if (lobby.step === "lobby" && lobby.host) {
      this.show();
    }
  }

  leave(): void {
    this.attempt++;
    this.reset();
    this.lobby.set({ step: "idle", trouble: null });
  }

  /** La partie prête, une seule fois */
  take(): Party | null {
    const { party } = this;
    this.party = null;
    this.lobby.set({ step: "idle", trouble: null });
    return party;
  }

  private begin(): number {
    this.leave();
    this.busy = false;
    this.lobby.set({ step: "connecting" });
    return this.attempt;
  }

  private welcome(id: string, servers: RTCIceServer[]): void {
    const link = new RtcLink(servers, false, (letter) =>
      this.room?.send(letter, id),
    );
    const guest: Guest = { id, link, name: null, cast: null, busy: false };
    this.guests.push(guest);
    link.ready().catch(() => undefined);
    link.listen(
      ([type, version, name, cast]) => {
        if (type === "choose" && guest.name !== null) {
          guest.cast = knownCast(version);
          guest.busy = name === true;
          this.show();
          return;
        }
        if (type !== "hello") {
          return;
        }
        if (version !== VERSION) {
          link.send(true, ["version"]);
          return;
        }
        const seat = this.guests.indexOf(guest) + 2;
        guest.name = cleanName(name, `Joueur ${seat}`);
        guest.cast = knownCast(cast);
        this.show();
      },
      () => {
        this.guests = this.guests.filter((other) => other !== guest);
        this.show();
      },
    );
  }

  private hearHost(link: Link, message: readonly unknown[]): void {
    const [type, a, b, c] = message;
    const players = type === "lobby" ? readLobby(a) : null;
    if (players && typeof b === "number") {
      const { code } = this;
      const map = knownMap(c);
      const mine = { host: false, me: b, map };
      this.lobby.set({ step: "lobby", code, players, ...mine });
    } else if (type === "version") {
      this.fail("version");
    } else if (type === "start" && typeof b === "number") {
      const plan = readPlan(a);
      if (!plan?.humans[b]) {
        this.fail("version");
        return;
      }
      link.listen(null);
      this.host = null;
      this.launch({
        ...{ plan, me: b, host: false },
        join: (world) => new GuestPlay(world, link),
      });
    }
  }

  /** Montre qui est là, ici et chez les invités */
  private show(): void {
    const present = this.guests.filter(({ name }) => name !== null);
    const { name, busy } = this;
    const { cast, map } = loadLoadout();
    const players: Seated[] = [
      { name, busy, cast },
      ...present.map((guest) => ({
        ...{ name: guest.name!, cast: guest.cast, busy: guest.busy },
      })),
    ];
    present.forEach(({ link }, i) =>
      link.send(true, ["lobby", players, i + 1, map]),
    );
    const { code } = this;
    const mine = { host: true, me: 0, map };
    this.lobby.set({ step: "lobby", code, players, ...mine });
  }

  private launch(party: Party): void {
    this.party = party;
    this.lobby.set({ step: "ready" });
  }

  private stop(attempt: number, error: unknown): void {
    if (attempt === this.attempt) {
      this.fail(error instanceof RoomRefused ? error.reason : "link");
    }
  }

  private fail(trouble: Trouble): void {
    this.attempt++;
    this.reset();
    this.lobby.set({ step: "idle", trouble });
  }

  private reset(): void {
    this.closeRoom();
    const { guests, host } = this;
    this.guests = [];
    this.host = this.party = null;
    for (const link of [...guests.map((guest) => guest.link), host]) {
      link?.listen(null);
      link?.close();
    }
  }

  private closeRoom(): void {
    this.room?.close();
    this.room = null;
  }
}
