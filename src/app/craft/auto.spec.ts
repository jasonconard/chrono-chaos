import { Nav } from "../sim/nav";
import { fillPoints } from "./auto";
import type { Blueprint, Hall, Place } from "./blueprint";
import { buildRoom } from "./build-room";
import { MODULES } from "./modules";
import { SAMPLES } from "./samples";
import { GUSTAVE } from "./sample-small";
import { place, turned } from "./stamp";

const room = (
  x: number,
  z: number,
  w: number,
  d: number,
  more: Partial<Hall> = {},
): Hall => ({ x, z, w, d, dress: "saloon", ...more });
const plan = (
  halls: readonly Hall[],
  more: Partial<Blueprint> = {},
): Blueprint => ({
  ...{ version: 1, name: "essai", halls, spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 20, d: 20 },
  ...more,
});
const bare = (from: Blueprint): Blueprint => ({
  ...{ ...from, spawns: [], arms: [], kits: undefined },
});
const points = ({ spawns, arms, kits = [] }: Blueprint) => [
  ...[...spawns, ...arms, ...kits],
];
const inside = ({ x, z, level = 0 }: Place, hall: Hall) =>
  level === (hall.level ?? 0) &&
  x > hall.x &&
  x < hall.x + hall.w &&
  z > hall.z &&
  z < hall.z + hall.d;

/** Ce qui ne s'atteint pas à pied, aller et retour, depuis le premier départ */
function lost(plan: Blueprint) {
  const { blocks, leap, home, spawns, pickups, kits = [] } = buildRoom(plan);
  const nav = new Nav(blocks, leap, home);
  const [first, ...rest] = [...spawns, ...pickups, ...kits];
  return rest.filter(
    (spot) =>
      !nav.walkable(spot.x, spot.z, spot.y) ||
      !nav.path(first!, spot, []) ||
      !nav.path(spot, first!, []),
  );
}
const slots = ({ arms }: Blueprint) =>
  [...new Set(arms.map(({ slot }) => slot))].sort();

