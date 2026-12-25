import type { Blueprint, Mound, Ramp } from "./blueprint";
import { conflictOf } from "./conflicts";
import { readBlueprint } from "./read";
import { reliefOf } from "./relief";
import {
  dropLand,
  pushedIn,
  putLand,
  settleFence,
  settleMound,
  settlePool,
  settleRamp,
} from "./sculpt";

const bare: Blueprint = {
  ...{ version: 1, name: "Vallon", halls: [], spawns: [], arms: [] },
  ground: { x: 0, z: 0, w: 40, d: 30 },
};
const map = (more: Partial<Blueprint>): Blueprint => ({ ...bare, ...more });
const mound = { x: 10, z: 8, w: 8, d: 8, high: 2 } as const;
const hall = { x: 20, z: 10, w: 6, d: 6, dress: "saloon" } as const;

describe("poser un plateau ou une fosse", () => {
  it("le garde tel quel quand il tient", () => {
    expect(settleMound(bare, mound)).toEqual({ mound, refusal: null });
    const pit = { ...mound, high: -3 } as const;
    expect(settleMound(bare, pit)).toEqual({ mound: pit, refusal: null });
  });

  it("le coupe au mètre du bord, qui reste plat", () => {
    const { mound: cut, refusal } = settleMound(bare, {
      ...{ x: -4, z: 20, w: 10, d: 20, high: 1 },
    });
    expect(refusal).toBeNull();
    expect(cut).toEqual({ x: 1, z: 20, w: 5, d: 9, high: 1 });
  });

  it("pousse dedans, à sa taille, celui qu'on déplace", () => {
    const plan = map({ mounds: [mound] });
    const { mound: slid } = settleMound(plan, { ...mound, x: -3, z: 27 }, 0);
    expect(slid).toEqual({ ...mound, x: 1, z: 21 });
    expect(pushedIn(bare, { ...mound, x: 90 })).toEqual({ ...mound, x: 31 });
  });

  it("dit pourquoi il ne peut pas : bord, trop étroit, trop de morceaux", () => {
    const why = (plan: Blueprint, want: Partial<Mound>, but?: number) =>
      settleMound(plan, { ...mound, ...want }, but).refusal;
    expect(why(bare, { x: 60 })).toBe("edge");
    expect(why(bare, { x: 38 })).toBe("edge");
    expect(why({ ...bare, ground: undefined }, {})).toBe("edge");
    expect(why(bare, { w: 1 })).toBe("narrow");
    const full = map({
      mounds: Array.from({ length: 300 }, () => ({ ...mound, w: 2, d: 2 })),
    });
    expect(why(full, {})).toBe("full");
    expect(why(full, { w: 2, d: 2 }, 12)).toBeNull();
  });

  it("ne passe ni sous une salle, un bâtiment, un escalier, ni dans une cave", () => {
    const under = (more: Partial<Blueprint>, want: Mound = mound) =>
      settleMound(map(more), want).refusal;
    const over = { ...mound, x: 18, z: 9 } as const;
    expect(under({ halls: [hall] }, over)).toBe("hall");
    expect(under({ houses: [{ id: "bank", x: 11, z: 9 }] })).toBe("house");
    expect(under({ flights: [{ x: 12, z: 9, to: "n" }] })).toBe("flight");
    // (deux cases libres au pied d'un escalier)
    expect(under({ flights: [{ x: 12, z: 1, to: "n" }] })).toBe("flight");
    const cellar = { ...hall, x: 11, z: 9, level: -1 };
    const pit = { ...mound, high: -1 } as const;
    expect(under({ halls: [cellar] }, pit)).toBe("cellar");
    expect(under({ halls: [cellar] })).toBeNull();
  });

  it("ne change pas un plateau qui porte un bâtiment, ou le haut d'un escalier", () => {
    const top = { ...mound, w: 12, d: 14, high: 3.8 } as const;
    const plan = map({
      mounds: [top],
      houses: [{ id: "bank", x: 11, z: 9, level: 1 }],
    });
    expect(conflictOf(plan)).toBeNull();
    expect(settleMound(plan, { ...top, high: 3 }, 0).refusal).toBe("house");
    expect(settleMound(plan, { ...top, w: 13 }, 0).refusal).toBeNull();
    expect(dropLand(plan, { kind: "mound", at: 0 }).refusal).toBe("house");
    const stairs = map({ mounds: [top], flights: [{ x: 4, z: 10, to: "e" }] });
    expect(settleMound(stairs, { ...top, high: 3 }, 0).refusal).toBe("flight");
    expect(settleMound(stairs, { ...top, z: 9 }, 0).refusal).toBeNull();
  });

  it("se pose, se reprend et s'enlève, avec ce qui est dessus", () => {
    const plan = map({ things: [{ piece: "tonneau", x: 14, z: 12 }] });
    const one = putLand(plan, "mound", mound);
    expect(one.mounds).toEqual([mound]);
    expect(one.things![0]!.y).toBe(2);
    const two = putLand(one, "mound", { ...mound, high: 3 }, 0);
    expect(two.mounds).toEqual([{ ...mound, high: 3 }]);
    expect(two.things![0]!.y).toBe(3);
    const none = dropLand(two, { kind: "mound", at: 0 }).plan;
    expect(none.mounds).toEqual([]);
    expect(none.things![0]!.y).toBe(0);
  });
});

