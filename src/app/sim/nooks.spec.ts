import { ALLEY } from "./alley";
import { navIn } from "./nav-in";
import { Nooks } from "./nooks";
import { createRng } from "./rng";
import { createWorld, stepWorld } from "./world";

const nav = navIn(ALLEY);
const still = {
  ...{ moveX: 0, moveY: 0, yaw: 0, pitch: 0 },
  ...{ jump: false, fire: false, reload: false },
};

describe("les coins d'une carte", () => {
  it("vont dans celui où personne n'est passé", () => {
    const nooks = new Nooks(nav);
    // Tout le monde est passé partout, sauf sur les toits
    nav.eachCell((c) => {
      if (nav.height(c) < 7) {
        nooks.tread(nav.x(c), nav.height(c), nav.z(c), 100);
      }
    });
    const rng = createRng(3);
    const high = Array.from({ length: 40 }, () =>
      nav.height(nooks.quiet(rng, 0)),
    ).filter((y) => y > 7).length;
    expect(high).toBeGreaterThan(12);
  });

  it("se valent tous tant que personne n'y est passé", () => {
    const nooks = new Nooks(nav);
    const rng = createRng(5);
    const seen = new Set(Array.from({ length: 60 }, () => nooks.quiet(rng, 0)));
    expect(seen.size).toBeGreaterThan(40);
  });

  it("ne donnent que des endroits où l'on marche", () => {
    const nooks = new Nooks(nav);
    const cells = new Set<number>();
    nav.eachCell((c) => cells.add(c));
    const rng = createRng(8);
    for (let i = 0; i < 50; i++) {
      expect(cells.has(nooks.quiet(rng, 0))).toBe(true);
    }
  });
});

describe("les balades des robots", () => {
  it("les mènent d'eux-mêmes sur les toits de Bourbon Alley", () => {
    let up = 0;
    for (const seed of [1, 2]) {
      const world = createWorld(ALLEY, {
        bots: ["cowboy", "rosa", "rascasse", "noel", "alba", "juno"],
        seed,
      });
      world.me.safe = Infinity;
      const been = new Set<number>();
      for (let i = 0; i < 60 * 90 && !world.match?.over; i++) {
        stepWorld(world, still, 1 / 60, () => undefined);
        for (const { body, brain, id } of world.fighters) {
          if (brain && body.y > 7.5) {
            been.add(id);
          }
        }
      }
      up += been.size;
    }
    expect(up).toBeGreaterThan(1);
  });
});