describe("placer les points tout seul", () => {
  for (const [name, from] of [
    ["une petite carte", bare(GUSTAVE)],
    ["un terrain nu", plan([])],
    ["la carte moyenne", bare(SAMPLES.moyenne)],
  ] as const) {
    it(`remplit ${name}`, () => {
      const { plan: full } = fillPoints(from);
      const { spawns, arms, kits = [] } = full;
      expect(spawns.length).toBeGreaterThanOrEqual(6);
      expect(arms.length).toBeGreaterThanOrEqual(4);
      expect(arms.length).toBeLessThanOrEqual(12);
      expect(kits.length).toBeGreaterThanOrEqual(2);
      expect(kits.length).toBeLessThanOrEqual(6);
      expect(new Set(kits.map(({ gives }) => gives)).size).toBe(2);
      expect(slots(full)).toEqual([2, 3, 4, 5]);
      expect(lost(full)).toEqual([]);
      spawns.forEach((a, k) => {
        for (const b of spawns.slice(k + 1)) {
          const up = ((a.level ?? 0) - (b.level ?? 0)) * 3.8;
          expect(Math.hypot(a.x - b.x, a.z - b.z, up)).toBeGreaterThan(3.99);
        }
      });
      // Rien au même endroit
      const all = points(full).map(
        ({ x, z, level = 0 }) => `${x},${z},${level}`,
      );
      expect(new Set(all).size).toBe(all.length);
    });
  }

  it("met une arme dans chaque salle où l'on entre", () => {
    const { plan: full, lonely } = fillPoints(bare(GUSTAVE));
    expect(lonely).toEqual([]);
    for (const hall of GUSTAVE.halls) {
      expect(full.arms.some((arm) => inside(arm, hall))).toBe(true);
    }
  });

  it("laisse de côté une salle fermée, et la signale", () => {
    const closed = room(3, 3, 6, 6);
    const { plan: full, lonely } = fillPoints(
      plan([room(11, 3, 6, 6, { walls: { s: "door" } }), closed]),
    );
    expect(lonely).toEqual([1]);
    expect(points(full).some((spot) => inside(spot, closed))).toBe(false);
  });

  it("n'enferme personne dans une cave sans escalier, ni à l'étage", () => {
    const cellar = room(1, 1, 18, 18, { level: -1, dress: "cellar" });
    const loft = room(4, 4, 6, 6, { level: 1 });
    const { plan: full, lonely } = fillPoints(
      plan([cellar, room(4, 4, 6, 6, { walls: { s: "door" } }), loft]),
    );
    expect(lonely).toEqual([0, 2]);
    expect(points(full).every(({ level = 0 }) => level === 0)).toBe(true);
    expect(lost(full)).toEqual([]);
  });

  it("place tout dans une seule salle fermée, sans terrain", () => {
    for (const size of [4, 8]) {
      const only = room(0, 0, size, size);
      const { plan: full, lonely } = fillPoints(
        plan([only], { ground: undefined }),
      );
      expect(lonely).toEqual([]);
      expect(full.spawns.length).toBeGreaterThan(0);
      expect(slots(full)).toEqual([2, 3, 4, 5]);
      expect(full.kits!.length).toBeGreaterThanOrEqual(2);
      expect(points(full).every((spot) => inside(spot, only))).toBe(true);
      expect(lost(full)).toEqual([]);
    }
  });

  it("ne touche pas à ce qui est posé, et complète le reste", () => {
    const { plan: same } = fillPoints(SAMPLES.moyenne);
    expect(same).toEqual(SAMPLES.moyenne);
    const some: Blueprint = {
      ...bare(GUSTAVE),
      spawns: [{ x: 9, z: 18.8 }],
      arms: [{ x: 9, z: 6.4, slot: 3 }],
    };
    const { plan: full } = fillPoints(some);
    expect(full.spawns[0]).toEqual(some.spawns[0]);
    expect(full.spawns.length).toBeGreaterThanOrEqual(6);
    expect(full.arms[0]).toEqual(some.arms[0]);
    // (une arme par emplacement absent, pas davantage)
    expect(full.arms).toHaveLength(4);
    expect(slots(full)).toEqual([2, 3, 4, 5]);
  });

  it("remplit une carte faite des huit modules", () => {
    let built = plan([], { ground: { x: 0, z: 0, w: 40, d: 30 } });
    const spots: Readonly<Record<string, readonly [number, number]>> = {
      ...{ petite: [2, 2], grande: [8, 2], couloir: [2, 12] },
      ...{ angle: [12, 12], escalier: [10, 3], hall: [20, 2] },
      ...{ cour: [30, 12], cave: [30, 2] },
    };
    const town = MODULES.filter(({ id }) => id in spots);
    for (const { id, stamp, sunk } of town) {
      const [x, z] = spots[id]!;
      const level = sunk ? -1 : 0;
      // (dans la longueur : deux cases libres à chaque bout de l'escalier)
      const laid = id === "escalier" ? turned(stamp) : stamp;
      const outcome = place(built, laid, { x, z, level });
      expect(outcome, id).toHaveProperty("plan");
      built = (outcome as { plan: Blueprint }).plan;
    }
    const { plan: full, lonely } = fillPoints(built);
    expect(lost(full)).toEqual([]);
    // La mezzanine et la cave ont leur escalier : on va partout
    expect(lonely).toEqual([]);
  });

  it("ne met rien dans un recoin d'où l'on ne ressort pas", () => {
    // (une estrade de comptoirs : on la monte par l'ouest, on en saute à l'est)
    const step = (x: number, scale: number) => ({
      ...{ piece: "comptoir", x, z: 2, turn: 90, scale },
    });
    const trap = plan([room(0, 0, 14, 4)], {
      ground: undefined,
      things: [
        ...[step(5.5, 0.4), step(5.8, 0.4), step(6.1, 0.4), step(6.45, 0.4)],
        ...[step(6.9, 0.8), step(7.5, 0.8), step(8, 0.8)],
        ...[step(8.6, 1), step(9.2, 1)],
      ],
    });
    const { blocks, home } = buildRoom(trap);
    const nav = new Nav(blocks, undefined, home);
    const [west, east] = [-5, 5].map((x) => ({ x, y: 0, z: 0 }));
    expect(nav.path(west!, east!, [])).toBe(true);
    expect(nav.path(east!, west!, [])).toBe(false);
    const { plan: full } = fillPoints(trap);
    expect(points(full).length).toBeGreaterThan(9);
    expect(points(full).every(({ x }) => x < 10)).toBe(true);
  });

  it("ne trouve rien sur une carte vide, ni sur un sol trop petit", () => {
    const empty = plan([], { ground: undefined });
    expect(fillPoints(empty)).toEqual({ plan: empty, lonely: [] });
    expect(buildRoom(empty).spawns).toEqual([]);
    const tiny = fillPoints(plan([room(3, 3, 2, 2)], { ground: undefined }));
    expect(tiny.plan.spawns.length).toBeGreaterThan(0);
  });
});
