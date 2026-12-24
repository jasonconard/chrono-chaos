import { CLOUD } from "../sim/hazards";
import { veilOf } from "./fog-view";

describe("le nuage de l'extincteur", () => {
  it("se répand, puis se dissipe", () => {
    expect(veilOf(CLOUD.last, 5)).toBe(0);
    expect(veilOf(CLOUD.last / 2, 5)).toBe(1);
    expect(veilOf(0.3, 5)).toBeLessThan(0.1);
    expect(veilOf(0, 5)).toBe(0);
  });

  it("s'efface tout contre l'œil : l'écran n'est jamais bouché", () => {
    const half = CLOUD.last / 2;
    expect(veilOf(half, 0.3)).toBe(0);
    expect(veilOf(half, 1.2)).toBeLessThan(0.6);
  });
});
