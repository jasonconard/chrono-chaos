import { SHUT } from "../sim/movers";
import type { MoverSpot, SwitchSpot } from "../sim/works";
import {
  type Part,
  WORKS_SOUNDS,
  goSound,
  stopSound,
  switchSound,
  watchSound,
} from "./works-sounds";

const all = Object.entries(WORKS_SOUNDS) as [string, readonly Part[]][];
/** Quand un de ses bruits finit (s) */
const endOf = (part: Part): number =>
  "delay" in part && part.delay ? part.delay + part.length : part.length;
const lasts = (parts: readonly Part[]) => Math.max(...parts.map(endOf));

describe("les sons des mécanismes", () => {
  it.each(all)("%s : rien de strident, rien de trop fort", (_, parts) => {
    for (const part of parts) {
      if (part.kind !== "noise") {
        // (les aigus d'une cloche restent faibles et brefs)
        const high = Math.max(part.from, part.to);
        expect(high).toBeLessThan(part.volume <= 0.06 ? 3400 : 1600);
      } else {
        expect(part.frequency).toBeLessThan(2600);
      }
      expect(part.volume).toBeLessThanOrEqual(1);
    }
    expect(lasts(parts)).toBeLessThan(1.3);
  });

  it("une porte s'entend le temps qu'elle monte, puis elle tape", () => {
    for (const kind of ["door", "gate", "secret"] as const) {
      const long = lasts(WORKS_SOUNDS[goSound(kind)]);
      expect(Math.abs(long - SHUT.time[kind])).toBeLessThan(0.15);
      expect(stopSound(kind)).not.toBe(goSound(kind));
    }
  });

  it("chaque sorte de mécanisme a le sien", () => {
    const kinds: MoverSpot["kind"][] = ["door", "gate", "secret", "platform"];
    expect(new Set(kinds.map(goSound)).size).toBe(4);
    expect(new Set(kinds.map(stopSound)).size).toBe(4);
  });

  it("regarder par une caméra : elle s'allume, change, puis s'éteint", () => {
    expect(watchSound(-1, false)).toBe("dark");
    expect(watchSound(0, false)).toBe("screen");
    expect(watchSound(2, true)).toBe("channel");
    // (on en change souvent)
    expect(lasts(WORKS_SOUNDS.channel)).toBeLessThan(0.3);
  });

  it("un levier claque, un bouton d'acier clique, une dalle s'enfonce puis remonte", () => {
    const of = (
      kind: SwitchSpot["kind"],
      style: SwitchSpot["style"],
      on = true,
    ) => switchSound({ kind, style }, on);
    expect(of("button", "castle")).toBe("lever");
    expect(of("button", "tower")).toBe("press");
    expect(of("target", "town")).toBe("ding");
    expect(of("plate", "town")).toBe("sink");
    expect(of("plate", "alley", false)).toBe("lift");
  });
});
