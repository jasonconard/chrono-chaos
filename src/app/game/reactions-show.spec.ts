import type { Reactive } from "../craft/reactions";
import type { ShotHit } from "../sim/trace";
import { ReactionsShow } from "./reactions-show";

const one = (
  kind: Reactive["kind"],
  x: number,
  more: Partial<Reactive> = {},
): Reactive => ({
  ...{ kind, x, y: 0, z: 0, turn: 0, scale: 1 },
  boxes: [[-0.5, 0, -0.5, 0.5, 1, 0.5]],
  ...more,
});
const ALL = [
  one("screen", 0),
  one("leak", 2),
  one("sheets", 4),
  one("ring", 6),
];
/** Une balle tirée du sud, qui finit là */
const hitAt = (x: number, more: Partial<ShotHit> = {}) =>
  ({
    ...{ x, y: 0.5, z: 0.5, nx: 0, ny: 0, nz: 1, t: 3 },
    ...{ fighter: null, target: null, ...more },
  }) as ShotHit;

function setup(all: readonly Reactive[] = ALL) {
  const played: [string, number][] = [];
  const [splat, splash, smoke] = [vi.fn(), vi.fn(), vi.fn()];
  const show = new ReactionsShow(all, {
    sounds: { play: (name, volume = 1) => void played.push([name, volume]) },
    effects: { splat, splash, smoke },
    ear: () => ({ x: 0, y: 0, z: 3, yaw: 0 }),
  });
  const shoot = (x: number, more?: Partial<ShotHit>) =>
    show.hit({ x, y: 0.5, z: 4 }, hitAt(x, more));
  const run = (seconds: number) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      show.update(1 / 60);
    }
  };
  const names = () => played.map(([name]) => name);
  return { show, played, names, shoot, run, splat, splash, smoke };
}

describe("les objets touchés pendant une partie", () => {
  it("chacun réagit à sa façon", () => {
    const { names, shoot, splat, splash, run } = setup();
    shoot(0);
    expect(names()).toEqual(["implode"]);
    expect(splat).toHaveBeenCalled();
    shoot(2);
    run(0.1);
    expect(names()).toEqual(["implode", "leak"]);
    expect(splash).toHaveBeenCalled();
    shoot(4);
    expect(names().at(-1)).toBe("copies");
    shoot(6);
    expect(names().at(-1)).toBe("ring");
    run(6);
    expect(names().filter((name) => name === "ring")).toHaveLength(3);
  });

  it("au château aussi : chacun son bruit", () => {
    const { names, shoot } = setup([
      ...[one("clang", 0), one("cluck", 2), one("brew", 4), one("ghost", 6)],
    ]);
    [0, 2, 4, 6].forEach((x) => shoot(x));
    expect(names()).toEqual(["clang", "cluck", "brew", "ghost"]);
    // (le fantôme est déjà parti)
    shoot(6);
    expect(names()).toHaveLength(4);
  });

  it("à la villa aussi", () => {
    const { names, shoot } = setup([
      ...[one("chime", 0), one("chord", 2), one("quack", 4), one("leaves", 6)],
    ]);
    [0, 2, 4, 6].forEach((x) => shoot(x));
    expect(names()).toEqual(["chime", "chord", "quack", "leaves"]);
  });

  it("dans la ruelle aussi", () => {
    const kinds = ["coins", "suds", "drum", "trash", "meow", "coo"] as const;
    const { names, shoot } = setup(kinds.map((kind, i) => one(kind, i * 2)));
    kinds.forEach((_, i) => shoot(i * 2));
    expect(names()).toEqual([...kinds]);
  });

  it("sur la Planète K aussi", () => {
    const kinds = ["sand", "goo", "gloop", "spores", "static"] as const;
    const { names, shoot } = setup(kinds.map((kind, i) => one(kind, i * 2)));
    kinds.forEach((_, i) => shoot(i * 2));
    expect(names()).toEqual([...kinds]);
  });

  it("à Tokyo aussi : la peluche couine, la canette tinte", () => {
    const kinds = ["plush", "cans", "arcade", "honk"] as const;
    const { names, shoot } = setup(kinds.map((kind, i) => one(kind, i * 2)));
    kinds.forEach((_, i) => shoot(i * 2));
    expect(names()).toEqual(["squeak", "coins", "arcade", "honk"]);
  });

  it("un chat boude : plus rien pendant quelques secondes", () => {
    const { names, shoot, run } = setup([one("meow", 0)]);
    shoot(0);
    run(2);
    shoot(0);
    expect(names()).toEqual(["meow"]);
    run(4);
    shoot(0);
    expect(names()).toEqual(["meow", "meow"]);
  });

  it("un tir à côté ne fait rien, ni un écran déjà cassé", () => {
    const { names, shoot } = setup();
    shoot(10);
    expect(names()).toEqual([]);
    shoot(0);
    shoot(0);
    expect(names()).toEqual(["implode"]);
  });

  it("s'entend de moins en moins loin", () => {
    const { played, shoot } = setup([one("screen", 0), one("screen", 12)]);
    shoot(0);
    shoot(12);
    expect(played[1]![1]).toBeLessThan(played[0]![1]);
  });

  it("une nouvelle partie répare tout et fait taire ce qui sonne", () => {
    const { show, names, shoot, run } = setup();
    shoot(0);
    shoot(6);
    show.reset();
    run(6);
    expect(names()).toEqual(["implode", "ring"]);
    shoot(0);
    expect(names().at(-1)).toBe("implode");
  });

  it("libère tout ce qu'elle a créé", () => {
    const { show, shoot } = setup();
    shoot(4);
    const freed: unknown[] = [];
    show.root.traverse((object) => {
      const { geometry } = object as { geometry?: { dispose(): void } };
      if (geometry) {
        vi.spyOn(geometry, "dispose").mockImplementation(() => {
          freed.push(geometry);
        });
      }
    });
    show.dispose();
    expect(freed.length).toBeGreaterThanOrEqual(5);
  });
});
