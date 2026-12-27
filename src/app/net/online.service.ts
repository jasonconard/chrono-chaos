import { Injectable, computed, inject, signal } from "@angular/core";
import { cleanName, randomCode } from "./code";
import { allows, eraOf, lackOf } from "../game/craft-modes";
import { Creation, loadCreations } from "../game/creations";
import { faceOf, forgetFaces, keepFace } from "../game/faces";
import { loadLoadout } from "../game/loadout";
import { SHELF } from "../game/map-shelf";
import { loadRules, onlineRules } from "../game/match-rules";
import { myName } from "../game/my-name";
import type { Parcel } from "../game/parcel";
import { loadProfile, titleOf } from "../game/profile";
import { fitTroop } from "../game/troops";
import { type FeatId, knownFeat } from "../sim/feats";
import type { Camp } from "../sim/fighter";
import { carried } from "../sim/handicap";
import { VERSION } from "./config";
import { type Crate, crateOf, fits } from "./crate";
import { Face, FaceMail } from "./face-mail";
import { GuestPlay } from "./guest-play";
import { HostPlay } from "./host-play";
import type { Link } from "./link";
import { MapBox, MapMail } from "./map-mail";
import {
  Choice,
  Seated,
  Setup,
  Table,
  choiceOf,
  madeOf,
  makePlan,
  readCamp,
  readChoice,
  readLobby,
  readPlan,
  readTable,
  tableOf,
  titled,
} from "./plan";
import type { Party } from "./play";
import { type RoomError, RoomRefused } from "./signal";
import { type Call, type Meeting, WIRES } from "./wires";

type Trouble = RoomError | "link" | "version" | "left" | "map";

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
  readonly link: Call;
  readonly mail: FaceMail;
  readonly maps: MapMail;
  name: string | null;
  choice: Choice;
  busy: boolean;
  camp: Camp;
  title: FeatId | null;
}

const myTitle = () => titleOf(loadProfile());

/** Le personnage que ce joueur apporte, et son handicap */
function myCast(): { choice: Choice; own?: Creation } {
  const { cast, made, handicap } = loadLoadout();
  const own = loadCreations().find(({ id }) => id === made);
  return { choice: { ...choiceOf(cast, own), ...carried(handicap) }, own };
}

/**
 * La partie préparée sur cet appareil, et les portraits de ses bots créés ; `crate` : sa
 * carte à elle, jouée à la place d'une officielle
 */
function mySetup(
  crate: Crate | null,
): Setup & { readonly portraits: readonly Creation[] } {
  const { set, map: official, troop } = loadLoadout();
  const map = crate ? eraOf(crate.parcel.plan) : official;
  const craft = crate && {
    ...{ stamp: crate.stamp, name: crate.parcel.plan.name },
    by: crate.parcel.by,
  };
  const members = fitTroop(troop, map)?.members ?? [];
  const portraits = loadCreations().filter(({ id }) => members.includes(id));
  const creations = portraits.map(madeOf);
  const rules = loadRules();
  return { set, map, craft, troop, rules, creations, portraits };
}

/** Une carte créée, relue et prête à être montrée */
type Arrived = Pick<Crate, "stamp" | "parcel">;

/**
 * Le salon d'une partie en ligne : créer, rejoindre, lancer. Les liaisons vivent
 * ici, pour survivre au passage de l'écran du salon à celui du jeu.
 */
@Injectable({ providedIn: "root" })
export class OnlineService {
  readonly lobby = signal<Lobby>({ step: "idle", trouble: null });
  private readonly arrived = signal<Arrived | null>(null);
  /** La carte créée où l'on va jouer ; nulle tant qu'elle n'est pas arrivée */
  readonly parcel = computed<Parcel | null>(() => {
    const [lobby, arrived] = [this.lobby(), this.arrived()];
    const stamp = lobby.step === "lobby" && lobby.table.craft?.stamp;
    return arrived && arrived.stamp === stamp ? arrived.parcel : null;
  });
  private readonly shelf = inject(SHELF);
  private readonly wires = inject(WIRES);
  private party: Party | null = null;
  private room: Meeting | null = null;
  private guests: Guest[] = [];
  private host: Call | null = null;
  /** La carte créée de l'hôte, emballée ; nulle sur une officielle */
  private crate: Crate | null = null;
  private crates = 0;
  /** L'hôte emballe sa carte : le lancement l'attend */
  private packing: Promise<void> = Promise.resolve();
  /** Chez un invité, la carte qui arrive */
  private box = new MapBox();
  /** Les portraits envoyés à l'hôte */
  private mail: FaceMail | null = null;
  private name = "";
  private code = "";
  /** Sur l'écran de choix : les autres le voient */
  private busy = false;
  private camp: Camp = 0;
  /** Change à chaque essai : les réponses d'un essai abandonné ne comptent plus */
  private attempt = 0;

