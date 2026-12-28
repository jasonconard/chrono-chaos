import { ALLEY } from "./alley";
import { navIn } from "./nav-in";
import { Nooks } from "./nooks";
import { createRng } from "./rng";
import type { MoverSpot } from "./works";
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

describe("les cabinets secrets", () => {
  // Une porte secrète dans une rue, là où l'on marche des deux côtés
  const flat: number[] = [];
  nav.eachCell((c) => {
    const [x, y, z] = [nav.x(c), nav.height(c), nav.z(c)];
    const free = [-3, -2, -1, 0, 1, 2, 3].every((d) => {
      const near = nav.near(x + d, y, z);
      return near >= 0 && Math.abs(nav.x(near) - x - d) < 0.6;
    });
    if (free && Math.abs(y) < 0.1) {
      flat.push(c);
    }
  });
  const c = flat[Math.floor(flat.length / 2)]!;
  const [x, y, z] = [nav.x(c), nav.height(c), nav.z(c)];
  const door = {
    ...{ kind: "secret", style: "town", along: "z", way: [0, 3, 0] },
    ...{ min: [x - 0.1, y, z - 0.6], max: [x + 0.1, y + 2.4, z + 0.6] },
    by: [],
  } as unknown as MoverSpot;
  const inside = (cell: number) =>
    nav.x(cell) > x + 0.7 &&
    nav.x(cell) < x + 3.5 &&
    Math.abs(nav.z(cell) - z) < 1.5 &&
    Math.abs(nav.height(cell) - y) < 1;
  const goes = (nooks: Nooks, far = 5) => {
    const rng = createRng(4);
    return Array.from({ length: 30 }, () => nooks.peek(rng, x - far, y, z));
  };

  it("un robot tout proche y va, un seul à la fois, du côté que personne n'a vu", () => {
    const nooks = new Nooks(nav, [door]);
    // La salle vient d'être traversée, pas le cabinet
    nooks.tread(x - 1.5, y, z, 100);
    const [first, ...others] = goes(nooks);
    expect(inside(first!)).toBe(true);
    expect(others.every((cell) => cell === -1)).toBe(true);
    // Il n'y est jamais arrivé : un autre essaie, un peu plus tard
    nooks.tread(x - 1.5, y, z, 141);
    expect(inside(goes(nooks)[0]!)).toBe(true);
  });

  it("pas de trop loin, ni quand on en vient", () => {
    const nooks = new Nooks(nav, [door]);
    nooks.tread(x - 1.5, y, z, 100);
    expect(goes(nooks, 20).every((cell) => cell === -1)).toBe(true);
    nooks.tread(x + 1.5, y, z, 100);
    expect(goes(nooks).every((cell) => cell === -1)).toBe(true);
    expect(goes(new Nooks(nav)).every((cell) => cell === -1)).toBe(true);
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
