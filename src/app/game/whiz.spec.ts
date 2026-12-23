import { whizOf } from "./whiz";

const ear = { x: 0, y: 1.6, z: 0 };
const pass = (x: number, y = 1.6) =>
  whizOf({ x, y, z: -12 }, { x, y, z: 9 }, ear);

describe("un tir qui frôle", () => {
  it("siffle d'autant plus fort qu'il passe près", () => {
    expect(pass(0.3).volume).toBeGreaterThan(pass(1.2).volume);
    expect(pass(1.2).volume).toBeGreaterThan(0);
  });

  it("ne s'entend pas s'il passe loin", () => {
    expect(pass(3).volume).toBe(0);
    expect(pass(0, 5).volume).toBe(0);
  });

  it("ne siffle pas s'il s'arrête avant d'arriver", () => {
    const wall = whizOf({ x: 0, y: 1.6, z: -12 }, { x: 0, y: 1.6, z: -6 }, ear);
    expect(wall.volume).toBe(0);
  });

  it("ne siffle pas si on tire à côté de soi vers ailleurs", () => {
    const away = whizOf(
      { x: 0.5, y: 1.6, z: -1 },
      { x: 0.5, y: 1.6, z: -20 },
      ear,
    );
    expect(away.volume).toBe(0);
  });

  it("dit où il passe, pour l'entendre du bon côté", () => {
    expect(pass(0.8)).toMatchObject({ x: 0.8, z: expect.closeTo(0) });
  });
});
