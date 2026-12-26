import { REACTION_SOUNDS } from "./reaction-sounds";
import type { Part } from "./works-sounds";

const all = Object.entries(REACTION_SOUNDS) as [string, readonly Part[]][];
const endOf = ({ delay = 0, length }: Part): number => delay + length;
const lasts = (parts: readonly Part[]) => Math.max(...parts.map(endOf));

describe("les sons des objets qu'on touche", () => {
  it.each(all)("%s : rien de strident, rien de trop fort", (_, parts) => {
    for (const part of parts) {
      if (part.kind === "noise") {
        expect(part.frequency).toBeLessThan(2600);
      } else {
        const high = Math.max(part.from, part.to);
        expect(high).toBeLessThan(part.volume <= 0.06 ? 3400 : 1600);
      }
      expect(part.volume).toBeLessThanOrEqual(1);
    }
    expect(lasts(parts)).toBeLessThan(1.3);
  });

  it("l'eau et le téléphone se rejouent : chaque fois est courte", () => {
    expect(lasts(REACTION_SOUNDS.leak)).toBeLessThan(1);
    expect(lasts(REACTION_SOUNDS.ring)).toBeLessThan(1);
  });
});