  async create(typed: string): Promise<void> {
    const attempt = this.begin();
    this.name = cleanName(typed, "Joueur 1");
    const packing = this.prepare();
    try {
      const servers = await this.wires.servers();
      let room: Meeting | null = null;
      while (!room) {
        this.code = randomCode();
        room = await this.wires
          .meet(this.code, "hote")
          .catch((error: unknown) => {
            if (error instanceof RoomRefused && error.reason === "taken") {
              return null;
            }
            throw error;
          });
      }
      await packing;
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
      const servers = await this.wires.servers();
      const room = await this.wires.meet(code, "invite");
      if (attempt !== this.attempt) {
        room.close();
        return;
      }
      this.room = room;
      const link = this.wires.call(servers, true, (letter) =>
        room.send(letter),
      );
      this.host = link;
      room.onData = (_, data) => link.take(data);
      await link.ready();
      if (attempt !== this.attempt) {
        return;
      }
      room.close();
      this.room = null;
      link.listen(
        (message) => void this.hearHost(link, message),
        () => this.fail("left"),
      );
      const { choice, own } = myCast();
      const { cast, made, handicap } = choice;
      link.send(true, [
        ...["hello", VERSION, this.name, cast, made, handicap],
        myTitle(),
      ]);
      this.mail = new FaceMail(link);
      this.mail.send(own ? [own] : []);
    } catch (error) {
      this.stop(attempt, error);
    }
  }

