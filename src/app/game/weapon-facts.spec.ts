import { ARMS, WEAPONS } from "../sim/armory";
import { factsOf } from "./weapon-facts";

it("résume chaque arme entre 0 et 1", () => {
  for (const def of WEAPONS) {
    const { power, pace, reach } = factsOf(def);
    for (const k of [power, pace, reach]) {
      expect(k).toBeGreaterThan(0);
      expect(k).toBeLessThanOrEqual(1);
    }
  }
  expect(factsOf(ARMS.kalash).pace).toBeGreaterThan(factsOf(ARMS.musket).pace);
  expect(factsOf(ARMS.katana).kind).toBe("Tenir : coup fort");
  expect(factsOf(ARMS.ricochet).kind).toBe("Bille qui rebondit");
  expect(factsOf(ARMS.beam).kind).toBe("Tenir pour viser");
  expect(factsOf(ARMS.dynamite).kind).toContain("Explosif");
});
