import type { CastId } from "../sim/cast";
import { MANOR } from "../sim/manor";
import type { Room } from "../sim/room";
import { type Rules, type WorldEvent, createWorld } from "../sim/world";
import { type Blip, RADAR, Radar } from "./radar";

const FLOOR = { look: "plank", min: [-20, -1, -20], max: [20, 0, 20] };

/** Moi au centre, tourné vers -z ; un autre à (x, z), immobile */
function scene(
  x: number,
  z: number,
  rules: Partial<Rules> = {},
  bots: CastId[] = ["rosa"],
) {
  const spot = { x: 0, y: 0, z: 0, yaw: 0 };
  const room = {
    ...{ id: MANOR.id, blocks: [FLOOR], targets: [], kits: [], pickups: [] },
    ...{ spawn: spot, spawns: [spot, { ...spot, z: -15 }] },
    areas: [{ x: 60, y: 0, z: 0 }],
  } as unknown as Room;
  const world = createWorld(room, { bots, rules });
  const { me } = world;
  const other = world.fighters[1]!;
  Object.assign(me.body, { x: 0, y: 0, z: 0, yaw: 0, vx: 0, vz: 0 });
  Object.assign(other.body, { x, y: 0, z, vx: 0, vz: 0 });
  const radar = new Radar();
  const see = (dt = 1 / 60): Blip[] => [...radar.step(world, me, dt)];
  const foes = (dt?: number) => see(dt).filter(({ kind }) => kind === "foe");
  const shot = () =>
    radar.hear({ type: "shot", by: other, hit: null, down: false });
  return { world, me, other, radar, see, foes, shot };
}

describe("le radar", () => {
  it("ne trahit pas un adversaire immobile, accroupi ou lointain", () => {
    const { other, foes } = scene(0, -8);
    expect(foes()).toEqual([]);
    other.body.vz = 2.8;
    expect(foes()).toEqual([]);
    other.body.vz = 6.5;
    expect(foes()).toHaveLength(1);
    const far = scene(0, -(RADAR.steps + 2));
    far.other.body.vz = 6.5;
    expect(far.foes()).toEqual([]);
  });

  it("montre d'où l'on tire, puis l'efface sans suivre", () => {
    const { other, foes, shot } = scene(0, -20);
    shot();
    const [first] = foes();
    expect(first).toMatchObject({ x: 0, y: 20 / RADAR.range });
    expect(first!.force).toBeGreaterThan(0.9);
    other.body.x = 15;
    const [later] = foes(RADAR.fade / 2);
    expect(later!.x).toBe(0);
    expect(later!.force).toBeLessThan(0.6);
    expect(foes(RADAR.fade)).toEqual([]);
  });

  it("met devant en haut, et la droite à droite", () => {
    const { me, foes, shot } = scene(10, 0);
    shot();
    expect(foes()[0]!.x).toBeCloseTo(10 / RADAR.range);
    // (tourné vers lui : il est devant)
    me.body.yaw = -Math.PI / 2;
    const [ahead] = foes();
    expect(ahead!.x).toBeCloseTo(0);
    expect(ahead!.y).toBeCloseTo(10 / RADAR.range);
  });

  it("une corde qui claque s'entend de moins loin qu'un tir", () => {
    const loose = (far: number) => {
      const { radar, other, foes } = scene(0, -far);
      const event = { type: "loose", by: other } as unknown as WorldEvent;
      radar.hear(event);
      return foes().length;
    };
    expect(loose(RADAR.quiet - 1)).toBe(1);
    expect(loose(RADAR.quiet + 1)).toBe(0);
    const { foes, shot } = scene(0, -(RADAR.range + 1));
    shot();
    expect(foes()).toEqual([]);
  });

  it("montre toujours les siens, au bord s'ils sont loin", () => {
    const { world, me, see } = scene(0, -90, { mode: "teams" });
    world.fighters[1]!.camp = me.camp;
    const [mate] = see();
    expect(mate).toMatchObject({ kind: "ally", x: 0, y: 1 });
  });

  it("montre l'objectif du mode", () => {
    const { see } = scene(0, -8, { mode: "zones" });
    expect(see()).toEqual([
      expect.objectContaining({ kind: "goal", x: 1, y: 0 }),
    ]);
  });

  it("montre le talisman qui attend, si on peut encore le prendre", () => {
    const { world, me, see } = scene(0, -90);
    const wards = {
      at: 0,
      due: false,
      spots: [],
      places: [{ x: 0, y: 0, z: -8 }],
    };
    Object.assign(world, { wards });
    expect(see()).toEqual([expect.objectContaining({ kind: "goal" })]);
    me.charms = 2;
    expect(see()).toEqual([]);
    me.charms = 0;
    wards.at = -1;
    expect(see()).toEqual([]);
  });

  it("dit qui est au-dessus ou au-dessous", () => {
    const { other, foes, shot } = scene(0, -8);
    other.body.y = 4;
    shot();
    expect(foes()[0]!.level).toBe(1);
  });

  it("oublie un mort, et tout d'une partie à l'autre", () => {
    const { other, foes, shot, radar } = scene(0, -8);
    shot();
    other.alive = false;
    expect(foes()).toEqual([]);
    other.alive = true;
    shot();
    radar.clear();
    expect(foes()).toEqual([]);
  });
});
