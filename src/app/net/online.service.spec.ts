import { EnvironmentInjector, createEnvironmentInjector } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Router, provideRouter } from "@angular/router";
import type { Blueprint } from "../craft/blueprint";
import { SAMPLES } from "../craft/samples";
import { editProfile } from "../game/profile";
import { loadLoadout, saveLoadout } from "../game/loadout";
import { MemoryShelf, SHELF, type SavedMap } from "../game/map-shelf";
import { inMode, loadRules, saveRules } from "../game/match-rules";
import { createRng } from "../sim/rng";
import { type GameMode, createWorld } from "../sim/world";
import { partsOf } from "./map-mail";
import { Airwaves, MemoryLink } from "./memory-link";
import { OnlineService } from "./online.service";
import { HALL, still } from "./net-play.testing";
import type { Party, Play } from "./play";
import { RoomRefused } from "./signal";
import { type Call, type Meeting, WIRES, type Wires } from "./wires";

const { petite, vallons } = SAMPLES;
const random = createRng(11);
const photo = () =>
  `data:image/webp;base64,${partsOf(
    Uint8Array.from({ length: 24 * 1024 }, () => Math.floor(random() * 256)),
  ).join("")}`;

/** Un serveur et un réseau en mémoire ; `spoil` abîme ce que l'hôte envoie au n-ième */
function network(spoil: (guest: number, message: unknown[]) => unknown[]) {
  const air = new Airwaves({ delay: 0.05, jitter: 0.03, loss: 0 }, random);
  const [hosts, guests]: [Call[], Call[]] = [[], []];
  let host: Meeting | null = null;
  let joined = 0;
  /** Les codes demandés par l'hôte ; `down` : le serveur ne répond plus */
  const server = { opened: [] as string[], down: false, asked: 0, slow: 0 };
  const letters: unknown[] = [];
  const open = (one: MemoryLink): Call =>
    Object.assign(one, {
      ready: () => Promise.resolve(),
      take: (letter: unknown) => void letters.push(letter),
    });
  const link = (guest: number) => {
    const [here, there] = MemoryLink.pair(air);
    const send = here.send.bind(here);
    here.send = (sure, message) => send(sure, spoil(guest, [...message]));
    hosts.push(open(here));
    guests.push(open(there));
  };
  const wires: Wires = {
    servers: async () => {
      server.asked++;
      await new Promise((next) => setTimeout(next, server.slow));
      return [];
    },
    meet: async (code, role) => {
      if (server.down) {
        throw new RoomRefused("network");
      }
      const room: Meeting = {
        ...{ onJoin: () => undefined, onData: () => undefined },
        ...{ onClose: () => undefined, send: () => undefined },
        close: () => undefined,
      };
      if (role === "hote") {
        server.opened.push(code);
        host = room;
      } else {
        const id = `g${joined}`;
        link(joined++);
        host!.onJoin(id);
        // (il appelle tout de suite, sans savoir si l'hôte est prêt)
        host!.onData(id, `appel de ${id}`);
      }
      return room;
    },
    // (l'un ou l'autre peut être prêt le premier)
    call: (_, first) => (first ? guests : hosts).shift()!,
  };
  /** Le serveur des codes lâche l'hôte */
  const cut = () => host!.onClose();
  return { air, wires, server, cut, letters };
}

