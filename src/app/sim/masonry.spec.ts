import { Masonry } from "./masonry";
import type { Block } from "./room";

const volume = (blocks: readonly Block[]) =>
  blocks.reduce(
    (sum, { min, max }) =>
      sum + (max[0] - min[0]) * (max[1] - min[1]) * (max[2] - min[2]),
    0,
  );

describe("maçonnerie", () => {
  it("creuse une salle sans rien enlever d'autre", () => {
    const m = new Masonry().fill("stone", [0, 0, 0], [10, 4, 10]);
    m.carve([1, 0, 1], [9, 3, 9]);
    expect(volume(m.blocks)).toBeCloseTo(400 - 192);
    m.carve([4, 0, -1], [6, 2, 2]);
    expect(volume(m.blocks)).toBeCloseTo(400 - 192 - 4);
  });

  it("remplace ce qui se trouvait à la place d'un nouveau bloc", () => {
    const m = new Masonry().fill("stone", [0, 0, 0], [4, 4, 4]);
    m.fill("plank", [2, 0, 0], [6, 4, 4]);
    expect(volume(m.blocks)).toBeCloseTo(96);
    expect(m.blocks.map(({ look }) => look)).toEqual(["stone", "plank"]);
  });
});
