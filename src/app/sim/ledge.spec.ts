import { LEDGE } from "./ledge";
import { Nav } from "./nav";
import {
  type MoveInput,
  type Player,
  createPlayer,
  eyeHeight,
  stepPlayer,
} from "./player";
import type { Block } from "./room";
import { shove } from "./shove";
import { TOWN } from "./town";
import { createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const ground: Block = { look: "sand", min: [-20, -1, -20], max: [20, 0, 20] };
const box = (high: number, over: Partial<Block> = {}): Block => ({
  ...{ look: "crate", min: [-1, 0, -4], max: [1, high, -2] },
  ...over,
});
const input = (over: Partial<MoveInput> = {}): MoveInput => ({
  ...{ moveX: 0, moveY: 1, yaw: 0, pitch: 0, jump: false },
  ...over,
});

/** Saute face au bloc, puis rappuie au pas `again` ; -1 : jamais */
function climb(
  blocks: readonly Block[],
  again = 14,
  over: Partial<MoveInput> = {},
  known: { holds: () => boolean } | null = null,
  each: (p: Player, i: number) => void = () => undefined,
) {
  const p = createPlayer({ x: 0, y: 0, z: -1.4, yaw: 0 });
  let held = false;
  for (let i = 0; i < 90; i++) {
    const jump = i === 0 || i === again;
    stepPlayer(p, input({ ...over, jump }), blocks, DT, undefined, known);
    held ||= p.stance.vault?.up === true;
    each(p, i);
    if (held && p.stance.mode === "stand" && p.grounded) {
      break;
    }
  }
  return { p, held };
}

describe("s'agripper à un rebord", () => {
  it("monte sur une caisse de deux mètres, d'un second appui en l'air", () => {
    const { p, held } = climb([ground, box(2)]);
    expect(held).toBe(true);
    expect(p.y).toBeCloseTo(2);
    expect(p.z).toBeLessThan(-2.2);
    expect(p.grounded).toBe(true);
    expect(p.stance.mode).toBe("stand");
  });

  it("ne fait rien de plus sans second appui", () => {
    const { p, held } = climb([ground, box(2)], -1);
    expect(held).toBe(false);
    expect(p.y).toBeCloseTo(0);
  });

  it("attend un instant, si l'appui vient un peu trop tôt", () => {
    // (à ce pas-là, le bord est encore trop haut)
    expect(climb([ground, box(2)], 7).held).toBe(true);
    expect(climb([ground, box(2)], 2).held).toBe(false);
  });

  it("dure une demi-seconde, sans jamais traverser la caisse", () => {
    let [steps, inside] = [0, 0];
    climb([ground, box(2)], 14, {}, null, (p) => {
      steps += p.stance.vault?.up ? 1 : 0;
      inside += p.y < 2 - 1e-6 && p.z < -2 + 0.3 ? 1 : 0;
    });
    expect(steps * DT).toBeCloseTo(LEDGE.time, 1);
    expect(inside).toBe(0);
  });

  it("refuse un mur trop haut, une clôture de bord, une pente et une porte qui bouge", () => {
    const { min, max } = box(2);
    expect(climb([ground, box(2.4)]).held).toBe(false);
    expect(climb([ground, box(2, { edge: "fence" })]).held).toBe(false);
    expect(climb([ground, box(2, { rise: "z-" })]).held).toBe(false);
    expect(climb([ground, box(2, { sweep: { min, max } })]).held).toBe(false);
  });

  it("refuse s'il n'y a pas la place de tenir debout", () => {
    const above = (low: number): Block => ({
      ...{ look: "plank", min: [-3, low, -5], max: [3, low + 0.2, 3] },
    });
    expect(climb([ground, box(2), above(3.6)]).held).toBe(false);
    expect(climb([ground, box(2), above(3.8)]).held).toBe(true);
    // (un muret : on ne tient pas dessus)
    const thin = box(2, { min: [-1, 0, -2.2] });
    expect(climb([ground, thin]).held).toBe(false);
  });

  it("refuse de dos, en s'éloignant, et là où personne ne pourrait le rejoindre", () => {
    const blocks = [ground, box(2)];
    expect(climb(blocks, 14, { yaw: Math.PI, moveY: -1 }).held).toBe(false);
    expect(climb(blocks, 14, { moveY: 0 }).held).toBe(true);
    expect(climb(blocks, 14, { moveY: -1 }).held).toBe(false);
    expect(climb(blocks, 14, {}, { holds: () => false }).held).toBe(false);
    expect(climb(blocks, 14, {}, { holds: () => true }).held).toBe(true);
  });

  it("baisse les yeux en montant, puis les relève", () => {
    let low = Infinity;
    const { p } = climb([ground, box(2)], 14, {}, null, (one) => {
      low = Math.min(low, one.stance.vault?.up ? one.stance.drop : 0);
    });
    expect(low).toBeGreaterThanOrEqual(0);
    for (let i = 0; i < 40; i++) {
      stepPlayer(p, input({ moveY: 0 }), [ground, box(2)], DT);
    }
    expect(eyeHeight(p)).toBeCloseTo(3.6, 1);
  });
});

describe("agrippé, dans une partie", () => {
  const start = () => {
    const world = createWorld({
      ...TOWN,
      ...{ blocks: [ground, box(2)], pickups: [], targets: [] },
      spawn: { x: 0, y: 0, z: -1.4, yaw: 0 },
      spawns: [],
    });
    let shots = 0;
    const run = (steps: number, fire = false) => {
      for (let i = 0; i < steps; i++) {
        const jump = !world.me.body.stance.vault && (i === 0 || i === 14);
        const order = { ...input({ jump }), fire, reload: false };
        stepWorld(world, order, DT, (e) => (shots += +(e.type === "shot")));
      }
      return shots;
    };
    run(20);
    expect(world.me.body.stance.vault?.up).toBe(true);
    return { ...world.me, run };
  };

  it("ne tire pas", () => {
    expect(start().run(10, true)).toBe(0);
  });

  it("lâche s'il est soufflé", () => {
    const me = start();
    shove(me, 0, 0, 0.3, 1);
    expect(me.body.stance.vault).toBe(null);
    expect(me.body.flung).toBe(true);
    me.run(60);
    expect(me.body.y).toBeCloseTo(0);
  });
});

describe("Nav, devant un rebord", () => {
  const stairs: Block = {
    ...{ look: "plank", min: [1, 0, -4], max: [4, 2, -2.5], rise: "x-" },
  };
  const at = (x: number, y: number, z: number) => ({ x, y, z });
  const hoists = (nav: Nav, path: readonly number[]) =>
    path.some((cell, i) => i > 0 && nav.hoists(path[i - 1]!, cell));

  it("se hisse sur une caisse isolée, et en redescend", () => {
    const nav = new Nav([ground, box(2)]);
    const path: number[] = [];
    expect(nav.path(at(0, 0, 3), at(0, 2, -3), path)).toBe(true);
    expect(hoists(nav, path)).toBe(true);
    expect(nav.height(path.at(-1)!)).toBeCloseTo(2);
    expect(nav.path(at(0, 2, -3), at(0, 0, 3), path)).toBe(true);
    expect(nav.height(path.at(-1)!)).toBeCloseTo(0);
    expect(nav.holds(0, 2, -3)).toBe(true);
  });

  it("n'y va jamais par hasard", () => {
    const nav = new Nav([ground, box(2)]);
    let high = 0;
    nav.eachCell((cell) => (high = Math.max(high, nav.height(cell))));
    expect(high).toBeCloseTo(0);
  });

  it("préfère l'escalier s'il est tout près", () => {
    const nav = new Nav([ground, box(2), stairs]);
    const path: number[] = [];
    expect(nav.path(at(3, 0, -1), at(0, 2, -3), path)).toBe(true);
    expect(hoists(nav, path)).toBe(false);
  });

  it("ignore ce qui est trop haut", () => {
    const nav = new Nav([ground, box(2.4)]);
    expect(nav.holds(0, 2.4, -3)).toBe(false);
  });
});
