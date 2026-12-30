import { Block } from "./room";
import { Nav } from "./nav";
import { MoveInput, createPlayer, eyeHeight, stepPlayer } from "./player";
import { TOWN } from "./town";
import { VAULT, findVault } from "./vault";
import { createWorld, stepWorld } from "./world";

const DT = 1 / 60;
const ground: Block = { look: "sand", min: [-20, -1, -20], max: [20, 0, 20] };
const rail: Block = { look: "plank", min: [-3, 0, -2.2], max: [3, 0.9, -2] };
/** Une fenêtre dans un mur : appui, linteau et deux côtés */
const pane = (sill = 1.15, top = 2.35): Block[] => [
  { look: "wall", min: [-1, 0, -2.35], max: [1, sill, -2] },
  { look: "wall", min: [-1, top, -2.35], max: [1, 4, -2] },
  { look: "wall", min: [-5, 0, -2.35], max: [-1, 4, -2] },
  { look: "wall", min: [1, 0, -2.35], max: [5, 4, -2] },
];

const input = (over: Partial<MoveInput> = {}): MoveInput => ({
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0, jump: false },
  ...over,
});

/** Saute une fois, puis laisse faire */
function leap(blocks: readonly Block[], z = -1.4, over = {}, x = 0, y = 0) {
  const p = createPlayer({ x, y, z, yaw: 0 });
  let peak = 0;
  let vaulted = false;
  let low = Infinity;
  for (let i = 0; i < 90; i++) {
    stepPlayer(p, input({ ...over, jump: i === 0 }), blocks, DT);
    vaulted ||= p.stance.mode === "vault";
    peak = Math.max(peak, p.y);
    low = Math.min(low, eyeHeight(p) - p.y);
  }
  return { p, vaulted, peak, low };
}

describe("chevaucher", () => {
  it("passe par-dessus une rambarde, même sans élan", () => {
    const { p, vaulted, peak } = leap([ground, rail]);
    expect(vaulted).toBe(true);
    expect(p.z).toBeLessThan(-2.5);
    expect(p.y).toBeCloseTo(0);
    expect(p.stance.mode).toBe("stand");
    expect(peak).toBeCloseTo(0.9, 1);
  });

  it("se baisse pour passer une fenêtre", () => {
    const { p, vaulted, low } = leap([ground, ...pane()]);
    expect(vaulted).toBe(true);
    expect(p.z).toBeLessThan(-2.6);
    expect(low).toBeLessThan(1);
    expect(eyeHeight(p)).toBeCloseTo(1.6, 1);
  });

  it("se recentre s'il est au bord de la fenêtre", () => {
    const { p, vaulted } = leap([ground, ...pane()], -1.4, {}, 0.8);
    expect(vaulted).toBe(true);
    expect(p.z).toBeLessThan(-2.6);
  });

  it("passe la fenêtre debout sur un coffre, le rebord à ses pieds", () => {
    const chest: Block = {
      ...{ look: "plank", min: [-0.6, 0, -2], max: [0.6, 0.85, -1.2] },
    };
    const from = (top: number) =>
      leap([ground, chest, ...pane(1, top)], -1.5, {}, 0, 0.85);
    const { p, vaulted } = from(2.5);
    expect(vaulted).toBe(true);
    expect(p.z).toBeLessThan(-2.6);
    expect(p.y).toBeCloseTo(0);
    // (s'il y passe debout, il saute comme partout)
    expect(from(3.9).vaulted).toBe(false);
  });

  it("saute normalement ailleurs", () => {
    // Loin, dos à la rambarde, ou en la longeant
    expect(leap([ground, rail], 1).vaulted).toBe(false);
    expect(leap([ground, rail], -1.4, { yaw: Math.PI }).vaulted).toBe(false);
    expect(leap([ground, rail], -1.4, { moveX: 1 }).vaulted).toBe(false);
  });

  it("refuse une ouverture trop basse, un mur, une caisse ou un vide", () => {
    expect(leap([ground, ...pane(1.15, 1.9)]).vaulted).toBe(false);
    expect(leap([ground, { ...rail, max: [3, 2, -2] }]).vaulted).toBe(false);
    const crate: Block = { look: "crate", min: [-1, 0, -3], max: [1, 1, -2] };
    expect(leap([ground, crate]).vaulted).toBe(false);
    const beyond: Block = { look: "wall", min: [-3, 0, -3], max: [3, 3, -2.5] };
    expect(leap([ground, rail, beyond]).vaulted).toBe(false);
    const ledge: Block = { look: "sand", min: [-9, -1, -2.2], max: [9, 0, 9] };
    expect(leap([ledge, rail]).vaulted).toBe(false);
  });

  it("ne franchit pas la clôture du bord de l'arène", () => {
    const fence: Block = { ...rail, max: [3, 1, -2], edge: "fence" };
    expect(leap([ground, fence]).vaulted).toBe(false);
  });

  it("enjambe un balcon et retombe en bas", () => {
    const deck: Block = { look: "plank", min: [-3, 2.8, -2.2], max: [3, 3, 2] };
    const guard: Block = { ...rail, min: [-3, 3, -2.2], max: [3, 3.85, -2] };
    const { p, vaulted } = leap([ground, deck, guard], -1.4, {}, 0, 3);
    expect(vaulted).toBe(true);
    expect(p.y).toBeCloseTo(0);
  });

  it("ne tire pas pendant ce temps", () => {
    const world = createWorld({
      ...TOWN,
      ...{ blocks: [ground, rail], pickups: [], targets: [] },
      spawn: { x: 0, y: 0, z: -1.4, yaw: 0 },
      spawns: [],
    });
    let shots = 0;
    for (let i = 0; i * DT < VAULT.time - 0.05; i++) {
      const order = { ...input({ jump: i === 0 }), fire: true, reload: false };
      stepWorld(world, order, DT, (e) => (shots += e.type === "shot" ? 1 : 0));
    }
    expect(shots).toBe(0);
  });
});

