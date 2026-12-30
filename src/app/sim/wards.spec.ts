import { revive } from "./fighter";
import { noOne } from "./horde";
import { KARAOKE } from "./karaoke";
import { Nav } from "./nav";
import { type Block, type Room, facing } from "./room";
import { WARD, type WardSpot, stick } from "./wards";
import { type WorldEvent, createWorld, restart, stepWorld } from "./world";

const DT = 1 / 60;
const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};
const slab = (min: Block["min"], max: Block["max"]): Block => ({
  ...{ look: "plank" as const, min, max },
});
const gate = (x: number): WardSpot => ({
  ...{ x, y: 0, z: -5, along: "x", wide: 2, high: 3 },
  marks: [],
});

/** Deux moitiés que sépare un mur, percé de deux passages : les yōkai au nord, nous au sud */
function hall({ doors = 2, foe: cast = "personne" as const } = {}) {
  const high = 4;
  const room = {
    ...{ id: "karaoke", targets: [], pickups: [], kits: [] },
    ...{ spawn: facing(4, 0, 4), spawns: [facing(4, 0, 4)] },
    blocks: [
      slab([-10, -1, -14], [10, 0, 10]),
      slab([-10, 0, -5.2], [-6, high, -4.8]),
      slab([-4, 0, -5.2], [4, high, -4.8]),
      slab([6, 0, -5.2], [10, high, -4.8]),
      ...(doors === 1 ? [slab([-6, 0, -5.2], [-4, high, -4.8])] : []),
      ...[-10.4, 10].map((x) => slab([x, -1, -14], [x + 0.4, high, 10])),
    ],
    hordes: [{ from: 1, line: "Ici", spots: [{ x: 0, y: 0, z: -12 }] }],
    wards: [gate(5), gate(-5)],
    charms: [
      { x: 0, y: 0, z: 0 },
      { x: 3, y: 0, z: 8 },
    ],
  } as unknown as Room;
  const world = createWorld(room, {
    ...{ bots: [{ name: "x", cast }], rules: { mode: "horde" }, seed: 5 },
  });
  const { me } = world;
  const foe = world.fighters.find((f) => f !== me)!;
  const log: WorldEvent[] = [];
  const emit = (event: WorldEvent) => void log.push(event);
  const go = (seconds: number, input: object = {}, each = () => {}) => {
    for (let i = 0; i < seconds / DT; i++) {
      stepWorld(world, { ...still, ...input }, DT, emit);
      each();
    }
  };
  /** Une vague en cours, ce yōkai derrière le mur et le joueur devant */
  const fight = () => {
    Object.assign(world.siege!, {
      ...{ wave: 1, resting: false, wait: 999 },
      due: { ...noOne(), personne: 1 },
    });
    revive(foe, { x: 5, y: 0, z: -9, yaw: Math.PI });
    Object.assign(foe, { safe: 0, health: 1000, since: 5 });
    revive(me, { x: 5, y: 0, z: 2, yaw: 0 });
    Object.assign(me, { safe: 0, health: 1e6 });
  };
  const types = () => log.map(({ type }) => type);
  return { world, wards: world.wards!, me, foe, log, emit, go, fight, types };
}

