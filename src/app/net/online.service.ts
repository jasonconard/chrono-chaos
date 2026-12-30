import { Injectable, computed, inject, signal } from "@angular/core";
import { NavigationEnd, Router } from "@angular/router";
import { cleanName, randomCode } from "./code";
import { allows, eraOf, lackOf } from "../game/craft-modes";
import { Creation, loadCreations } from "../game/creations";
import { faceOf, forgetFaces, keepFace } from "../game/faces";
import { loadLoadout, saveLoadout } from "../game/loadout";
import { SHELF } from "../game/map-shelf";
import { loadRules, onlineRules, saveRules } from "../game/match-rules";
import { myName } from "../game/my-name";
import type { Parcel } from "../game/parcel";
import { loadProfile, titleOf } from "../game/profile";
import { fitTroop } from "../game/troops";
import { type Wish, adopted, readWish, sameWish } from "../game/wish";
import { type FeatId, knownFeat } from "../sim/feats";
import type { Camp } from "../sim/fighter";
import { carried } from "../sim/handicap";
import { PLAYERS, VERSION } from "./config";
import { type Crate, crateOf, fits } from "./crate";
import { Face, FaceMail } from "./face-mail";
import { GuestPlay } from "./guest-play";
import { HostPlay } from "./host-play";
import type { Link } from "./link";
import { MapBox, MapMail, isStamp } from "./map-mail";
import { MatchLink } from "./match-link";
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
  wished,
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
    };

interface Guest {
  readonly id: string;
  /** Son appareil : on le reconnaît quand il revient ; vide tant qu'il n'a rien dit */
  device: string;
  readonly link: Call;
  readonly mail: FaceMail;
  readonly maps: MapMail;
  name: string | null;
  choice: Choice;
  busy: boolean;
  camp: Camp;
  title: FeatId | null;
  wish: Wish | null;
  /** Sa voie dans la partie en cours ; nulle ou fermée : il est au salon */
  match: MatchLink | null;
}

const isPlaying = ({ match }: Guest) => match !== null && !match.closed;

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

/** Celui qui attend au salon voit le temps qui reste, à ce rythme (ms) */
const TICK = 1000;
/** Le serveur des codes ne répond plus : on réessaie après, puis de moins en moins (ms) */
const [RETRY, SLOWEST] = [3000, 30_000];

