import { CARS, CRIES, Clip, EFFECTS, GUNS, PUFFS } from "./bank";
import { CASTS } from "../sim/cast";
import { other } from "./sounds";
import { voiceOf } from "./voices";

describe("banque de sons", () => {
  it("donne à chacun plusieurs cris, et un cri de chute", () => {
    for (const { hit, fall } of Object.values(CRIES)) {
      expect(hit.length).toBeGreaterThan(2);
      expect(fall.length).toBeGreaterThan(0);
    }
  });

  it("ne fait pas se chevaucher deux sons", () => {
    const cries = Object.values(CRIES).flatMap((c) => [...c.hit, ...c.fall]);
    const all: Clip[] = [
      ...[...Object.values(EFFECTS), ...cries, ...Object.values(CARS)],
      ...[...Object.values(GUNS), ...PUFFS],
    ];
    all.sort((a, b) => a[0] - b[0]);
    all.slice(1).forEach(([at], i) => {
      const [before, length] = all[i]!;
      expect(at).toBeGreaterThan(before + length);
    });
  });

  it("garde court un coup de mitraillette : il en part dix par seconde", () => {
    for (const [, length] of [GUNS.burst, GUNS.assault]) {
      expect(length).toBeLessThan(0.35);
    }
  });
});

describe("other", () => {
  it("ne redonne jamais le même deux fois de suite", () => {
    let last = -1;
    for (let i = 0; i < 40; i++) {
      const next = other(4, last, () => (i % 10) / 10);
      expect(next).not.toBe(last);
      expect(next).toBeLessThan(4);
      last = next;
    }
  });

  it("se contente du seul qui existe", () => {
    expect(other(1, 0, () => 0.9)).toBe(0);
  });
});

describe("voix", () => {
  it("donne à chacun celle de son type, sans trop la déformer", () => {
    for (const cast of CASTS) {
      const { hit, fall, pitch, groans } = voiceOf(cast);
      expect(hit.length).toBeGreaterThan(1);
      // (un mort-vivant n'a qu'un râle)
      expect(fall.length).toBe(groans ? 1 : 2);
      expect(pitch).toBeGreaterThan(0.75);
      expect(pitch).toBeLessThan(1.4);
    }
  });

  it("laisse intactes les voix enregistrées pour quelqu'un", () => {
    expect(voiceOf("noel")).toMatchObject({ ...CRIES.noel, pitch: 1 });
  });

  it("sépare les hommes des femmes, et les jeunes des vieux", () => {
    const { hit } = voiceOf("hana");
    expect(hit).not.toBe(CRIES.johnny.hit);
    expect(voiceOf("barnabe").hit).toBe(CRIES.noel.hit);
    expect(voiceOf("sunny").hit).toBe(CRIES.johnny.hit);
    expect(voiceOf("eddie").hit).toBe(CRIES.lad.hit);
    expect(voiceOf("ada").hit).toBe(CRIES.lady.hit);
    expect(voiceOf("hana").hit).toBe(CRIES.lass.hit);
    expect(voiceOf("eddie").hit).not.toBe(voiceOf("goro").hit);
  });
});