describe("poser une rampe", () => {
  const plateau = map({ mounds: [mound] });
  const settle = (plan: Blueprint, want: Ramp, but?: number) =>
    settleRamp(plan, want, but);

  it("se colle au bord d'un plateau, longue de deux fois sa hauteur", () => {
    const { ramp, refusal } = settle(plateau, {
      ...{ x: 6, z: 10, w: 2, d: 3, to: "n" },
    });
    expect(refusal).toBeNull();
    expect(ramp).toEqual({ x: 6, z: 10, w: 4, d: 3, to: "e" });
    const relief = reliefOf(putLand(plateau, "ramp", ramp));
    expect(relief.heightAt(6, 11)).toBeCloseTo(0);
    expect(relief.heightAt(9.99, 11)).toBeCloseTo(2, 1);
  });

  it.each([
    ["e", { x: 20, z: 10, w: 2, d: 3 }, { x: 18, z: 10, w: 4, d: 3, to: "w" }],
    ["n", { x: 12, z: 5, w: 3, d: 2 }, { x: 12, z: 4, w: 3, d: 4, to: "s" }],
    ["s", { x: 12, z: 17, w: 3, d: 2 }, { x: 12, z: 16, w: 3, d: 4, to: "n" }],
  ] as const)("le trouve aussi du côté %s", (_, rect, expected) => {
    expect(settle(plateau, { ...rect, to: "n" }).ramp).toEqual(expected);
  });

  it("garde sa longueur si on l'a tracée plus longue, et reste dans le bord", () => {
    const long = settle(plateau, { x: 2, z: 10, w: 8, d: 3, to: "e" });
    expect(long.ramp).toEqual({ x: 2, z: 10, w: 8, d: 3, to: "e" });
    // (tracée à cheval sur le coin : elle rentre en face du plateau)
    const corner = settle(plateau, { x: 6, z: 6, w: 4, d: 4, to: "e" });
    expect(corner.ramp).toEqual({ x: 6, z: 8, w: 4, d: 4, to: "e" });
  });

  it("descend dans une fosse, dedans ou dehors selon où on la trace", () => {
    const pit = map({ mounds: [{ ...mound, w: 12, high: -3 }] });
    const inner = settle(pit, { x: 11, z: 10, w: 3, d: 3, to: "e" });
    expect(inner).toEqual({
      ramp: { x: 10, z: 10, w: 6, d: 3, to: "w" },
      refusal: null,
    });
    const outer = settle(pit, { x: 23, z: 10, w: 3, d: 3, to: "e" });
    expect(outer.ramp).toEqual({ x: 22, z: 10, w: 6, d: 3, to: "w" });
    const relief = reliefOf(putLand(pit, "ramp", outer.ramp));
    expect(relief.heightAt(22.01, 11)).toBeCloseTo(-3, 1);
    expect(relief.heightAt(27.99, 11)).toBeCloseTo(0, 1);
  });

  it("se raccourcit s'il manque de place, jamais plus raide qu'on ne monte", () => {
    const near = map({ mounds: [{ ...mound, x: 4, high: 3 }] });
    const { ramp, refusal } = settle(near, {
      x: 1,
      z: 10,
      w: 2,
      d: 3,
      to: "e",
    });
    expect(refusal).toBeNull();
    expect(ramp).toEqual({ x: 1, z: 10, w: 3, d: 3, to: "e" });
    const tight = map({ mounds: [{ ...mound, x: 3, high: 3 }] });
    const steep = settle(tight, { x: 1, z: 10, w: 2, d: 3, to: "e" });
    expect(steep.refusal).toBe("edge");
    // Une salle à 4 m : elle s'arrête avant
    const walled = map({
      mounds: [{ ...mound, high: 3 }],
      halls: [{ ...hall, x: 22, z: 8 }],
    });
    const short = settle(walled, { x: 18, z: 10, w: 2, d: 3, to: "w" });
    expect(short.refusal).toBeNull();
    expect(short.ramp.w).toBeLessThanOrEqual(4);
  });

  it("dit pourquoi elle ne peut pas", () => {
    const why = (plan: Blueprint, want: Partial<Ramp>) =>
      settle(plan, { x: 26, z: 10, w: 4, d: 4, to: "e", ...want }).refusal;
    expect(why(bare, {})).toBeNull();
    expect(why(bare, { x: 50 })).toBe("edge");
    expect(why(bare, { d: 1 })).toBe("narrow");
    const full = Array.from({ length: 60 }, () => ({
      ...({ x: 2, z: 2, w: 2, d: 2, to: "e" } as const),
    }));
    expect(why(map({ ramps: full }), {})).toBe("full");
    const blocked = map({ mounds: [mound], halls: [{ ...hall, x: 18 }] });
    expect(why(blocked, { x: 18, z: 10 })).toBe("hall");
  });

  it("se reprend sans se gêner elle-même", () => {
    const ramp = { x: 6, z: 10, w: 4, d: 3, to: "e" } as const;
    const plan = map({ mounds: [mound], ramps: [ramp] });
    const moved = settle(plan, { ...ramp, z: 12 }, 0);
    expect(moved).toEqual({ ramp: { ...ramp, z: 12 }, refusal: null });
  });
});