/**
 * Le groupe en ligne : créer, rejoindre, lancer une partie, puis une autre. Les liaisons
 * lui appartiennent jusqu'à ce qu'on le quitte ; une partie les emprunte
 * (net/match-link.ts), et le salon est toujours là quand elle finit.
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
  private readonly party = signal<Party | null>(null);
  /** Une partie attend qu'on l'ouvre (`take`) */
  readonly ready = computed(() => this.party() !== null);
  /** Le numéro de la dernière partie lancée, et celui de la partie que l'hôte joue */
  private no = 0;
  private playing = 0;
  private play: HostPlay | null = null;
  private pulse: ReturnType<typeof setInterval> | undefined;
  /**
   * Au salon, le temps qui reste à la partie des autres (s) ; 0 : ils en sont aux scores ;
   * nul : aucune partie, ou sans limite de temps
   */
  readonly remaining = signal<number | null>(null);
  /** Combien d'invités y sont entrés */
  private seated = 0;
  /** Chez un invité, sa voie dans la partie en cours */
  private match: MatchLink | null = null;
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
  /** On le reconnaît quand il revient après une coupure ; la page rechargée en change */
  private readonly device = Math.floor(
    Math.random() * Number.MAX_SAFE_INTEGER,
  ).toString(36);

  constructor() {
    // (page fermée : les autres le savent tout de suite)
    window.addEventListener("pagehide", () => this.leave());
    inject(Router).events.subscribe((event) => {
      const home =
        event instanceof NavigationEnd &&
        /^\/?([?#]|$)/.test(event.urlAfterRedirects);
      if (home && this.lobby().step !== "idle") {
        this.leave();
      }
    });
  }

  async create(typed: string): Promise<void> {
    const attempt = this.begin();
    this.name = cleanName(typed, "Joueur 1");
    const packing = this.prepare();
    try {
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
      this.hold(room);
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
        ...[myTitle(), this.device],
      ]);
      this.mail = new FaceMail(link);
      this.mail.send(own ? [own] : []);
    } catch (error) {
      this.stop(attempt, error);
    }
  }

  /** L'hôte lance une partie avec tous ceux qui sont là */
  async start(): Promise<void> {
    const { attempt } = this;
    // (choisie à l'instant, sa carte n'est peut-être pas encore prête)
    await this.packing;
    const present = this.guests.filter(({ name }) => name !== null);
    // (groupe quitté, ou partie déjà lancée par un premier appui)
    if (attempt !== this.attempt || !present.length || this.party()) {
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
    const no = ++this.no;
    const seats = present.map((guest, i) => {
      const { link, maps, match } = guest;
      // (la partie d'avant s'arrête sans que personne y soit « parti »)
      match?.listen(null);
      match?.drop();
      if (crate) {
        maps.send(crate.stamp, crate.parts);
      }
      link.send(true, ["start", plan, i + 1, no]);
      const voice = new MatchLink(link, no, () => this.show());
      guest.match = voice;
      guest.busy = false;
      return { seat: i + 1, link: voice };
    });
    this.rest();
    this.playing = no;
    this.pulse = setInterval(() => this.tick(), TICK);
    this.seated = seats.length;
    this.busy = false;
    this.party.set({
      ...{ plan, me: 0, host: true, parcel: crate?.parcel ?? null },
      join: (world) => (this.play = new HostPlay(world, seats)),
      leave: () => {
        if (this.playing === no) {
          this.rest();
          seats.forEach(({ link }) => link.close());
          this.show();
        }
      },
    });
    this.show();
  }

  /**
   * L'hôte rejoue avec les mêmes réglages. Vrai : le même monde peut recommencer ; faux :
   * une autre partie se prépare, car le groupe a changé ou la carte est tirée au sort.
   */
  replay(): boolean {
    const lobby = this.lobby();
    const present = this.guests.filter(({ name }) => name !== null);
    const same =
      lobby.step !== "lobby" ||
      !present.length ||
      (lobby.table.map !== null &&
        present.length === this.seated &&
        present.every(isPlaying));
    if (!same) {
      void this.start();
    }
    return same;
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

  /** Un invité dit ce qu'il aimerait jouer ensuite ; nul : plus rien */
  propose(wish: Wish | null): void {
    this.host?.send(true, ["wish", wish?.map ?? null, wish?.mode ?? null]);
  }

  /** L'hôte joue l'envie de ce joueur du salon ; les mêmes, ailleurs, sont exaucées */
  adopt(seat: number): void {
    const present = this.guests.filter(({ name }) => name !== null);
    const wish = present[seat - 1]?.wish;
    if (!wish) {
      return;
    }
    const { loadout, rules } = adopted(wish, loadLoadout(), loadRules());
    saveLoadout(loadout);
    saveRules(rules);
    present
      .filter((guest) => sameWish(guest.wish, wish))
      .forEach((guest) => (guest.wish = null));
    void this.prepare();
  }

  /** La carte de l'hôte a pu changer dans l'éditeur, ou disparaître */
  refresh(): void {
    const lobby = this.lobby();
    if (lobby.step === "lobby" && lobby.host) {
      void this.prepare();
    }
  }

  /** Quitte le groupe ; quand c'est l'hôte, il se termine pour tous */
  leave(): void {
    this.attempt++;
    this.lobby.set({ step: "idle", trouble: null });
    this.reset();
  }

  /** La partie prête, une seule fois */
  take(): Party | null {
    const party = this.party();
    this.party.set(null);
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

  /** Plus de partie en cours chez l'hôte */
  private rest(): void {
    clearInterval(this.pulse);
    this.playing = 0;
    this.play = null;
  }

  private tick(): void {
    const left = this.play?.left ?? null;
    this.guests
      .filter((guest) => guest.name !== null && !isPlaying(guest))
      .forEach(({ link }) => link.send(true, ["clock", left]));
  }

  /** Le salon reste ouvert pendant les parties : un ami peut arriver à tout moment */
  private hold(room: Meeting): void {
    const { attempt } = this;
    /** Leur appel arrive parfois avant que le relais ne nous réponde */
    const early = new Map<string, unknown[]>();
    this.room = room;
    room.onJoin = async (id) => {
      const letters: unknown[] = [];
      early.set(id, letters);
      // (des identifiants neufs : ceux du début de soirée ont pu expirer)
      const servers = await this.wires.servers();
      early.delete(id);
      if (attempt === this.attempt) {
        const link = this.welcome(id, servers);
        letters.forEach((letter) => link.take(letter));
      }
    };
    room.onData = (from, data) => {
      const guest = this.guests.find(({ id }) => id === from);
      if (guest) {
        guest.link.take(data);
      } else {
        early.get(from)?.push(data);
      }
    };
    // (ceux qui sont déjà reliés n'en ont plus besoin : rien ne s'arrête pour eux)
    room.onClose = () => {
      this.room = null;
      void this.reopen(attempt);
    };
  }

  /** Reprend le même code, autant de fois qu'il le faut */
  private async reopen(attempt: number, wait = RETRY): Promise<void> {
    try {
      const room = await this.wires.meet(this.code, "hote");
      if (attempt === this.attempt) {
        this.hold(room);
      } else {
        room.close();
      }
    } catch {
      await new Promise((next) => setTimeout(next, wait));
      if (attempt === this.attempt) {
        await this.reopen(attempt, Math.min(SLOWEST, wait * 2));
      }
    }
  }

  private welcome(id: string, servers: RTCIceServer[]): Call {
    const link = this.wires.call(servers, false, (letter) =>
      this.room?.send(letter, id),
    );
    const guest: Guest = {
      ...{ id, device: "", link },
      ...{ mail: new FaceMail(link), maps: new MapMail(link) },
      ...{ name: null, choice: choiceOf(null, null), busy: false },
      ...{ camp: 0, title: null, wish: null, match: null },
    };
    this.guests.push(guest);
    link.ready().catch(() => undefined);
    link.listen(
      (message) => {
        const [type, version, name, cast, made, handicap, title] = message;
        if (type === "m" || type === "out") {
          this.pass(guest.match, message);
          return;
        }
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
        if (type === "wish" && guest.name !== null) {
          const [, map, mode] = message;
          guest.wish = readWish(map, mode);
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
        const [, , , , , , , device] = message;
        const twin = this.guests.find(
          (one) => one !== guest && one.device !== "" && one.device === device,
        );
        if (twin) {
          // (revenu après une coupure : sa vieille liaison ne répondait plus)
          guest.camp = twin.camp;
          guest.wish = twin.wish;
          twin.link.close();
        }
        const others = this.guests.filter(({ name }) => name !== null);
        if (guest.name === null && others.length >= PLAYERS - 1) {
          link.send(true, ["full"]);
          return;
        }
        guest.device = typeof device === "string" ? device : "";
        const seat = this.guests.indexOf(guest) + 2;
        guest.name = cleanName(name, `Joueur ${seat}`);
        guest.choice = readChoice(cast, made, handicap);
        guest.title = knownFeat(title);
        this.show();
      },
      () => {
        this.guests = this.guests.filter((other) => other !== guest);
        guest.match?.drop();
        this.show();
      },
    );
    return link;
  }

  /** Pour la partie en cours, ou sa fin ; ce qui vient d'une autre arrive trop tard */
  private pass(
    match: MatchLink | null,
    [type, no, message]: readonly unknown[],
  ): void {
    if (no !== match?.no) {
      return;
    }
    if (type === "out") {
      match?.drop();
    } else if (Array.isArray(message)) {
      match?.take(message);
    }
  }

  private async hearHost(
    link: Link,
    message: readonly unknown[],
  ): Promise<void> {
    if (message[0] === "m" || message[0] === "out") {
      this.pass(this.match, message);
      return;
    }
    const [type, a, b, c] = message;
    const { attempt, box } = this;
    const players = type === "lobby" ? readLobby(a) : null;
    if (players && typeof b === "number") {
      const { code } = this;
      const mine = { host: false, me: b, table: readTable(c) };
      this.lobby.set({ step: "lobby", code, players, ...mine });
      if (!players[0]!.playing) {
        this.remaining.set(null);
      }
    } else if (type === "clock") {
      this.remaining.set(typeof a === "number" && a >= 0 ? a : null);
    } else if (type === "face") {
      keepFace(a, b);
    } else if (type === "map") {
      const parcel = await box.take(message);
      if (parcel && attempt === this.attempt) {
        this.arrived.set({ stamp: a as number, parcel });
      }
    } else if (type === "version" || type === "full") {
      this.fail(type);
    } else if (type === "start" && typeof b === "number" && isStamp(c)) {
      const plan = readPlan(a);
      if (!plan?.humans[b]) {
        this.fail("version");
        return;
      }
      // (ses premiers messages attendent que la carte soit relue, puis qu'elle écoute)
      const [old, match] = [this.match, new MatchLink(link, c)];
      this.match = match;
      const { craft } = plan;
      const parcel = craft === null ? null : await box.find(craft);
      // (groupe quitté, ou une autre partie s'annonce déjà)
      if (attempt !== this.attempt || this.match !== match) {
        old?.drop();
        return;
      }
      if (craft !== null && (!parcel || lackOf(parcel.plan, plan.rules.mode))) {
        this.fail("map");
        return;
      }
      if (!match.closed) {
        this.busy = false;
        this.party.set({
          ...{ plan, me: b, host: false, parcel },
          join: (world) => new GuestPlay(world, match),
          leave: () => match.close(),
        });
      }
      old?.drop();
    }
  }

  /** Montre qui est là, ici et chez les invités */
  private show(): void {
    // (une partie se ferme aussi quand le groupe se termine)
    if (this.lobby().step === "idle") {
      return;
    }
    const present = this.guests.filter(({ name }) => name !== null);
    const { name, busy, camp } = this;
    const { choice, own } = myCast();
    const { crate } = this;
    const { portraits, ...setup } = mySetup(crate);
    const table = tableOf(setup);
    const players: Seated[] = [
      {
        ...{ name, busy, camp, ...choice, ...titled(myTitle()) },
        playing: this.playing > 0,
      },
      ...present.map((guest) => ({
        ...{ name: guest.name!, busy: guest.busy, camp: guest.camp },
        ...{ ...guest.choice, ...titled(guest.title) },
        playing: isPlaying(guest),
        ...wished(guest.wish),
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
    if (this.playing) {
      this.tick();
    }
    const { code } = this;
    const mine = { host: true, me: 0, table };
    this.lobby.set({ step: "lobby", code, players, ...mine });
  }

  private stop(attempt: number, error: unknown): void {
    if (attempt === this.attempt) {
      this.fail(error instanceof RoomRefused ? error.reason : "link");
    }
  }

  private fail(trouble: Trouble): void {
    this.attempt++;
    this.lobby.set({ step: "idle", trouble });
    this.reset();
  }

  private reset(): void {
    this.closeRoom();
    const { guests, host, match } = this;
    this.guests = [];
    this.host = this.mail = this.match = null;
    this.party.set(null);
    this.no = this.seated = 0;
    this.rest();
    this.remaining.set(null);
    for (const link of [...guests.map((guest) => guest.link), host]) {
      link?.listen(null);
      link?.close();
    }
    // (la partie en cours s'arrête avec le groupe)
    guests.forEach((guest) => guest.match?.drop());
    match?.drop();
  }

  private closeRoom(): void {
    this.room?.close();
    this.room = null;
  }
}
