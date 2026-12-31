import { createPlayer } from "./player";
import type { Leaf } from "./doors";
import type { Block } from "./room";
import { SIGHT, STEPS, fan, heard, sightOf, stepReach } from "./senses";

const eye = { x: 0, y: 1.6, z: 0, yaw: 0 };
/** Quelqu'un, à cette distance devant (vers -z), décalé de cet angle (degrés) */
const someone = (gap: number, off = 0) => {
  const a = (off * Math.PI) / 180;
  return createPlayer({
    ...{ x: Math.sin(a) * gap, y: 0, z: -Math.cos(a) * gap, yaw: 0 },
  });
};
const wall = (z: number, high: number): Block => ({
  ...{ min: [-9, 0, z - 0.2], max: [9, high, z + 0.2], look: "wall" },
});
const open = { blocks: [] };

describe("la vue d'un garde", () => {
  it("remplit la jauge presque aussitôt de près, en quelques secondes de loin", () => {
    expect(1 / sightOf(eye, someone(2), open)).toBeLessThan(0.5);
    expect(1 / sightOf(eye, someone(SIGHT.far - 0.5), open)).toBeGreaterThan(
      2.5,
    );
    expect(sightOf(eye, someone(6), open)).toBeGreaterThan(
      sightOf(eye, someone(12), open),
    );
  });

  it("s'arrête au bout du cône et à ses bords", () => {
    expect(sightOf(eye, someone(SIGHT.far + 0.5), open)).toBe(0);
    expect(sightOf(eye, someone(6, 34), open)).toBeGreaterThan(0);
    expect(sightOf(eye, someone(6, 42), open)).toBe(0);
    expect(sightOf(eye, someone(1, 180), open)).toBe(0);
  });

  it("est moins sûre sur le côté, ou de quelqu'un d'accroupi", () => {
    const front = sightOf(eye, someone(8), open);
    expect(sightOf(eye, someone(8, 34), open)).toBeLessThan(front * 0.7);
    const low = someone(8);
    low.stance.mode = "crouch";
    low.stance.drop = 0.6;
    expect(sightOf(eye, low, open)).toBeLessThan(front * 0.7);
  });

  it("ne traverse ni un mur ni une porte fermée, et voit mal qui dépasse à peine", () => {
    const who = someone(8);
    const front = sightOf(eye, who, open);
    expect(sightOf(eye, who, { blocks: [wall(-4, 3)] })).toBe(0);
    const half = sightOf(eye, who, { blocks: [wall(-7, 1.2)] });
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(front);
    const door: Leaf = {
      ...{ x: 0, y: 0, z: -4, along: "x", wide: 1.2, high: 2.2 },
      open: false,
    };
    expect(sightOf(eye, who, { blocks: [], doors: [door] })).toBe(0);
    const ajar = [{ ...door, open: true }];
    expect(sightOf(eye, who, { blocks: [], doors: ajar })).toBe(front);
  });

  it("donne la forme de son cône, coupée par les murs", () => {
    const out = fan(eye, 0, { blocks: [wall(-5, 3)] }, new Float32Array(51));
    expect(out[25]).toBeCloseTo(4.8, 1);
    expect(fan(eye, 0, open, out)[25]).toBe(SIGHT.far);
    // (un comptoir : on ne sait pas ce qu'il y a derrière)
    expect(fan(eye, 0, { blocks: [wall(-5, 1.1)] }, out)[25]).toBeLessThan(5);
  });
});

describe("l'ouïe d'un garde", () => {
  const walking = (speed: number) =>
    Object.assign(someone(0), { vx: speed, grounded: true });

  it("entend courir de loin, marcher de près, et presque pas accroupi", () => {
    expect(stepReach(walking(6.5))).toBeCloseTo(STEPS.run);
    expect(stepReach(walking(2.5))).toBeCloseTo(STEPS.walk);
    expect(stepReach(walking(0.2))).toBe(0);
    const low = walking(2.8);
    low.stance.mode = "crouch";
    expect(stepReach(low)).toBeLessThan(1);
  });

  it("tient compte du sol : une flaque s'entend de plus loin, un tapis de moins loin", () => {
    const box = { min: [-1, -1, -1], max: [1, 1, 1] } as const;
    expect(stepReach(walking(6.5), [{ ...box, loud: 1.5 }])).toBeCloseTo(
      STEPS.run * 1.5,
    );
    expect(stepReach(walking(6.5), [{ ...box, loud: 0.5 }])).toBeCloseTo(
      STEPS.run / 2,
    );
  });

  it("rien en l'air", () => {
    expect(
      stepReach(Object.assign(walking(6), { grounded: false, y: 1 })),
    ).toBe(0);
  });

  it("un étage étouffe un bruit", () => {
    const noise = { x: 8, y: 0, z: 0, reach: 12 };
    expect(heard(noise, { x: 0, y: 0, z: 0 })).toBeCloseTo(1 / 3);
    expect(heard(noise, { x: 0, y: 3.4, z: 0 })).toBe(0);
    expect(heard({ ...noise, x: 3 }, { x: 0, y: 3.4, z: 0 })).toBeGreaterThan(
      0,
    );
    expect(heard({ ...noise, x: 13 }, { x: 0, y: 0, z: 0 })).toBe(0);
  });
});