describe("poser un bassin ou une clôture", () => {
  it("accepte et refuse un bassin comme une fosse", () => {
    const pool = { x: 5, z: 5, w: 6, d: 4 };
    expect(settlePool(bare, pool)).toEqual({ pool, refusal: null });
    expect(settlePool(bare, { ...pool, w: 1 }).refusal).toBe("narrow");
    expect(settlePool(bare, { ...pool, z: 40 }).refusal).toBe("edge");
    const built = map({ halls: [{ ...hall, x: 6, z: 6 }] });
    expect(settlePool(built, pool).refusal).toBe("hall");
    const full = map({ pools: Array.from({ length: 40 }, () => pool) });
    expect(settlePool(full, pool).refusal).toBe("full");
    const cellar = map({ halls: [{ ...hall, x: 6, z: 6, level: -1 }] });
    expect(settlePool(cellar, { ...pool, deep: true }).refusal).toBe("cellar");
  });

  it("garde une clôture sur la grille, dans le terrain", () => {
    const fence = { x: 4, z: 6, along: "x", long: 8 } as const;
    expect(settleFence(bare, fence)).toEqual({ fence, refusal: null });
    const out = settleFence(bare, { ...fence, x: -5, long: 12 });
    expect(out).toEqual({ fence: { ...fence, x: 0, long: 7 }, refusal: null });
    expect(settleFence(bare, { ...fence, long: 0 }).refusal).toBe("narrow");
    expect(settleFence(bare, { ...fence, z: 0 }).refusal).toBe("edge");
    expect(settleFence(bare, { ...fence, x: 60 }).refusal).toBe("edge");
    const full = map({ fences: Array.from({ length: 200 }, () => fence) });
    expect(settleFence(full, fence).refusal).toBe("full");
    // Celle qu'on déplace garde sa longueur
    const plan = map({ fences: [fence] });
    const slid = settleFence(plan, { ...fence, x: 38 }, 0);
    expect(slid.fence).toEqual({ ...fence, x: 32 });
  });

  it("ne traverse ni salle, ni bâtiment, ni escalier", () => {
    const why = (more: Partial<Blueprint>, z = 6) =>
      settleFence(map(more), { x: 4, z, along: "x", long: 8 }).refusal;
    const room = { ...hall, x: 8, z: 3 };
    expect(why({ halls: [room] })).toBe("hall");
    // (ni dans l'épaisseur de son mur)
    expect(why({ halls: [room] }, 3)).toBe("hall");
    expect(why({ halls: [room] }, 2)).toBeNull();
    expect(why({ halls: [{ ...room, level: -1 }] })).toBeNull();
    expect(why({ houses: [{ id: "bank", x: 6, z: 3 }] })).toBe("house");
    expect(why({ flights: [{ x: 7, z: 3, to: "n" }] })).toBe("flight");
  });

  it("donne une carte qui se relit à l'identique", () => {
    let plan = putLand(bare, "mound", mound);
    plan = putLand(plan, "ramp", { x: 6, z: 10, w: 4, d: 3, to: "e" });
    plan = putLand(plan, "pool", { x: 24, z: 6, w: 6, d: 6, deep: true });
    plan = putLand(plan, "fence", { x: 4, z: 22, along: "x", long: 8 });
    expect(readBlueprint(JSON.parse(JSON.stringify(plan)))).toEqual(plan);
  });
});
