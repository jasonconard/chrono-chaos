import { SIDES } from "../blueprint";
import { Floor, fill } from "../auto";
import { inspect } from "../check";
import { Dice } from "./dice";
import { HOMES, type Home, corral, ruin } from "./homes";
import { Sketch, facing } from "./sketch";
import { bridged } from "./twists";

/** Les défauts de cette maison, posée seule au milieu d'un terrain */
function faultsOf({ make }: Home, w: number, d: number): readonly string[] {
  return SIDES.flatMap((side) => {
    const sketch = new Sketch(new Dice(w * 100 + d), 40, 40);
    sketch.stamp(facing(make(sketch.dice, w, d), side), 8, 8);
    const floor = new Floor(sketch.plan("Essai"));
    const { faults } = inspect(
      fill(floor, ["spawns", "arms", "kits", "areas", "bases"]),
    );
    return faults.map(({ kind }) => `${w} × ${d} vers ${side} : ${kind}`);
  });
}

/** Deux maisons reliées par une passerelle : toujours de la même largeur */
const linked: Home = {
  ...{ id: "passerelle", least: [19, 10], most: [19, 12] },
  make: (dice, _, d) => bridged(dice, d),
};

describe("les maisons du hasard", () => {
  it.each([...HOMES, corral, ruin, linked])(
    "$id : on va partout, à toutes les tailles et de tous les côtés",
    (home) => {
      const [[w, d], [wide, deep]] = [home.least, home.most];
      const middle = [Math.floor((w + wide) / 2), Math.floor((d + deep) / 2)];
      const faults = (
        [[w, d], [wide, deep], [w, deep], [wide, d], middle] as const
      ).flatMap(([a, b]) => faultsOf(home, a!, b!));
      expect(faults).toEqual([]);
    },
    60_000,
  );
});
