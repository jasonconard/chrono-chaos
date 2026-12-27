import { EnvironmentInjector, createEnvironmentInjector } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { Blueprint } from "../craft/blueprint";
import { SAMPLES } from "../craft/samples";
import { editProfile } from "../game/profile";
import { loadLoadout, saveLoadout } from "../game/loadout";
import { MemoryShelf, SHELF, type SavedMap } from "../game/map-shelf";
import { createRng } from "../sim/rng";
import { partsOf } from "./map-mail";
import { Airwaves, MemoryLink } from "./memory-link";
import { OnlineService } from "./online.service";
import type { Party } from "./play";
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
  const calls: Call[] = [];
  let host: Meeting | null = null;
  let joined = 0;
  const wires: Wires = {
    servers: async () => [],
    meet: async (_, role) => {
      const room: Meeting = {
        ...{ onJoin: () => undefined, onData: () => undefined },
        ...{ onClose: () => undefined, send: () => undefined },
        close: () => undefined,
      };
      if (role === "hote") {
        host = room;
      } else {
        host!.onJoin(`g${joined}`);
      }
      return room;
    },
    call: (_, first) => {
      const open = (link: MemoryLink): Call =>
        Object.assign(link, {
          ready: () => Promise.resolve(),
          take: () => undefined,
        });
      if (first) {
        return calls.shift()!;
      }
      const [here, there] = MemoryLink.pair(air);
      const guest = joined++;
      const send = here.send.bind(here);
      here.send = (sure, message) => send(sure, spoil(guest, [...message]));
      calls.push(open(there));
      return open(here);
    },
  };
  return { air, wires };
}

describe("un salon sur une carte créée", () => {
  let shelf: MemoryShelf;
  let air: Airwaves;
  let wires: Wires;
  let spoil: (guest: number, message: unknown[]) => unknown[];

  beforeEach(() => {
    localStorage.clear();
    localStorage.setItem("fps-name", "Max");
    TestBed.configureTestingModule({});
    shelf = new MemoryShelf();
    spoil = (_, message) => message;
    ({ air, wires } = network((guest, message) => spoil(guest, message)));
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
    for (let i = 0; i < 400 && !done(); i++) {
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
    await until(() => all.every((one) => one.lobby().step === "ready"));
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
    expect(host.lobby().step).toBe("idle");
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
});
