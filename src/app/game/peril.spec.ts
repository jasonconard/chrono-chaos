import { FIGHT } from "../sim/fighter";
import { perilOf } from "./peril";

describe("à bout", () => {
  it("ne se signale pas tant qu'il reste assez de santé", () => {
    expect(perilOf({ alive: true, health: FIGHT.low + 1 })).toBe(0);
  });

  it("grandit quand la santé baisse", () => {
    const some = perilOf({ alive: true, health: FIGHT.low });
    const most = perilOf({ alive: true, health: 1 });
    expect(some).toBeGreaterThan(0.2);
    expect(most).toBeGreaterThan(some);
    expect(most).toBeLessThanOrEqual(1);
  });

  it("s'arrête une fois à terre", () => {
    expect(perilOf({ alive: false, health: 0 })).toBe(0);
  });
});
