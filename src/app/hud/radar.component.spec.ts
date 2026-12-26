import { TestBed } from "@angular/core/testing";
import type { Blip } from "../game/radar";
import { RadarComponent } from "./radar.component";

const foe = (x: number, y: number): Blip => ({
  ...{ kind: "foe", x, y, force: 1, level: 0 },
});

describe("le cadran du radar", () => {
  async function dial() {
    const fixture = TestBed.createComponent(RadarComponent);
    await fixture.whenStable();
    const canvas: HTMLCanvasElement =
      fixture.nativeElement.querySelector("canvas");
    const dots: [number, number][] = [];
    const wipe = vi.fn();
    const pen = {
      ...{ clearRect: wipe, beginPath() {}, stroke() {}, fill() {} },
      ...{ moveTo() {}, lineTo() {} },
      arc: (x: number, y: number) => dots.push([x, y]),
    };
    vi.spyOn(canvas, "getContext").mockReturnValue(pen as never);
    return { radar: fixture.componentInstance, dots, wipe };
  }

  it("écarte ce qui est proche, et garde au bord ce qui est loin", async () => {
    const { radar, dots } = await dial();
    radar.draw([foe(0.1, 0), foe(0, 1)]);
    const [near, , far] = dots;
    expect(near![0]).toBeGreaterThan(120 + 0.18 * 105);
    expect(near![1]).toBe(120);
    expect(far![1]).toBeGreaterThan(0);
    expect(far![1]).toBeLessThan(20);
  });

  it("s'efface une fois, puis ne redessine plus rien", async () => {
    const { radar, wipe } = await dial();
    radar.draw([]);
    expect(wipe).not.toHaveBeenCalled();
    radar.draw([foe(0, 0.5)]);
    radar.draw([]);
    radar.draw([]);
    expect(wipe).toHaveBeenCalledTimes(2);
  });
});