describe("les talismans", () => {
  it("n'existent qu'en horde, là où la carte leur fait une place", () => {
    expect(hall().world.wards?.spots.length).toBe(2);
    const world = createWorld(KARAOKE, { bots: ["rosa"] });
    expect(world.wards).toBeNull();
  });

  it("en pose un par terre au premier répit, puis à chaque suivant", () => {
    const { world, wards, me, go, types } = hall();
    revive(me, { x: -8, y: 0, z: 6, yaw: 0 });
    go(0.1);
    expect(types().filter((type) => type === "offer")).toHaveLength(1);
    expect(wards.at).toBeGreaterThanOrEqual(0);
    const { x, z } = wards.places[wards.at]!;
    Object.assign(me.body, { x, z });
    go(0.1);
    expect([me.charms, wards.at]).toEqual([1, -1]);
    expect(types()).toContain("charm");
    go(1);
    expect(wards.at).toBe(-1);
    // (la vague finit)
    Object.assign(me.body, { x: -8, z: 6 });
    Object.assign(world.siege!, { wave: 1, resting: false, wait: 999 });
    world.siege!.due = noOne();
    go(0.1);
    expect(wards.at).toBeGreaterThanOrEqual(0);
  });

  it("ne se portent qu'à deux, et jamais par un yōkai", () => {
    const { wards, me, foe, go, fight } = hall();
    fight();
    const [place] = wards.places;
    wards.at = 0;
    me.charms = WARD.most;
    Object.assign(me.body, { x: place!.x, z: place!.z });
    Object.assign(foe.body, { x: place!.x, z: place!.z });
    go(0.1);
    expect([me.charms, foe.charms, wards.at]).toEqual([WARD.most, 0, 0]);
  });

  it("se collent avec le bouton d'action, face au passage", () => {
    const { wards, me, go, fight, types } = hall();
    fight();
    Object.assign(me.body, { x: 5, z: -4 });
    go(DT, { use: true });
    // (les mains vides, rien)
    expect(wards.spots[0]!.open).toBe(true);
    me.charms = 1;
    go(DT, { use: true, yaw: Math.PI });
    // (dos au passage non plus)
    expect(wards.spots[0]!.open).toBe(true);
    go(DT, { use: true });
    expect(wards.spots[0]!.open).toBe(false);
    expect(me.charms).toBe(0);
    expect(types()).toContain("seal");
    // (un second au même endroit serait perdu)
    me.charms = 1;
    go(DT, { use: true });
    expect(me.charms).toBe(1);
  });

  it("arrêtent les yōkai, qui font le tour, et laissent passer les joueurs", () => {
    const { world, me, foe, go, fight, emit } = hall();
    fight();
    me.charms = 1;
    stick(world, 0, me, emit);
    let through = false;
    go(8, {}, () => {
      const { x, z } = foe.body;
      through ||= x > 0 && Math.abs(z + 5) < 0.35;
    });
    expect(through).toBe(false);
    // (il est arrivé quand même, par l'autre passage)
    expect(foe.body.z).toBeGreaterThan(-4);
    revive(me, { x: 5, y: 0, z: -3, yaw: 0 });
    go(1, { moveY: 1 });
    expect(me.body.z).toBeLessThan(-6);
  });

  it("arrêtent même un yōkai lancé, et ses griffes", () => {
    const { world, me, foe, go, fight, emit, types } = hall();
    fight();
    me.charms = 1;
    stick(world, 0, me, emit);
    Object.assign(me.body, { x: 5, z: -4.4 });
    Object.assign(foe.body, { x: 5, z: -5.8 });
    go(0.1, {}, () => (foe.body.vz = 12));
    expect(foe.body.z).toBeLessThan(-5.3);
    expect(types()).not.toContain("claw");
  });

  it("brûlent en 25 s, puis le passage se rouvre", () => {
    const { world, wards, me, foe, go, fight, emit, types } = hall();
    fight();
    foe.alive = false;
    me.charms = 1;
    stick(world, 0, me, emit);
    expect(wards.spots[0]!.left).toBe(WARD.time);
    go(WARD.time - 0.5);
    expect(wards.spots[0]!.open).toBe(false);
    go(1);
    expect(wards.spots[0]!.open).toBe(true);
    expect(types()).toContain("lapse");
  });

  it("refusent de fermer le dernier chemin, sans se perdre", () => {
    const { world, wards, me, fight, emit, log } = hall();
    fight();
    me.charms = 2;
    expect(stick(world, 0, me, emit)).toBe(true);
    expect(stick(world, 1, me, emit)).toBe(false);
    expect(me.charms).toBe(1);
    expect(wards.spots[1]!.open).toBe(true);
    expect(log.at(-1)).toEqual({ type: "refuse", by: me, at: 1 });
    const alone = hall({ doors: 1 });
    alone.fight();
    alone.me.charms = 1;
    expect(stick(alone.world, 0, alone.me, alone.emit)).toBe(false);
  });

  it("repartent de zéro avec la partie", () => {
    const { world, wards, me, fight, emit } = hall();
    fight();
    me.charms = 2;
    stick(world, 0, me, emit);
    restart(world);
    expect(me.charms).toBe(0);
    expect(wards.spots.every(({ open, left }) => open && left === 0)).toBe(
      true,
    );
    expect(wards.at).toBe(-1);
  });
});

