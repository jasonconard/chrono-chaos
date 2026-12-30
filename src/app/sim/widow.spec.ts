import { revive } from "./fighter";
import { noOne } from "./horde";
import { KARAOKE } from "./karaoke";
import type { Block, Room } from "./room";
import { WEAVE } from "./stunt";
import { UP } from "./surface";
import { trace } from "./trace";
import { WARDS } from "./karaoke-fittings";
import { Web } from "./web";
import { plungeOf, shadeOf, stringOf } from "./widow";
import { type World, WorldEvent, createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const box = (min: Block["min"], max: Block["max"]): Block => ({
  ...{ look: "stone", min, max },
});
const FLOOR = box([-20, -1, -20], [20, 0, 20]);
/** Une façade au nord de la rue */
const WALL = box([-20, 0, -8], [20, 12, -6]);

/** Le joueur dans la rue, elle au pied du mur ou à `at` */
function street(
  { x = 0, y = 4.5, z = -5.98 } = {},
  blocks: readonly Block[] = [FLOOR, WALL],
  seed = 5,
) {
  const spot = { x: 0, y: 0, z: 0, yaw: 0 };
  const room = {
    ...{ id: KARAOKE.id, blocks, targets: [] },
    ...{ spawn: spot, spawns: [spot], pickups: [], kits: [] },
  } as unknown as Room;
  const world = createWorld(room, {
    ...{ bots: [{ name: "v", cast: "filandre" as const }], seed },
    rules: { mode: "horde" },
  });
  const { me } = world;
  const foe = world.fighters.find((f) => f !== me)!;
  const due = { ...noOne(), personne: 1 };
  Object.assign(world.siege!, { wave: 9, resting: false, wait: 999, due });
  revive(foe, { x, y, z, yaw: 0 });
  Object.assign(foe, { safe: 0, health: 1000, since: 5 });
  revive(me, spot);
  me.safe = 0;
  const log: WorldEvent[] = [];
  const emit = (event: WorldEvent) => log.push(event);
  const go = (seconds: number, each = () => {}, input = still) => {
    for (let i = 0; i < Math.round(seconds / DT); i++) {
      stepWorld(world, input, DT, emit);
      each();
    }
  };
  const until = (type: WorldEvent["type"], most = 12) => {
    for (let i = 0; i < most / DT; i++) {
      if (log.some((event) => event.type === type)) {
        return true;
      }
      stepWorld(world, still, DT, emit);
    }
    return false;
  };
  const count = (type: WorldEvent["type"]) =>
    log.filter((event) => event.type === type).length;
  return { world, me, foe, log, go, until, count };
}

const aim = (
  { me }: World,
  { x, y, z }: { x: number; y: number; z: number },
) => {
  const from = { x: me.body.x, y: me.body.y + 1.6, z: me.body.z };
  const [dx, dy, dz] = [x - from.x, y - from.y, z - from.z];
  const far = Math.hypot(dx, dy, dz);
  return { ...from, dx: dx / far, dy: dy / far, dz: dz / far };
};

describe("la toile de Veuve Filandre", () => {
  const web = new Web([FLOOR, WALL, box([-4, 3, -6], [4, 3.3, 2])]);

  it("couvre le sol, les murs et les plafonds, reliés entre eux", () => {
    const [ground, high, under] = [
      { x: 6.5, y: 0, z: 5.5 },
      { x: 6.5, y: 7.5, z: -6 },
      { x: 0.5, y: 3, z: -1.5 },
    ].map((at) => web.closest(at)) as [number, number, number];
    expect(web.holds[high]!.n.z).toBe(1);
    expect(web.holds[under]!.n.y).toBe(-1);
    const out: number[] = [];
    expect(web.path(ground, high, out)).toBe(true);
    expect(web.path(high, under, out)).toBe(true);
    expect(out.length).toBeGreaterThan(3);
  });

  it("retrouve la surface qui la porte", () => {
    expect(web.upAt({ x: 6.5, y: 5.2, z: -5.98 })).toMatchObject({ z: 1 });
    expect(web.upAt({ x: 1, y: 0, z: 6 })).toMatchObject({ y: 1 });
  });

  it("sait où elle a la place de poser ses doigts", () => {
    const at = (x: number, y: number) =>
      web.holds[web.closest({ x, y, z: -6 })]!;
    expect(web.broad(at(10.5, 6.5))).toBe(true);
    expect(web.broad(at(19.6, 11.6))).toBe(false);
  });

  it("relie tous les coins de Karaoké-chō", () => {
    const real = new Web(KARAOKE.blocks);
    const [first, ...rest] = KARAOKE.spawns.map((spot) => real.closest(spot));
    const out: number[] = [];
    rest.forEach((one) => expect(real.path(first!, one, out)).toBe(true));
  });

  it("n'entre pas par un passage qu'un talisman ferme, mais garde la façade", () => {
    const wall = [
      box([-20, 0, -8], [-1, 12, -7]),
      box([1, 0, -8], [20, 12, -7]),
    ];
    const top = box([-1, 2.4, -8], [1, 12, -7]);
    const side = [
      ...[box([-20, 0, -20], [-19, 12, -8]), box([19, 0, -20], [20, 12, -8])],
      ...[box([-20, 0, -20], [20, 12, -19]), box([-20, 11, -20], [20, 12, -7])],
    ];
    let shut = false;
    const ward = {
      ...({ min: [-1, 0, -7.8], max: [1, 2.4, -7.2] } as const),
      shut: () => shut,
    } as const;
    const one = new Web([FLOOR, ...wall, top, ...side], [ward]);
    const [out, inside, high] = [
      { x: 0.5, y: 0, z: 2.5 },
      { x: 0.5, y: 0, z: -12.5 },
      { x: 0.5, y: 6.5, z: -7 },
    ].map((at) => one.closest(at)) as [number, number, number];
    const path: number[] = [];
    expect(one.path(out, inside, path)).toBe(true);
    shut = true;
    expect(one.path(out, inside, path)).toBe(false);
    expect(one.path(out, high, path)).toBe(true);
  });

  it("ne se construit que là où elle vient", () => {
    expect(street().world.web).not.toBeNull();
    expect(createWorld(KARAOKE, { bots: ["pepin"] }).web).toBeNull();
    expect(WARDS.length).toBeGreaterThan(0);
  });
});

describe("Veuve Filandre", () => {
  it("court sur le mur sans le quitter, et sans tomber", () => {
    const { world, foe, go } = street();
    foe.stunt!.wait = 99;
    let [most, far] = [0, 0];
    let before = { ...foe.body };
    go(8, () => {
      const { x, y, z } = foe.body;
      const step = Math.hypot(x - before.x, y - before.y, z - before.z);
      most = Math.max(most, step);
      far += step;
      before = { ...foe.body };
      const near = world.web!.closest(foe.body);
      const hold = world.web!.holds[near]!;
      expect(Math.hypot(hold.x - x, hold.y - y, hold.z - z)).toBeLessThan(1.2);
    });
    expect(far).toBeGreaterThan(6);
    // (jamais de saut)
    expect(most).toBeLessThan(0.3);
  });

  it("se suspend au-dessus de sa proie, puis l'écrase", () => {
    const { me, foe, go, until } = street();
    const full = me.health;
    expect(until("dangle")).toBe(true);
    go(WEAVE.drop.swing + 0.1);
    expect(plungeOf(foe)).toBe("hang");
    expect(foe.body.y).toBeGreaterThan(3);
    expect(Math.hypot(foe.body.x, foe.body.z)).toBeLessThan(0.1);
    expect(shadeOf(foe)!.grown).toBeLessThan(0.3);
    expect(me.health).toBe(full);
    go(WEAVE.drop.land);
    expect(foe.body.y).toBeCloseTo(0, 1);
    expect(me.health).toBeLessThan(full - 15);
  });

  it("rate celui qui sort de son ombre", () => {
    const { me, go, until } = street();
    const full = me.health;
    until("dangle");
    go(WEAVE.drop.swing + 0.3);
    me.body.x = 3;
    go(1.2);
    expect(me.health).toBe(full);
  });

  it("un tir dans son fil la fait tomber sur le dos, le ventre offert", () => {
    const { world, me, foe, go, until, count } = street();
    until("dangle");
    go(WEAVE.drop.swing + 0.2);
    const [low] = stringOf(foe)!;
    // (de côté : on le voit au-dessus d'elle)
    me.body.x = 4;
    const ray = aim(world, { ...low, y: low.y + 1 });
    const hit = trace(world, me, ray, 40)!;
    expect(hit).toMatchObject({ fighter: foe, zone: "arm" });
    const full = me.health;
    me.body.yaw = Math.atan2(-ray.dx, -ray.dz);
    me.body.pitch = Math.asin(ray.dy);
    const input = { ...still, yaw: me.body.yaw, pitch: me.body.pitch };
    go(DT, () => {}, { ...input, fire: true });
    expect(count("daze")).toBe(1);
    go(0.6);
    expect(foe.body.y).toBeCloseTo(0, 1);
    const belly = trace(world, me, aim(world, { x: 0, y: 0.5, z: 0 }), 40)!;
    expect(belly).toMatchObject({ fighter: foe, zone: "torso" });
    expect(me.health).toBe(full);
    go(WEAVE.daze + WEAVE.up);
    expect(foe.stunt!.daze).toBeNull();
  });

  it("on la touche sur son mur là où on la voit", () => {
    const { world, me, foe } = street();
    foe.stunt!.wait = 99;
    foe.body.up = { x: 0, y: 0, z: 1 };
    // (sa tête sort du mur, à l'horizontale)
    const head = { x: 0, y: 4.5, z: -5.98 + 1.72 };
    const ray = aim(world, head);
    const hit = trace(world, me, ray, 40);
    expect(hit).toMatchObject({ fighter: foe });
    // (debout au même endroit, sa tête serait plus haut)
    const upright = aim(world, { x: 0, y: 6.2, z: -5.9 });
    expect(trace(world, me, upright, 40)?.fighter ?? null).toBeNull();
  });

  describe("son fil", () => {
    /** Un préau bas : pas la place de se suspendre */
    const low = [FLOOR, WALL, box([-20, 2.6, -5], [20, 3, 6])];
    const silk = () => {
      const one = street({ x: 0.5, y: 1.5, z: -5.98 }, low);
      expect(one.until("silk")).toBe(true);
      return one;
    };

    it("ralentit de moitié celui qu'il prend", () => {
      const { me, go, count } = silk();
      go(0.5);
      expect(count("snare")).toBe(1);
      expect(me.snared).toBeGreaterThan(1.5);
      expect(me.body.pace).toBeCloseTo(WEAVE.slow, 5);
      me.safe = 99;
      go(WEAVE.snare);
      expect(me.body.pace).toBe(1);
    });

    it("manque celui qui s'écarte", () => {
      const { me, go, count } = silk();
      me.body.x += 2.5;
      go(0.5);
      expect(count("snare")).toBe(0);
      expect(me.snared).toBe(0);
    });
  });

  it("touche le sol comme tout le monde quand rien ne la porte", () => {
    const { foe, go } = street({ x: 3, y: 0, z: 3 });
    foe.stunt!.wait = 99;
    foe.body.pace = 0;
    go(DT);
    expect(foe.body.up).toEqual(UP);
  });
});