describe("un salon", () => {
  let shelf: MemoryShelf;
  let air: Airwaves;
  let wires: Wires;
  let server: ReturnType<typeof network>["server"];
  let cut: () => void;
  let letters: unknown[];
  let spoil: (guest: number, message: unknown[]) => unknown[];

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("fps-name", "Max");
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: "**", children: [] }])],
    });
    shelf = new MemoryShelf();
    spoil = (_, message) => message;
    ({ air, wires, server, cut, letters } = network((guest, message) =>
      spoil(guest, message),
    ));
  });
  afterEach(() => localStorage.clear());

  const device = () =>
    createEnvironmentInjector(
      [
        OnlineService,
        { provide: SHELF, useValue: shelf },
        { provide: WIRES, useValue: wires },
      ],
      TestBed.inject(EnvironmentInjector),
    ).get(OnlineService);
  const put = async (id: string, plan: Blueprint, touched = 1) => {
    const map: SavedMap = {
      ...{ id, name: id, plan: { ...plan, name: id }, photo: photo() },
      ...{ touched, before: null },
    };
    await shelf.put(map);
    return map;
  };
  const pick = (mine: string | null) =>
    saveLoadout({ ...loadLoadout(), mine, map: "castle" });
  /** Le réseau et les calculs avancent, jusqu'à ce que ce soit vrai */
  const until = async (done: () => boolean) => {
    for (let i = 0; i < 1000 && !done(); i++) {
      air.advance(0.02);
      await new Promise((next) => setTimeout(next, 2));
    }
    expect(done()).toBe(true);
  };
  const quiet = async () => {
    for (let i = 0; i < 40; i++) {
      air.advance(0.02);
      await new Promise((next) => setTimeout(next, 2));
    }
  };
  const tableOf = (one: OnlineService) => {
    const lobby = one.lobby();
    return lobby.step === "lobby" ? lobby.table : null;
  };
  const seats = (one: OnlineService) => {
    const lobby = one.lobby();
    return lobby.step === "lobby" ? lobby.players.length : 0;
  };
  const open = async () => {
    const host = device();
    await host.create("Max");
    return host;
  };
  const enter = async (host: OnlineService) => {
    const [guest, before] = [device(), seats(host)];
    void guest.join("ABCDE", "Zoé");
    await until(() => seats(host) === before + 1 && seats(guest) > 0);
    return guest;
  };
  const launched = async (...all: OnlineService[]): Promise<Party[]> => {
    await until(() => all.every((one) => one.ready()));
    return all.map((one) => one.take()!);
  };

  it("la montre à tous, et la partie part dessus", async () => {
    const map = await put("ravin", { ...petite, mood: { arms: "tower" } });
    pick("ravin");
    const host = await open();
    expect(tableOf(host)).toMatchObject({
      ...{ craft: { name: "ravin", by: "Max" }, map: "tower" },
    });
    const guest = await enter(host);
    expect(tableOf(guest)).toEqual(tableOf(host));
    await until(() => guest.parcel() !== null);
    expect(guest.parcel()).toMatchObject({
      ...{ key: "ravin", by: "Max", photo: map.photo },
    });
    void host.start();
    const [a, b] = await launched(host, guest);
    expect(a!.parcel).toEqual(b!.parcel);
    expect(b!.plan).toEqual(a!.plan);
    expect(a!.plan.map).toBe("tower");
    // (l'hôte a posé les départs : personne ne les replace dans son coin)
    expect(b!.parcel!.plan.spawns).toHaveLength(8);
  });

  it("montre à tous le handicap de chacun, et l'emmène en partie", async () => {
    pick(null);
    const host = await open();
    const guest = await enter(host);
    // (les deux appareils partagent ici le même stockage : l'hôte a déjà le sien)
    saveLoadout({ ...loadLoadout(), handicap: "heavy" });
    guest.choose(false);
    const shown = (one: OnlineService) => {
      const lobby = one.lobby();
      return lobby.step === "lobby" ? lobby.players[1]?.handicap : null;
    };
    await until(() => shown(host) === "heavy" && shown(guest) === "heavy");
    void host.start();
    const [a, b] = await launched(host, guest);
    expect(a!.plan.humans[1]!.handicap).toBe("heavy");
    expect(b!.plan).toEqual(a!.plan);
  });

  it("montre à tous le titre de chacun, même changé entre-temps", async () => {
    pick(null);
    const host = await open();
    const guest = await enter(host);
    const wear = (title: "lynx" | "sniper") =>
      editProfile((from) => ({
        ...{ ...from, title },
        feats: { lynx: 1, sniper: 1 },
      }));
    const shown = (one: OnlineService) => {
      const lobby = one.lobby();
      return lobby.step === "lobby" ? lobby.players[1]?.title : null;
    };
    wear("lynx");
    guest.choose(false);
    await until(() => shown(host) === "lynx" && shown(guest) === "lynx");
    wear("sniper");
    const late = await enter(host);
    const lobby = late.lobby();
    expect(lobby.step === "lobby" && lobby.players[2]!.title).toBe("sniper");
  });

  it("n'envoie rien pour une carte officielle", async () => {
    pick(null);
    const host = await open();
    const guest = await enter(host);
    expect(tableOf(guest)).toMatchObject({ craft: null, map: "castle" });
    void host.start();
    const [a, b] = await launched(host, guest);
    expect([a!.parcel, b!.parcel]).toEqual([null, null]);
    expect(b!.plan.map).toBe("castle");
  });

  it("joue sur la dernière choisie, même lancée aussitôt", async () => {
    await put("une", petite);
    await put("deux", vallons);
    pick("une");
    const host = await open();
    const guest = await enter(host);
    pick("deux");
    host.choose(false);
    void host.start();
    const [a, b] = await launched(host, guest);
    expect(a!.parcel!.key).toBe("deux");
    expect(b!.parcel).toEqual(a!.parcel);
  });

  it("suit l'hôte d'une carte à l'autre, et n'oublie pas un invité tardif", async () => {
    await put("une", petite);
    await put("deux", petite);
    pick("une");
    const host = await open();
    const first = await enter(host);
    for (const id of ["deux", null, "une", "deux"]) {
      pick(id);
      host.choose(false);
      await until(() => (host.parcel()?.key ?? null) === id);
    }
    const late = await enter(host);
    for (const one of [first, late]) {
      await until(() => one.parcel()?.key === "deux");
      expect(tableOf(one)).toEqual(tableOf(host));
    }
    void host.start();
    const [a, b, c] = await launched(host, first, late);
    expect(b!.parcel).toEqual(a!.parcel);
    expect(c!.parcel).toEqual(a!.parcel);
  });

  it("part entière quand l'hôte la supprime, et à jour quand il la retouche", async () => {
    await put("une", petite);
    pick("une");
    const host = await open();
    const guest = await enter(host);
    await put("une", { ...petite, mood: { arms: "alley" } }, 2);
    host.refresh();
    await until(() => tableOf(guest)?.map === "alley");
    await until(() => guest.parcel() !== null);
    await shelf.drop("une");
    void host.start();
    const [a, b] = await launched(host, guest);
    expect(a!.parcel!.plan.mood).toMatchObject({ arms: "alley" });
    expect(b!.parcel).toEqual(a!.parcel);
  });

  it("joue sur l'officielle si la sienne a disparu, ou n'a aucun sol", async () => {
    pick("partie");
    expect(tableOf(await open())).toMatchObject({ craft: null, map: "castle" });
    await put("vide", { ...petite, ground: undefined, halls: [], flights: [] });
    pick("vide");
    expect(tableOf(await open())).toMatchObject({ craft: null, map: "castle" });
  });

  it("ne lance rien si l'on quitte le salon entre-temps", async () => {
    await put("une", petite);
    pick("une");
    const host = await open();
    const guest = await enter(host);
    await put("une", vallons, 2);
    host.choose(false);
    const going = host.start();
    host.leave();
    await going;
    await quiet();
    expect(host.lobby()).toEqual({ step: "idle", trouble: null });
    expect(host.take()).toBeNull();
    expect(guest.lobby()).toEqual({ step: "idle", trouble: "left" });
  });

  it("ne lance qu'une partie, même appuyé deux fois", async () => {
    await put("une", petite);
    pick("une");
    const host = await open();
    const guest = await enter(host);
    void host.start();
    void host.start();
    const [a, b] = await launched(host, guest);
    expect(a!.plan.humans).toHaveLength(2);
    expect(b!.plan).toEqual(a!.plan);
    await quiet();
    expect(host.ready()).toBe(false);
  });

  it("laisse partir un invité pendant qu'il relit la carte", async () => {
    await put("une", petite);
    pick("une");
    const host = await open();
    const guest = await enter(host);
    // (le lancement et la carte arrivent ensemble)
    await put("une", vallons, 2);
    host.choose(false);
    await host.start();
    air.advance(5);
    guest.leave();
    await quiet();
    expect(guest.lobby()).toEqual({ step: "idle", trouble: null });
    expect(guest.take()).toBeNull();
  });

  it("n'emmène pas celui chez qui la carte est illisible, sans gêner les autres", async () => {
    await put("une", petite);
    pick("une");
    spoil = (guest, message) =>
      guest === 1 && message[0] === "map" && message[2] === 0
        ? [...message.slice(0, 4), "AAAA"]
        : message;
    const host = await open();
    const [good, bad] = [await enter(host), await enter(host)];
    void host.start();
    const [a, b] = await launched(host, good);
    expect(b!.parcel).toEqual(a!.parcel);
    expect(bad.lobby()).toEqual({ step: "idle", trouble: "map" });
  });

  describe("d'une partie à l'autre", () => {
    const names = (one: OnlineService) => {
      const lobby = one.lobby();
      return lobby.step === "lobby"
        ? lobby.players.map(({ name, playing }) => [name, playing])
        : null;
    };
    const mode = (id: GameMode) => saveRules(inMode(loadRules(), id));
    /** La partie se charge, puis tourne un peu */
    const play = async (...parties: Party[]) => {
      const plays = parties.map(({ plan, me, host, join }) =>
        join(createWorld(HALL, { ...plan, me, mirror: !host })),
      );
      await run(plays, () => plays.every(({ state }) => state === "on"));
      return plays;
    };
    const run = (plays: readonly Play[], done: () => boolean) =>
      until(() => {
        plays.forEach((one) => one.step(still, 1 / 60, () => undefined));
        return done();
      });

    it("enchaîne trois parties différentes sans redonner de code", async () => {
      pick(null);
      const host = await open();
      const guest = await enter(host);
      const { code } = host.lobby() as { code: string };
      for (const [map, id] of [
        ...([
          ["town", "solo"],
          ["tower", "teams"],
        ] as const),
        ["alley", "zones"] as const,
      ]) {
        saveLoadout({ ...loadLoadout(), map });
        mode(id);
        host.choose(false);
        void host.start();
        const [a, b] = await launched(host, guest);
        expect(b!.plan).toEqual(a!.plan);
        expect(a!.plan).toMatchObject({ map, rules: { mode: id } });
        const [, there] = await play(a!, b!);
        expect(names(guest)).toEqual([
          ...[
            ["Max", true],
            ["Zoé", true],
          ],
        ]);
        // (l'hôte ramène tout le monde)
        a!.leave();
        await run([there!], () => there!.state === "lost");
        await until(() => names(guest)!.every(([, playing]) => !playing));
        expect(host.lobby()).toMatchObject({ step: "lobby", host: true, code });
      }
      expect(server.opened).toEqual([code]);
    });

    it("laisse un invité rentrer seul : un bot le remplace", async () => {
      pick(null);
      const host = await open();
      const [zoe, leo] = [await enter(host), await enter(host)];
      void host.start();
      const [a, b, c] = await launched(host, zoe, leo);
      const [here, , other] = await play(a!, b!, c!);
      const said = vi.fn();
      here!.say = said;
      b!.leave();
      await run([here!, other!], () => said.mock.calls.length > 0);
      expect(said.mock.calls[0]![0]).toMatch(/un bot le remplace/);
      await until(() => names(zoe)![1]![1] === false);
      expect(names(zoe)!.map(([, playing]) => playing)).toEqual([
        ...[true, false, true],
      ]);
      expect([here!.state, other!.state]).toEqual(["on", "on"]);
      // (il change de personnage en attendant, et joue la suivante)
      saveLoadout({ ...loadLoadout(), cast: "rosa" });
      zoe.choose(false);
      await until(() => {
        const lobby = host.lobby();
        return lobby.step === "lobby" && lobby.players[1]!.cast === "rosa";
      });
      expect(host.replay()).toBe(false);
      const [d, e, f] = await launched(host, zoe, leo);
      expect(d!.plan.humans).toHaveLength(3);
      expect([e!.me, f!.me]).toEqual([1, 2]);
      expect(other!.state).toBe("lost");
    });

    it("rejoue sur place quand rien n'a changé, et retire une carte au hasard", async () => {
      pick(null);
      const host = await open();
      const guest = await enter(host);
      void host.start();
      await launched(host, guest);
      expect(host.replay()).toBe(true);
      expect(host.ready()).toBe(false);
      saveLoadout({ ...loadLoadout(), map: null });
      host.choose(false);
      await quiet();
      expect(host.replay()).toBe(false);
      await launched(host, guest);
      // (seul, il continue contre les bots)
      guest.leave();
      await until(() => seats(host) === 1);
      expect(host.replay()).toBe(true);
    });

    it("ignore ce qui arrive en retard de la partie d'avant", async () => {
      pick(null);
      const host = await open();
      const guest = await enter(host);
      void host.start();
      const [a, b] = await launched(host, guest);
      const [, old] = await play(a!, b!);
      a!.leave();
      void host.start();
      // (il joue encore la première quand la suivante s'annonce)
      const [c, d] = await launched(host, guest);
      old!.step(still, 1 / 60, () => undefined);
      b!.leave();
      const plays = await play(c!, d!);
      expect(old!.state).toBe("lost");
      expect(plays.map(({ state }) => state)).toEqual(["on", "on"]);
    });

    it("accueille un ami en pleine partie, pour la suivante", async () => {
      pick(null);
      const host = await open();
      const first = await enter(host);
      void host.start();
      await launched(host, first);
      const late = await enter(host);
      expect(names(late)!.map(([, playing]) => playing)).toEqual([
        ...[true, true, false],
      ]);
      expect(late.ready()).toBe(false);
      expect(host.replay()).toBe(false);
      const [a] = await launched(host, first, late);
      expect(a!.plan.humans).toHaveLength(3);
    });

    it("montre à tous l'envie d'un invité, jusqu'à ce que l'hôte l'adopte", async () => {
      pick(null);
      const host = await open();
      const [zoe, leo] = [await enter(host), await enter(host)];
      const wishes = (one: OnlineService) => {
        const lobby = one.lobby();
        return lobby.step === "lobby"
          ? lobby.players.map(({ wish }) => wish ?? null)
          : [];
      };
      const wish = { map: "manor", mode: "zones" } as const;
      const other = { map: null, mode: "virus" } as const;
      zoe.propose(wish);
      leo.propose(other);
      const all = () => [host, zoe, leo].map(wishes);
      await until(() =>
        all().every(([, a, b]) => a !== undefined && !!a && !!b),
      );
      expect(all()).toEqual(Array(3).fill([null, wish, other]));
      // (elle reste d'une partie à l'autre)
      void host.start();
      const [a] = await launched(host, zoe, leo);
      a!.leave();
      await until(() => wishes(leo)[1] !== undefined);
      expect(wishes(leo)).toEqual([null, wish, other]);
      host.adopt(1);
      await until(() => all().every(([, one]) => one === null));
      expect(wishes(zoe)).toEqual([null, null, other]);
      expect(tableOf(zoe)).toMatchObject({
        ...{ map: "manor", craft: null, rules: { mode: "zones" } },
      });
      leo.propose(null);
      await until(() => wishes(host)[2] === null);
      // (ni l'hôte ni une place vide n'ont d'envie)
      host.adopt(0);
      host.adopt(7);
      await quiet();
      expect(tableOf(host)!.map).toBe("manor");
    });

    it("retire d'un coup les envies pareilles", async () => {
      pick(null);
      const host = await open();
      const [zoe, leo] = [await enter(host), await enter(host)];
      zoe.propose({ map: "tower", mode: null });
      leo.propose({ map: "tower", mode: null });
      const left = () => {
        const lobby = host.lobby();
        return lobby.step === "lobby"
          ? lobby.players.filter(({ wish }) => wish).length
          : -1;
      };
      await until(() => left() === 2);
      host.adopt(2);
      await until(() => left() === 0);
    });

    it("demande un relais neuf pour chaque ami, sans perdre son appel", async () => {
      pick(null);
      const host = await open();
      const before = server.asked;
      server.slow = 30;
      await enter(host);
      await enter(host);
      // (celui qui entre, et l'hôte qui l'accueille)
      expect(server.asked - before).toBe(4);
      expect(letters).toEqual(["appel de g0", "appel de g1"]);
    });

    it("dit à qui attend le temps qui reste", async () => {
      pick(null);
      const host = await open();
      const [zoe, leo] = [await enter(host), await enter(host)];
      void host.start();
      const [a, b] = await launched(host, zoe, leo);
      const world = createWorld(HALL, { ...a!.plan, me: 0 });
      const here = a!.join(world);
      expect(zoe.remaining()).toBeNull();
      b!.leave();
      await until(() => zoe.remaining() !== null);
      expect(zoe.remaining()).toBeCloseTo(world.match!.left, 0);
      expect(leo.remaining()).toBeNull();
      world.match!.over = true;
      await until(() => zoe.remaining() === 0);
      here.leave();
      a!.leave();
      await until(() => zoe.remaining() === null);
    });

    it("rend sa place à qui revient après une coupure", async () => {
      pick(null);
      const host = await open();
      const [zoe] = [await enter(host), await enter(host), await enter(host)];
      zoe.side(1);
      zoe.propose({ map: "tower", mode: null });
      const camps = () => {
        const lobby = host.lobby();
        return lobby.step === "lobby"
          ? lobby.players.map(({ camp }) => camp)
          : [];
      };
      await until(() => camps()[1] === 1);
      // (l'hôte ne sait pas encore que la première liaison est morte)
      const ghost = zoe["host"]!;
      ghost.listen(null);
      zoe["host"] = null;
      void zoe.join("ABCDE", "Zoé");
      await until(() => zoe.lobby().step === "lobby");
      await quiet();
      expect(seats(host)).toBe(4);
      expect(camps()).toEqual([0, 0, 0, 1]);
      const lobby = host.lobby();
      expect(lobby.step === "lobby" && lobby.players[3]!.wish).toEqual({
        ...{ map: "tower", mode: null },
      });
      expect(ghost.closed).toBe(true);
    });

    it("s'arrête à quatre joueurs", async () => {
      pick(null);
      const host = await open();
      for (let i = 0; i < 3; i++) {
        await enter(host);
      }
      const fifth = device();
      void fifth.join("ABCDE", "Léa");
      await until(() => fifth.lobby().step === "idle");
      expect(fifth.lobby()).toEqual({ step: "idle", trouble: "full" });
      expect(seats(host)).toBe(4);
    });

    it("rouvre le même code quand le serveur lâche, sans gêner la partie", async () => {
      pick(null);
      const host = await open();
      const guest = await enter(host);
      void host.start();
      const [a, b] = await launched(host, guest);
      const plays = await play(a!, b!);
      cut();
      await until(() => server.opened.length === 2);
      expect(server.opened[1]).toBe(server.opened[0]);
      expect(plays.map(({ state }) => state)).toEqual(["on", "on"]);
      await enter(host);
      expect(seats(host)).toBe(3);
    });

    it("ne rouvre rien une fois le groupe quitté", async () => {
      pick(null);
      const host = await open();
      server.down = true;
      cut();
      await quiet();
      host.leave();
      server.down = false;
      await quiet();
      expect(server.opened).toHaveLength(1);
    });

    it("se termine pour tous quand l'hôte quitte le groupe", async () => {
      pick(null);
      const host = await open();
      const guest = await enter(host);
      void host.start();
      const [a, b] = await launched(host, guest);
      const [, there] = await play(a!, b!);
      host.leave();
      await until(() => guest.lobby().step === "idle");
      expect(guest.lobby()).toEqual({ step: "idle", trouble: "left" });
      expect(there!.state).toBe("lost");
    });

    it("quitte le groupe en revenant au titre", async () => {
      pick(null);
      const host = await open();
      await TestBed.inject(Router).navigateByUrl("/?x=1");
      expect(host.lobby()).toEqual({ step: "idle", trouble: null });
    });
  });
});