describe("les talismans de Karaoké-chō", () => {
  const { wards = [], charms = [] } = KARAOKE;
  const world = createWorld(KARAOKE, {
    ...{ bots: [{ name: "x", cast: "personne" }], rules: { mode: "horde" } },
  });
  const nav = new Nav(KARAOKE.blocks);
  const street = { x: 0.3, y: -0.12, z: 0.3 };

  it("ont huit emplacements, un cadre de papier de chaque côté", () => {
    expect(wards.length).toBe(8);
    for (const { x, y, z, marks } of wards) {
      expect(nav.path(street, { x, y, z }, [])).toBe(true);
      expect(marks.length).toBe(2);
      for (const mark of marks) {
        const [dx, dz] = [Math.sin(mark.yaw), Math.cos(mark.yaw)];
        const solid = (far: number) =>
          KARAOKE.blocks.some(
            ({ min, max }) =>
              mark.x + dx * far > min[0] &&
              mark.x + dx * far < max[0] &&
              mark.y > min[1] &&
              mark.y < max[1] &&
              mark.z + dz * far > min[2] &&
              mark.z + dz * far < max[2],
          );
        // (contre un mur, et tourné vers le vide)
        expect([x, z, solid(-0.1), solid(0.1)]).toEqual([x, z, true, false]);
      }
    }
  });

  it("peuvent chacun servir seul", () => {
    const { me } = world;
    wards.forEach((_, at) => {
      me.charms = 1;
      expect([at, stick(world, at, me, () => {})]).toEqual([at, true]);
      Object.assign(world.wards!.spots[at]!, { open: true, left: 0 });
    });
  });

  it("se ramassent là où l'on va et d'où l'on revient à pied", () => {
    expect(charms.length).toBeGreaterThanOrEqual(8);
    for (const one of charms) {
      const y = nav.heightAt(one.x, one.z, one.y + 0.1);
      expect([one, y.toFixed(2)]).toEqual([one, one.y.toFixed(2)]);
      expect(nav.path(street, one, []) && nav.path(one, street, [])).toBe(true);
    }
  });

  it("ne sont jamais posés sur un soin, une arme ou un bonus", () => {
    const { kits = [], pickups, boosts = [] } = KARAOKE;
    for (const one of charms) {
      const gaps = [...kits, ...pickups, ...boosts]
        .filter(({ y }) => Math.abs(y - one.y) < 1)
        .map(({ x, z }) => Math.hypot(x - one.x, z - one.z));
      expect([one, Math.min(...gaps) > 1.8]).toEqual([one, true]);
    }
  });

  it("font faire le tour par l'étage du dessus quand trois brûlent", () => {
    const { me } = world;
    const foe = world.fighters.find((f) => f !== me)!;
    Object.assign(world.siege!, {
      ...{ wave: 1, resting: false, wait: 999 },
      due: { ...noOne(), personne: 1 },
    });
    revive(me, { x: -9, y: 3.4, z: -6.4, yaw: 0 });
    revive(foe, { x: -2.5, y: 0, z: -14.8, yaw: 0 });
    Object.assign(foe, { safe: 0, health: 1e6, since: 5 });
    const shut = [0, 2, 4].map((at) => world.wards!.spots[at]!);
    let [crossed, met, high] = [false, false, 0];
    for (let i = 0; i < 90 / DT && !met; i++) {
      shut.forEach((ward) => Object.assign(ward, { open: false, left: 9 }));
      Object.assign(me, { safe: 1e6, health: 100 });
      stepWorld(world, still, DT, () => {});
      const { x, y, z } = foe.body;
      high = Math.max(high, y);
      crossed ||= shut.some(
        (ward) =>
          Math.hypot(x - ward.x, z - ward.z) < 0.3 && Math.abs(y - ward.y) < 1,
      );
      met = Math.hypot(x - me.body.x, z - me.body.z) < 1.6 && y > 3;
    }
    expect([crossed, met]).toEqual([false, true]);
    expect(high).toBeGreaterThan(6);
  }, 60_000);
});