  /** L'hôte lance la partie avec ceux qui sont là */
  async start(): Promise<void> {
    const { attempt } = this;
    // (choisie à l'instant, sa carte n'est peut-être pas encore prête)
    await this.packing;
    const present = this.guests.filter(({ name }) => name !== null);
    // (salon quitté, ou partie déjà lancée par un premier appui)
    if (attempt !== this.attempt || !present.length) {
      return;
    }
    const { crate } = this;
    const { choice } = myCast();
    const players = [
      { name: this.name, camp: this.camp, ...choice },
      ...present.map(({ name, camp, choice }) => ({
        ...{ name: name!, camp, ...choice },
      })),
    ];
    const seed = Math.floor(Math.random() * 1e9);
    const plan = makePlan(players, seed, mySetup(crate));
    this.guests
      .filter((guest) => !present.includes(guest))
      .forEach(({ link }) => link.close());
    const seats = present.map(({ link, maps }, i) => {
      link.listen(null);
      if (crate) {
        maps.send(crate.stamp, crate.parts);
      }
      link.send(true, ["start", plan, i + 1]);
      return { seat: i + 1, link };
    });
    this.closeRoom();
    this.guests = [];
    this.launch({
      ...{ plan, me: 0, host: true, parcel: crate?.parcel ?? null },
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
      const { cast, made, handicap } = choice;
      this.host.send(true, [
        ...["choose", cast, busy, made, handicap],
        myTitle(),
      ]);
      this.mail?.send(own ? [own] : []);
    } else {
      void this.prepare();
    }
  }

  /** Le joueur change de camp */
  side(camp: Camp): void {
    if (this.lobby().step !== "lobby") {
      return;
    }
    this.camp = camp;
    if (this.host) {
      this.host.send(true, ["side", camp]);
    } else {
      this.show();
    }
  }

  /** La carte de l'hôte a pu changer dans l'éditeur, ou disparaître */
  refresh(): void {
    const lobby = this.lobby();
    if (lobby.step === "lobby" && lobby.host) {
      void this.prepare();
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

  /** Emballe la carte choisie, puis la montre à tous ; une demande après l'autre */
  private prepare(): Promise<void> {
    const { attempt } = this;
    this.packing = this.packing.then(async () => {
      const crate = await this.pack();
      if (attempt === this.attempt) {
        this.crate = crate;
        this.arrived.set(crate);
        if (this.lobby().step === "lobby") {
          this.show();
        }
      }
    });
    return this.packing;
  }

  /** Nulle sur une carte officielle, ou si la sienne n'est plus là */
  private async pack(): Promise<Crate | null> {
    const { mine } = loadLoadout();
    const map = mine === null ? null : await this.shelf.find(mine);
    if (!allows(map, onlineRules(loadRules()).mode)) {
      return null;
    }
    const [old, me] = [this.crate, myName()];
    try {
      return old && fits(old, map, me)
        ? old
        : await crateOf(map, me, ++this.crates);
    } catch (error) {
      console.warn(error);
      return null;
    }
  }

  private begin(): number {
    this.leave();
    forgetFaces();
    this.arrived.set(null);
    this.box = new MapBox();
    this.busy = false;
    this.camp = 0;
    this.lobby.set({ step: "connecting" });
    return this.attempt;
  }

  private welcome(id: string, servers: RTCIceServer[]): void {
    const link = this.wires.call(servers, false, (letter) =>
      this.room?.send(letter, id),
    );
    const guest: Guest = {
      ...{ id, link, mail: new FaceMail(link), maps: new MapMail(link) },
      ...{ name: null, choice: choiceOf(null, null), busy: false },
      ...{ camp: 0, title: null },
    };
    this.guests.push(guest);
    link.ready().catch(() => undefined);
    link.listen(
      (message) => {
        const [type, version, name, cast, made, handicap, title] = message;
        if (type === "choose" && guest.name !== null) {
          const [, body, busy, look, limit, title] = message;
          guest.choice = readChoice(body, look, limit);
          guest.busy = busy === true;
          guest.title = knownFeat(title);
          this.show();
          return;
        }
        if (type === "side" && guest.name !== null) {
          guest.camp = readCamp(version);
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
        guest.choice = readChoice(cast, made, handicap);
        guest.title = knownFeat(title);
        this.show();
      },
      () => {
        this.guests = this.guests.filter((other) => other !== guest);
        this.show();
      },
    );
  }

  private async hearHost(
    link: Link,
    message: readonly unknown[],
  ): Promise<void> {
    const [type, a, b, c] = message;
    const { attempt, box } = this;
    const players = type === "lobby" ? readLobby(a) : null;
    if (players && typeof b === "number") {
      const { code } = this;
      const mine = { host: false, me: b, table: readTable(c) };
      this.lobby.set({ step: "lobby", code, players, ...mine });
    } else if (type === "face") {
      keepFace(a, b);
    } else if (type === "map") {
      const parcel = await box.take(message);
      if (parcel && attempt === this.attempt) {
        this.arrived.set({ stamp: a as number, parcel });
      }
    } else if (type === "version") {
      this.fail("version");
    } else if (type === "start" && typeof b === "number") {
      const plan = readPlan(a);
      if (!plan?.humans[b]) {
        this.fail("version");
        return;
      }
      // (la suite attend que la carte soit relue, puis que la partie écoute)
      link.listen(null);
      const { craft } = plan;
      const parcel = craft === null ? null : await box.find(craft);
      if (attempt !== this.attempt) {
        return;
      }
      if (craft !== null && (!parcel || lackOf(parcel.plan, plan.rules.mode))) {
        this.fail("map");
        return;
      }
      this.host = null;
      this.launch({
        ...{ plan, me: b, host: false, parcel },
        join: (world) => new GuestPlay(world, link),
      });
    }
  }

  /** Montre qui est là, ici et chez les invités */
  private show(): void {
    const present = this.guests.filter(({ name }) => name !== null);
    const { name, busy, camp } = this;
    const { choice, own } = myCast();
    const { crate } = this;
    const { portraits, ...setup } = mySetup(crate);
    const table = tableOf(setup);
    const players: Seated[] = [
      { name, busy, camp, ...choice, ...titled(myTitle()) },
      ...present.map(({ name, busy, camp, choice, title }) => ({
        ...{ name: name!, busy, camp, ...choice, ...titled(title) },
      })),
    ];
    const faces: Face[] = [
      ...(own ? [own] : []),
      ...portraits.filter(({ id }) => id !== own?.id),
      ...present.flatMap(({ choice: { made } }) =>
        made ? { id: made.id, portrait: faceOf(made.id) } : [],
      ),
    ];
    present.forEach(({ link, mail, maps, choice }, i) => {
      link.send(true, ["lobby", players, i + 1, table]);
      mail.send(faces.filter(({ id }) => id !== choice.made?.id));
      if (crate) {
        maps.send(crate.stamp, crate.parts);
      }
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
