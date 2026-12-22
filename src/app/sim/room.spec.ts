import { Block, TEST_ROOM } from "./room";

const AXES = [0, 1, 2] as const;
const overlap = (a: Block, b: Block) =>
  AXES.every((k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6);

describe("la salle d'essai", () => {
  it("n'a que des blocs d'épaisseur positive", () => {
    for (const block of TEST_ROOM) {
      expect(AXES.every((k) => block.max[k] > block.min[k])).toBe(true);
    }
  });

  it("n'a pas de blocs qui se traversent", () => {
    TEST_ROOM.forEach((a, i) =>
      TEST_ROOM.slice(i + 1).forEach((b) => expect(overlap(a, b)).toBe(false)),
    );
  });
});