describe("rappuyer en chevauchant", () => {
  /** Appuie au départ, puis aux pas donnés : où il retombe, et en combien de bonds */
  function bound(
    blocks: readonly Block[],
    again: readonly number[],
    { y = 0, ...over }: Partial<MoveInput> & { y?: number } = {},
  ) {
    const p = createPlayer({ x: 0, y, z: -1.4, yaw: 0 });
    let [bounds, before, peak] = [0, false, 0];
    for (let i = 0; i < 120; i++) {
      const jump = i === 0 || again.includes(i);
      stepPlayer(p, input({ moveY: 1, ...over, jump }), blocks, DT);
      bounds += p.bounding && !before ? 1 : 0;
      before = p.bounding;
      peak = Math.max(peak, p.y);
      if (i > 45 && p.grounded) {
        break;
      }
    }
    return { p, bounds, peak };
  }
  const land = [ground, rail];

  it("projette plus loin, un peu plus haut", () => {
    const far = bound(land, [20]);
    expect(far.bounds).toBe(1);
    expect(far.p.z).toBeLessThan(-6);
    expect(far.p.z).toBeGreaterThan(-9);
    expect(far.peak).toBeGreaterThan(1.3);
    expect(far.p.y).toBeCloseTo(0);
  });

  it("ne change rien sans second appui, ni s'il vient trop tôt ou trop tard", () => {
    expect(bound(land, []).bounds).toBe(0);
    expect(bound(land, [3]).bounds).toBe(0);
    expect(bound(land, [60]).bounds).toBe(0);
  });

  it("compte encore juste après le passage", () => {
    expect(bound(land, [41]).bounds).toBe(1);
  });

  it("ne sert qu'une fois par passage", () => {
    expect(bound(land, [15, 20, 25, 30, 35, 40, 45, 50]).bounds).toBe(1);
  });

  it("attend que la tête soit sortie de la fenêtre", () => {
    const blocks = [ground, ...pane()];
    const { p, bounds } = bound(blocks, [20]);
    expect(bounds).toBe(1);
    expect(p.z).toBeLessThan(-5);
    expect(Math.abs(p.x)).toBeLessThan(0.1);
  });

  it("va là où l'on pousse, jamais en arrière", () => {
    expect(bound(land, [20], { moveX: 0.5 }).p.x).toBeGreaterThan(1);
    expect(bound(land, [20], { moveX: 0, moveY: 0 }).p.z).toBeLessThan(-4);
  });

  it("du haut d'un balcon, porte nettement plus loin", () => {
    const deck: Block = { look: "plank", min: [-3, 2.8, -2.2], max: [3, 3, 2] };
    const guard: Block = { ...rail, min: [-3, 3, -2.2], max: [3, 3.85, -2] };
    const blocks = [ground, deck, guard];
    const [near, far] = [[], [20]].map((again) =>
      bound(blocks, again, { y: 3 }),
    );
    expect(near!.p.z - far!.p.z).toBeGreaterThan(2);
    expect(far!.p.y).toBeCloseTo(0);
  });
});

describe("les bots", () => {
  const wall = (a: number, b: number): Block => ({
    ...{ look: "wall", min: [a, 0, -2.35], max: [b, 4, -2] },
  });

  it("coupent par la fenêtre quand le détour est long", () => {
    const room: Block[] = [ground, ...pane(), wall(-20, -5), wall(5, 18)];
    const nav = new Nav(room);
    const path: number[] = [];
    const from = { x: 0.2, y: 0, z: 2 };
    expect(nav.path(from, { x: 0.2, y: 0, z: -6 }, path)).toBe(true);
    expect(path.length).toBeLessThan(24);
    expect(path.some((c, i) => i > 0 && nav.leaps(path[i - 1]!, c))).toBe(true);
  });

  it("chevauchent vraiment, en pleine partie", { timeout: 30_000 }, () => {
    let vaults = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const world = createWorld(TOWN, {
        ...{ seed, bots: ["ada", "otto", "vinnie", "gaston", "juno"] },
      });
      const before = new Map<number, string>();
      world.match!.left = 1e6;
      world.me.safe = 1e9;
      for (let i = 0; i < 60 * 60; i++) {
        const order = { ...input(), fire: false, reload: false };
        stepWorld(world, order, DT, () => undefined);
        for (const { id, body } of world.fighters) {
          const { mode } = body.stance;
          vaults += mode === "vault" && before.get(id) !== "vault" ? 1 : 0;
          before.set(id, mode);
        }
      }
    }
    expect(vaults).toBeGreaterThan(5);
  });
});

it("la ville se traverse par ses fenêtres et ses balcons", () => {
  const nav = new Nav(TOWN.blocks);
  let ways = 0;
  nav.eachCell((cell) => {
    const p = { x: nav.x(cell), y: nav.height(cell), z: nav.z(cell) };
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const vault = findVault(p, dx, dz, TOWN.blocks);
      if (vault) {
        ways++;
        expect(vault.x).toBeGreaterThan(-24);
        expect(vault.x).toBeLessThan(32);
        expect(Math.abs(vault.z)).toBeLessThan(18);
      }
    }
  });
  expect(ways).toBeGreaterThan(40);
});
