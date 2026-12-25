import { Nav } from "./nav";
import type { Block } from "./room";
import { TOWN } from "./town";
import { TOWN_HOUSES, type TownHouse } from "./town-houses";

const HOUSES = Object.entries(TOWN_HOUSES) as [string, TownHouse][];
const AXES = [0, 1, 2] as const;
const cut = (a: Block, b: Block) =>
  AXES.every((k) => a.min[k] < b.max[k] - 1e-6 && b.min[k] < a.max[k] - 1e-6);
const GROUND: Block = { look: "sand", min: [-60, -0.5, -60], max: [60, 0, 60] };

describe("les bâtiments détachés de la ville", () => {
  it.each(HOUSES)(
    "%s tient seul, sans deux blocs au même endroit",
    (_, one) => {
      // (des barreaux entourent exprès ce qu'ils protègent)
      const blocks = [...one.shell, ...one.furniture].filter((b) => !b.open);
      blocks.forEach((a, i) =>
        blocks.slice(i + 1).forEach((b) => expect(cut(a, b)).toBe(false)),
      );
    },
  );

  it("gardent les meubles de la ville, sans en inventer", () => {
    const count = Object.fromEntries(
      HOUSES.map(([id, { furniture }]) => [id, furniture.length]),
    );
    // (le meuble à bouteilles du saloon est bâti : il ne compte pas)
    expect(count).toEqual({
      ...{ saloon: 18, hotel: 6, bank: 0, church: 11, barn: 2 },
      ...{ forge: 3, sheriff: 3, barber: 3 },
    });
    HOUSES.flatMap(([, { furniture }]) => furniture).forEach((block) =>
      expect(TOWN.blocks).toContain(block),
    );
  });

  it("a tous ses murs, même au ras de son emprise", () => {
    const { shell, max } = TOWN_HOUSES.church;
    const east = shell.filter((one) => Math.abs(one.max[0] - max[0]) < 1e-3);
    expect(east.length).toBeGreaterThan(4);
  });

  it.each(HOUSES)("%s se visite du dehors à l'étage", (_, one) => {
    const nav = new Nav([GROUND, ...one.shell, ...one.furniture]);
    const outside = { x: one.min[0] - 3, y: 0, z: one.min[1] - 3 };
    for (const { x, z, to } of one.exits) {
      const into = to === "n" ? 1 : to === "s" ? -1 : 0;
      const side = to === "w" ? 1 : to === "e" ? -1 : 0;
      const inside = { x: x + side * 1.2, y: 0.2, z: z + into * 1.2 };
      expect(nav.path(outside, inside, [])).toBe(true);
    }
    if (one.levels === 2) {
      const [x, z] = [
        (one.min[0] + one.max[0]) / 2,
        (one.min[1] + one.max[1]) / 2,
      ];
      expect(nav.path(outside, { x, y: 3.8, z }, [])).toBe(true);
    }
  });

  it("remplace la porte de la planche des voleurs par une fenêtre", () => {
    const { shell, panes } = TOWN_HOUSES.saloon;
    const east = shell.filter(
      ({ min, max }) => min[0] === -1.95 && max[1] > 3.9 && min[1] < 4.85,
    );
    // (plein sous l'appui, à l'endroit où l'on sortait)
    expect(east.some(({ min, max }) => min[2] < -12 && max[2] > -12)).toBe(
      true,
    );
    expect(panes).toContainEqual(expect.objectContaining({ z: -12.1 }));
  });
});
