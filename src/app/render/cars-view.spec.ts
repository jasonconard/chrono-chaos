import { ALLEY } from "../sim/alley";
import { KARAOKE } from "../sim/karaoke";
import { MANOR } from "../sim/manor";
import { shadeUnder } from "./cars-view";

describe.each([ALLEY, KARAOKE, MANOR])("l'ombre des voitures", (room) => {
  it(`rentre sous la tôle, et seulement elle (${room.id})`, () => {
    const shaded = shadeUnder(room.blocks, room.cars);
    expect(shaded).toHaveLength(room.blocks.length);
    const moved = shaded.filter((block, i) => block !== room.blocks[i]);
    expect(moved.length).toBeGreaterThanOrEqual(room.cars!.length);
    expect(moved.length).toBeLessThanOrEqual(room.cars!.length * 4);
    for (const { min, max } of moved) {
      expect([0, 1, 2].every((k) => max[k]! > min[k]!)).toBe(true);
    }
  });
});
