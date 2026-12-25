import type { Blueprint, Mound, Ramp } from "./blueprint";
import { HIGHS, LANDS, type LandKind, SIDES } from "./blueprint";
import { conflictOf } from "./conflicts";
import { readBlueprint } from "./read";
import {
  brushed,
  dropLand,
  flattened,
  landAt,
  putLand,
  settleFence,
  settleMound,
  settlePool,
  settleRamp,
} from "./sculpt";

/** Des nombres de 0 à 1, toujours les mêmes pour cette graine */
function draws(seed: number): () => number {
  let state = seed;
  return () => (state = (state * 48271) % 2147483647) / 2147483647;
}

/** Une carte déjà meublée et bâtie, au sol et sur un plateau d'un étage */
const start: Blueprint = {
  ...{ version: 1, name: "Au hasard" },
  ground: { x: 0, z: 0, w: 60, d: 50 },
  mounds: [{ x: 4, z: 30, w: 18, d: 16, high: 3.8 }],
  halls: [
    { x: 30, z: 20, w: 6, d: 6, dress: "saloon", walls: { s: "door" } },
    { x: 40, z: 6, w: 6, d: 6, level: -1, dress: "cellar" },
  ],
  houses: [
    { id: "bank", x: 6, z: 32, level: 1 },
    { id: "barber", x: 44, z: 30 },
  ],
  flights: [{ x: 30, z: 6, to: "n" }],
  things: Array.from({ length: 60 }, (_, k) => ({
    ...{ piece: k % 3 ? "tonneau" : "table-jeu" },
    ...{ x: 3 + ((k * 7) % 54), z: 3 + ((k * 11) % 24) },
    // (certains tout en haut de ce qu'une carte sait relire)
    ...(k % 5 ? {} : { y: 20 }),
  })),
  spawns: [
    { x: 3, z: 3 },
    { x: 18, z: 40, level: 1 },
  ],
  arms: [{ x: 25, z: 12, slot: 2 }],
};
const reread = (plan: Blueprint) =>
  readBlueprint(JSON.parse(JSON.stringify(plan)));

describe("sculpter au hasard, dedans et dehors", () => {
  it.each([3, 11, 29, 47])("se relit à l'identique (tirage %i)", (seed) => {
    const draw = draws(seed);
    const among = <T>(all: readonly T[]): T =>
      all[Math.floor(draw() * all.length)]!;
    /** De bien avant le terrain à bien après, au centimètre */
    const spot = () => ({ x: draw() * 100 - 20, z: draw() * 90 - 20 }) as const;
    const area = () => ({
      ...spot(),
      ...{ w: draw() * 14 - 1, d: draw() * 14 - 1 },
    });
    let plan = start;
    expect(reread(plan)).toEqual(plan);
    let put = 0;
    const gestures: readonly (() => void)[] = [
      () => {
        const but = among([undefined, 0, 1]);
        const old = but === undefined ? undefined : plan.mounds?.[but];
        const want = { ...area(), ...(old && draw() < 0.5 ? old : {}) };
        const high = among(HIGHS);
        const { mound, refusal } = settleMound(
          plan,
          { ...want, ...spot(), high } as Mound,
          old && but,
        );
        if (!refusal) {
          put++;
          plan = putLand(plan, "mound", mound, old && but);
        }
      },
      () => {
        const { ramp, refusal } = settleRamp(plan, {
          ...{ ...area(), to: among(SIDES) },
        } as Ramp);
        if (!refusal) {
          put++;
          plan = putLand(plan, "ramp", ramp);
        }
      },
      () => {
        const deep = draw() < 0.5 ? { deep: true as const } : {};
        const { pool, refusal } = settlePool(plan, { ...area(), ...deep });
        if (!refusal) {
          put++;
          plan = putLand(plan, "pool", pool);
        }
      },
      () => {
        const { fence, refusal } = settleFence(plan, {
          ...{ ...spot(), along: among(["x", "z"] as const) },
          long: draw() * 20 - 2,
        });
        if (!refusal) {
          put++;
          plan = putLand(plan, "fence", fence);
        }
      },
      () => {
        const what = among(["soft", "soft", "paint", "grass"] as const);
        const from = spot();
        const to = { x: from.x + draw() * 9 - 4, z: from.z + draw() * 9 - 4 };
        const value = Math.floor(draw() * 9) - 1;
        plan = brushed(plan, what, from, to, among([1, 2, 3] as const), value);
      },
      () => {
        const from = spot();
        const to = { x: from.x + draw() * 9 - 4, z: from.z + draw() * 9 - 4 };
        plan = flattened(plan, from, to, among([1, 2, 3] as const));
      },
      () => {
        const kind = among(Object.keys(LANDS) as LandKind[]);
        const { length } = plan[LANDS[kind]] ?? [];
        if (length > 6) {
          const at = Math.floor(draw() * length);
          plan = dropLand(plan, { kind, at }).plan;
        }
      },
    ];
    for (let k = 0; k < 250; k++) {
      among(gestures)();
      expect(conflictOf(plan)).toBeNull();
      expect(reread(plan)).toEqual(plan);
      const to = spot();
      const seen = landAt(plan, {
        ...{ from: [30, 40, 90], way: [to.x - 30, -40, to.z - 90] },
      });
      const pick = seen?.pick;
      expect(!pick || !!plan[LANDS[pick.kind]]![pick.at]).toBe(true);
      const { x = 1, z = 1 } = seen?.spot ?? {};
      expect(x >= 0 && z >= 0 && x <= 60 && z <= 50).toBe(true);
    }
    expect(put).toBeGreaterThan(20);
  });

  it("refuse ce qui n'est pas un nombre", () => {
    const nowhere = { x: NaN, z: 3, w: 4, d: Infinity };
    expect(settleMound(start, { ...nowhere, high: 1 }).refusal).toBe("edge");
    const fence = { x: NaN, z: 3, along: "x", long: 4 } as const;
    expect(settleFence(start, fence).refusal).toBe("edge");
    const from = { x: NaN, z: 3 };
    expect(brushed(start, "paint", from, from, 2, 1)).toBe(start);
    expect(flattened(start, from, from, 2)).toBe(start);
  });
});
