import type { Blueprint } from "../craft/blueprint";
import { STOREY } from "../craft/blueprint";
import { SAMPLES } from "../craft/samples";
import { openCraft } from "../game/craft";
import { type Playable, eraOf } from "../game/craft-modes";
import { FIRST_RULES } from "../game/match-rules";
import type { Parcel } from "../game/parcel";
import { ANYONE } from "../game/troops";
import { DEFAULT_SET } from "../sim/armory";
import { createRng } from "../sim/rng";
import { WATER, depthAt } from "../sim/water";
import { type PlayerInput, type WorldEvent, createWorld } from "../sim/world";
import { crateOf } from "./crate";
import { GuestPlay } from "./guest-play";
import { HostPlay } from "./host-play";
import { MapBox, MapMail } from "./map-mail";
import { Airwaves, MemoryLink } from "./memory-link";
import { makePlan, readPlan } from "./plan";
import type { Plan } from "./play";

const DT = 1 / 60;
const MOBILE = { delay: 0.06, jitter: 0.04, loss: 0.08 };
const still: PlayerInput = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
/** Sans aucun point posé : c'est l'hôte qui complète */
const BARE: Blueprint = { ...SAMPLES.vallons, spawns: [], arms: [], kits: [] };

const worldOf = (plan: Plan, { key, plan: map }: Parcel, me: number) => {
  const { room } = openCraft(key, map);
  return createWorld(room, { ...plan, me, mirror: me > 0 });
};

/** Du choix de l'hôte à la partie des deux, comme en vrai */
async function play(rules: Partial<Plan["rules"]> = {}) {
  const air = new Airwaves(MOBILE, createRng(5));
  const [near, far] = MemoryLink.pair(air);
  const box = new MapBox();
  let started: Promise<readonly [Plan, Parcel]> | null = null;
  far.listen((message) => {
    if (message[0] === "map") {
      void box.take(message);
    } else if (message[0] === "start") {
      far.listen(null);
      const plan = readPlan(message[1])!;
      started = box.find(plan.craft!).then((parcel) => [plan, parcel!]);
    }
  });
  const map = {
    ...{ id: "carte1", name: BARE.name, plan: BARE },
    ...{ photo: "", touched: 5, before: null },
  } as Playable;
  const crate = (await crateOf(map, "Max", 1))!;
  const players = [
    { name: "Max", cast: "rosa", made: null, camp: 0 },
    { name: "Zoé", cast: "hana", made: null, camp: 0 },
  ] as const;
  const plan = makePlan(players, 7, {
    ...{ set: DEFAULT_SET, map: eraOf(crate.parcel.plan), troop: ANYONE },
    ...{ craft: { stamp: 1, name: BARE.name, by: "Max" }, creations: [] },
    rules: { ...FIRST_RULES, ...rules },
  });
  new MapMail(near).send(1, crate.parts);
  near.send(true, ["start", plan, 1]);
  const world = worldOf(plan, crate.parcel, 0);
  const host = new HostPlay(world, [{ seat: 1, link: near }]);
  for (let i = 0; i < 30; i++) {
    air.advance(DT);
  }
  const [there, parcel] = await started!;
  const mine = worldOf(there, parcel, 1);
  const guest = new GuestPlay(mine, far);
  const seen: WorldEvent[] = [];
  const go = (seconds: number, wish: Partial<PlayerInput> = {}) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      air.advance(DT);
      host.step(still, DT, () => undefined);
      guest.step({ ...still, ...wish }, DT, (event) => seen.push(event));
    }
  };
  /** Pose l'invité là, en cases du plan (64 de côté, son milieu à l'origine) */
  const put = (x: number, y: number, z: number) => {
    const at = { x: x - 32, y, z: z - 32 };
    Object.assign(mine.me.body, { ...at, vx: 0, vz: 0, yaw: 0 });
    go(0.4);
  };
  return { world, mine, host, guest, go, put, seen, parcel };
}
const gap = (a: { x: number; z: number }, b: { x: number; z: number }) =>
  Math.hypot(a.x - b.x, a.z - b.z);

describe("une partie en ligne sur une carte créée", () => {
  it("se bâtit pareil des deux côtés, départs compris", async () => {
    const { world, mine, parcel, go } = await play();
    expect(parcel).toMatchObject({ key: "carte1", by: "Max" });
    expect(mine.room.blocks).toEqual(world.room.blocks);
    expect(mine.room.waters).toEqual(world.room.waters);
    expect(mine.room.spawns).toHaveLength(8);
    expect(mine.pickups.map(({ gives }) => gives.id)).toEqual(
      world.pickups.map(({ gives }) => gives.id),
    );
    go(1);
    // (un bot qui court est vu un instant plus tard)
    world.fighters.forEach(({ body }, id) =>
      expect(gap(body, mine.fighters[id]!.body)).toBeLessThan(1.5),
    );
  });

  it("laisse passer la porte de la salle du plateau, vue de chez l'hôte", async () => {
    const { world, mine, go, put } = await play();
    // (les bots viendraient s'en mêler)
    world.fighters.slice(2).forEach((bot) => (bot.brain = null));
    put(56, STOREY, 17);
    go(1.2, { moveY: 1 });
    go(0.5);
    const [here, there] = [world.fighters[1]!.body, mine.me.body];
    // (le mur est à deux mètres : seule la porte y mène)
    expect(there.z + 32).toBeLessThan(14);
    expect(there.y).toBeCloseTo(STOREY, 1);
    expect(gap(here, there)).toBeLessThan(0.05);
  });

  it("ralentit dans le ruisseau, et noie dans le lac, pour les deux", async () => {
    const { world, mine, put, go, seen } = await play();
    put(10, 0, 29);
    for (const { room, fighters } of [world, mine]) {
      const { x, y, z, wet } = fighters[1]!.body;
      expect(depthAt(room, x, y, z)).toBeGreaterThan(WATER.wade);
      expect(wet).toBe(true);
    }
    put(46.5, 0, 39);
    go(1);
    expect(seen).toContainEqual(
      expect.objectContaining({ type: "plunge", who: mine.me, wet: true }),
    );
    expect([world, mine].map(({ fighters }) => fighters[1]!.deaths)).toEqual([
      ...[1, 1],
    ]);
  });

  it("va jusqu'au bout, avec le même score chez les deux", async () => {
    const { world, mine, host, guest, go } = await play({ goal: 3, time: 90 });
    for (let i = 0; i < 95 && !world.match!.over; i++) {
      go(1);
    }
    go(0.5);
    expect([host.state, guest.state]).toEqual(["on", "on"]);
    expect([world.match!.over, mine.match!.over]).toEqual([true, true]);
    const scores = [world, mine].map(({ fighters }) =>
      fighters.map(({ kills, deaths }) => [kills, deaths]),
    );
    expect(scores[1]).toEqual(scores[0]);
  });
});
