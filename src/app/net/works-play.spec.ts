import type { Block } from "../sim/room";
import type { MoverSpot } from "../sim/works";
import {
  button,
  deck,
  leaf,
  plate,
  portal,
  roomOf,
  spring,
  target,
} from "../sim/works.testing";
import { DT, MOBILE, gap, setup } from "./net-play.testing";

type Works = Parameters<typeof roomOf>[0];
const online = (works: Works, blocks: readonly Block[] = []) => {
  const play = setup(MOBILE, [], 1, {}, roomOf(works, blocks));
  const { world, guest, go } = play;
  const [here, there] = [world.works!, guest.world.works!];
  /** Met l'invité là, chez tous */
  const put = (at: object) => {
    for (const w of [world, guest.world]) {
      Object.assign(w.fighters[1]!.body, { y: 0, vx: 0, vz: 0, ...at });
    }
  };
  go(0.5);
  return { ...play, here, there, put };
};

describe("les mécanismes en ligne", () => {
  it("un invité appuie, tire sur une cible, marche sur une dalle : tous le voient", () => {
    const wall: Block = { look: "wall", min: [-9, 0, -1], max: [9, 3, 0] };
    const { here, there, put, go } = online(
      { switches: [button(), target({ x: 4 }), plate({ x: -6, z: 6 })] },
      [wall],
    );
    const on = () =>
      [here, there].map(({ switches }) => switches.map((one) => one.on));
    put({ x: 0, z: 1, yaw: 0 });
    go(0.6);
    go(DT, {}, { use: true });
    // (chez lui, tout de suite)
    expect(there.switches[0]!.on).toBe(true);
    go(0.4);
    expect(on()).toEqual([
      [true, false, false],
      [true, false, false],
    ]);
    put({ x: 4, z: 6 });
    go(0.6);
    const pitch = Math.atan2(0.5, 6);
    go(DT, {}, { pitch, fire: true });
    go(0.4, {}, { pitch });
    put({ x: -6, z: 6 });
    go(0.8);
    expect(on()).toEqual([
      [true, true, true],
      [true, true, true],
    ]);
  });

  it("deux personnes appuient ensemble : même résultat partout", () => {
    const { world, here, there, put, go } = online({ switches: [button()] });
    put({ x: 0.4, z: 1, yaw: 0 });
    Object.assign(world.me.body, { x: -0.4, z: 1, yaw: 0 });
    go(0.6);
    go(DT, { use: true }, { use: true });
    go(1);
    expect(there.switches[0]!.on).toBe(here.switches[0]!.on);
  });

  it("une porte s'ouvre à la main chez tous, et pas de l'autre bout de la carte", () => {
    const { world, guest, here, there, put, go } = online({ movers: [leaf()] });
    put({ x: 0, z: 1, yaw: 0 });
    go(0.6);
    go(DT, {}, { use: true });
    expect(there.movers[0]!.goal).toBe(1);
    go(1);
    expect([here.movers[0]!.k, there.movers[0]!.k]).toEqual([1, 1]);
    // (un invité tricheur, ou très en retard)
    put({ x: 9, z: 9 });
    go(0.8);
    guest.link.send(true, ["leaf", 0, 0]);
    guest.link.send(true, ["switch", 5, true]);
    guest.link.send(true, ["warp", "x"]);
    go(1);
    expect(here.movers[0]!.k).toBe(1);
    expect(world.me.alive).toBe(true);
  });

  it("une plateforme est au même endroit chez tous, à vingt centimètres près", () => {
    const { here, there, go } = online({ movers: [deck()] });
    let most = 0;
    for (let i = 0; i < 12 * 60; i++) {
      go(DT);
      const [a, b] = [here, there].map(({ movers }) => movers[0]!.block.min[0]);
      most = Math.max(most, Math.abs(a! - b!));
    }
    expect(most).toBeGreaterThan(0.01);
    expect(most).toBeLessThan(0.21);
  });

  it("un invité monte avec elle, chez lui comme chez l'hôte", () => {
    const ways: MoverSpot["way"][] = [
      [0, 3.62, 0],
      [6, 0, 0],
    ];
    for (const way of ways) {
      const { world, guest, here, put, go } = online({
        movers: [deck({ way })],
      });
      put({ x: 0, y: 0.18, z: 0 });
      let least = 0;
      for (let t = 0; t < 1.5 + Math.hypot(...way) / 2; t += DT) {
        go(DT);
        const { goal, k, block } = here.movers[0]!;
        const { y, x } = world.fighters[1]!.body;
        const riding = goal === 1 && k > 0.2 && k < 1;
        least = Math.min(least, riding ? y - block.max[1] : 0);
        expect(guest.world.me.body.grounded).toBe(true);
        expect(Math.abs(x)).toBeLessThan(6.5);
      }
      // (elle n'a pas fait demi-tour, et chez l'hôte il ne s'enfonce pas dedans)
      expect(here.movers[0]!.goal).toBe(1);
      expect(least).toBeGreaterThan(-0.05);
      go(0.4);
      const [a, b] = [world.fighters[1]!.body, guest.world.me.body];
      expect(gap(a, b)).toBeLessThan(0.3);
      expect(b.y).toBeCloseTo(0.18 + way[1], 1);
    }
  });

  it("un invité prend un téléporteur et un tremplin ; l'hôte l'entend", () => {
    const { world, guest, put, go, log } = online({
      portals: [portal()],
      springs: [spring({ x: -6, z: 6, to: { x: 0, y: 0, z: 4 } })],
    });
    const { body } = guest.world.me;
    const told = (type: string) =>
      log.filter(({ at, event }) => at === "host" && event.type === type);
    put({ x: 0, z: 0 });
    go(0.8);
    expect([body.x, body.z]).toEqual([8, -8]);
    expect(told("warp")).toHaveLength(1);
    expect(gap(world.fighters[1]!.body, body)).toBeLessThan(0.05);
    put({ x: -6, z: 6 });
    go(2);
    expect(told("fling")).toHaveLength(1);
    expect(gap(body, { x: 0, z: 4 })).toBeLessThan(0.3);
    expect(gap(world.fighters[1]!.body, body)).toBeLessThan(0.05);
  });

  it("une nouvelle partie remet les mécanismes au départ chez tous", () => {
    const { host, here, there, put, go } = online({
      ...{ switches: [button()], movers: [leaf({ by: [0] })] },
    });
    put({ x: 0, z: 1, yaw: 0 });
    go(0.6);
    go(DT, {}, { use: true });
    go(1);
    expect(there.movers[0]!.k).toBe(1);
    host.again();
    go(0.5);
    for (const { switches, movers } of [here, there]) {
      expect([switches[0]!.on, movers[0]!.k]).toEqual([false, 0]);
    }
  });
});
