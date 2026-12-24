import { Injectable, signal } from "@angular/core";
import { cleanName, randomCode } from "./code";
import { Creation, loadCreations } from "../game/creations";
import { faceOf, forgetFaces, keepFace } from "../game/faces";
import { loadLoadout } from "../game/loadout";
import { loadRules } from "../game/match-rules";
import { fitTroop } from "../game/troops";
import { VERSION } from "./config";
import { Face, FaceMail } from "./face-mail";
import { GuestPlay } from "./guest-play";
import { HostPlay } from "./host-play";
import { iceServers } from "./ice";
import type { Link } from "./link";
import {
  Choice,
  Seated,
  Setup,
  Table,
  choiceOf,
  madeOf,
  makePlan,
  readChoice,
  readLobby,
  readPlan,
  readTable,
  tableOf,
} from "./plan";
import type { Party } from "./play";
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
      /** La partie que l'hôte prépare */
      readonly table: Table;
    }
  | { readonly step: "ready" };

interface Guest {
  readonly id: string;
  readonly link: RtcLink;
  readonly mail: FaceMail;
  name: string | null;
  choice: Choice;
  busy: boolean;
}

/** Le personnage que ce joueur apporte */
function myCast(): { choice: Choice; own?: Creation } {
  const { cast, made } = loadLoadout();
  const own = loadCreations().find(({ id }) => id === made);
  return { choice: choiceOf(cast, own), own };
}

/** La partie préparée sur cet appareil, et les portraits de ses bots créés */
function mySetup(): Setup & { readonly portraits: readonly Creation[] } {
  const { set, map, troop } = loadLoadout();
  const members = fitTroop(troop, map)?.members ?? [];
  const portraits = loadCreations().filter(({ id }) => members.includes(id));
  const creations = portraits.map(madeOf);
  return { set, map, troop, rules: loadRules(), creations, portraits };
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
  /** Les portraits envoyés à l'hôte */
  private mail: FaceMail | null = null;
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
      const { choice, own } = myCast();
      const { cast, made } = choice;
      link.send(true, ["hello", VERSION, this.name, cast, made]);
      this.mail = new FaceMail(link);
      this.mail.send(own ? [own] : []);
    } catch (error) {
      this.stop(attempt, error);
    }
  }

  /** L'hôte lance la partie avec ceux qui sont là */
  start(): void {
    const present = this.guests.filter(({ name }) => name !== null);
    const { choice } = myCast();
    const players = [
      { name: this.name, ...choice },
      ...present.map(({ name, choice }) => ({ name: name!, ...choice })),
    ];
    const seed = Math.floor(Math.random() * 1e9);
    const plan = makePlan(players, seed, mySetup());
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
      const { choice, own } = myCast();
      this.host.send(true, ["choose", choice.cast, busy, choice.made]);
      this.mail?.send(own ? [own] : []);
    } else {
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
    forgetFaces();
    this.busy = false;
    this.lobby.set({ step: "connecting" });
    return this.attempt;
  }

  private welcome(id: string, servers: RTCIceServer[]): void {
    const link = new RtcLink(servers, false, (letter) =>
      this.room?.send(letter, id),
    );
    const guest: Guest = {
      ...{ id, link, mail: new FaceMail(link) },
      ...{ name: null, choice: choiceOf(null, null), busy: false },
    };
    this.guests.push(guest);
    link.ready().catch(() => undefined);
    link.listen(
      (message) => {
        const [type, version, name, cast, made] = message;
        if (type === "choose" && guest.name !== null) {
          const [, body, busy, look] = message;
          guest.choice = readChoice(body, look);
          guest.busy = busy === true;
          this.show();
          return;
        }
        if (type === "face") {
          // (seulement le portrait du personnage qu'il joue)
          const [, id, portrait] = message;
          if (guest.choice.made?.id === id && keepFace(id, portrait)) {
            this.show();
          }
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
        guest.choice = readChoice(cast, made);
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
      const mine = { host: false, me: b, table: readTable(c) };
      this.lobby.set({ step: "lobby", code, players, ...mine });
    } else if (type === "face") {
      keepFace(a, b);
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
    const { choice, own } = myCast();
    const { portraits, ...setup } = mySetup();
    const table = tableOf(setup);
    const players: Seated[] = [
      { name, busy, ...choice },
      ...present.map(({ name, busy, choice }) => ({
        ...{ name: name!, busy, ...choice },
      })),
    ];
    const faces: Face[] = [
      ...(own ? [own] : []),
      ...portraits.filter(({ id }) => id !== own?.id),
      ...present.flatMap(({ choice: { made } }) =>
        made ? { id: made.id, portrait: faceOf(made.id) } : [],
      ),
    ];
    present.forEach(({ link, mail, choice }, i) => {
      link.send(true, ["lobby", players, i + 1, table]);
      mail.send(faces.filter(({ id }) => id !== choice.made?.id));
    });
    const { code } = this;
    const mine = { host: true, me: 0, table };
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
    this.host = this.party = this.mail = null;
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
