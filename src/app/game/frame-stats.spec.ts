import { pixelRatio } from "../render/pixel-ratio";
import { FrameMeter } from "./frame-stats";

describe("FrameMeter", () => {
  it("résume chaque période, à-coup compris", () => {
    const meter = new FrameMeter(1);
    const out = [];
    for (let i = 0; i < 45; i++) {
      out.push(meter.frame(1 / 50, 0.002));
    }
    out.push(meter.frame(0.1, 0.002));
    expect(out.slice(0, -1).every((s) => s === null)).toBe(true);
    expect(out.at(-1)).toEqual({ fps: 46, worst: 100, busy: 2 });
    expect(meter.frame(1 / 50)).toBeNull();
  });
});

describe("pixelRatio", () => {
  it("plafonne la netteté, plus bas sur téléphone", () => {
    expect(pixelRatio(3, true)).toBe(1.5);
    expect(pixelRatio(3, false)).toBe(2);
    expect(pixelRatio(1, true)).toBe(1);
  });
});
