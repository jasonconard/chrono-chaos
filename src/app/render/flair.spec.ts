import { CASTS } from "../sim/cast";
import { neckOf } from "../sim/neck";
import { YOKAI } from "../sim/cast";
import { Flair } from "./flair";

const body = { x: 0, y: 0, z: 0, yaw: 0 };
const run = (flair: Flair, seconds: number) => {
  for (let i = 0; i < seconds * 60; i++) {
    flair.step(1 / 60);
  }
};

describe("le geste qui n'est qu'à lui", () => {
  it("est réservé aux six yōkai", () => {
    const own = CASTS.filter((id) => Flair.of(id, body));
    expect(own.sort()).toEqual(Object.keys(YOKAI).sort());
  });

  it("commence, finit, laisse danser, puis recommence", () => {
    const flair = Flair.of("glouglou", body)!;
    expect(flair.step(1 / 60)).toBe("start");
    expect(flair.step(1 / 60)).toBe("on");
    run(flair, flair.time);
    expect(flair.step(1 / 60)).toBe("rest");
    const seen: string[] = [];
    for (let i = 0; i < 60 * 6; i++) {
      seen.push(flair.step(1 / 60));
    }
    expect(seen.filter((one) => one === "start")).toHaveLength(1);
  });

  it("d'Étirette dresse son cou bien au-dessus d'elle, puis le rentre", () => {
    const flair = Flair.of("etirette", body)!;
    run(flair, 0.8);
    expect(neckOf(flair.who)!.at(-1)!.y).toBeGreaterThan(2.3);
    expect(flair.tall).toBeGreaterThan(0.7);
    run(flair, flair.time);
    expect(neckOf(flair.who)).toBeNull();
    expect(flair.tall).toBe(0);
  });

  it("de Glouglou vide sa coupelle quand il se penche, et la rend pleine", () => {
    const flair = Flair.of("glouglou", body)!;
    run(flair, 0.5);
    expect(flair.who.stunt!.dry).toBe(false);
    run(flair, 0.8);
    expect(flair.who.stunt!.dry).toBe(true);
    run(flair, flair.time);
    expect(flair.who.stunt!.dry).toBe(false);
  });

  it("de Personne sort le mouchoir, sur un visage déjà lisse", () => {
    const flair = Flair.of("personne", body)!;
    run(flair, 0.6);
    expect(flair.face).toEqual({ face: 0, cloth: 1 });
    run(flair, flair.time);
    expect(flair.face).toEqual({ face: 0, cloth: 0 });
  });

  it("de Rancune soulève ses cheveux, puis les laisse retomber", () => {
    const flair = Flair.of("rancune", body)!;
    expect(flair.lift).toBe(0);
    run(flair, flair.time / 2);
    expect(flair.lift).toBeGreaterThan(0.9);
    run(flair, flair.time);
    expect(flair.lift).toBe(0);
  });

  it("de Pépin donne plus d'un coup de langue", () => {
    const flair = Flair.of("pepin", body)!;
    let lashes = 0;
    for (let i = 0; i < flair.time * 60; i++) {
      flair.step(1 / 60);
      lashes += flair.lash ? 1 : 0;
    }
    expect(lashes).toBeGreaterThan(1);
    expect(lashes).toBeLessThan(5);
  });
});
