import { corral, OUTBUILDINGS, perch } from "./homes";
import { gateIn, layRow, mustIn } from "./row";
import type { Dice } from "./dice";
import { Sketch } from "./sketch";
import type { Skin } from "./skin";
import { bridged, graveyard, holdUp, mine, speakeasy } from "./twists";

/** Les bâtiments de la ville qui vont dans une rue */
const TOWN = ["saloon", "bank", "barber", "sheriff", "hotel", "forge"];

/** Une rue bordée de maisons, des ruelles entre elles, et les arrière-cours */
export function street(dice: Dice, extent: number, skin?: Skin): Sketch {
  const wide = extent <= 20 ? 6 : dice.int(8, 10);
  const deep = extent <= 20 ? extent : Math.round(extent * 0.8);
  const sketch = new Sketch(dice, extent, deep, skin);
  const north = Math.floor((deep - wide) / 2) + dice.int(-1, 1);
  const south = north + wide;
  sketch.roads.push({ x: 1, z: north, w: extent - 2, d: wide });
  const room = Math.min(16, north - 2, deep - south - 2);
  const town = dice.shuffled(TOWN);
  const known = extent <= 20 ? 0 : extent <= 40 ? 1 : 2;
  // (une passerelle au-dessus d'une ruelle se bâtit avec ses deux maisons)
  const twist = dice.pick(
    extent <= 20
      ? ["hold-up"]
      : ["bridge", "mine", "cellar", "graves", "hold-up"],
  );
  const pair = twist === "bridge" && room >= 10 ? [bridged(dice, room)] : [];
  const rows = [
    { side: "s", line: north } as const,
    { side: "n", line: south } as const,
  ];
  rows.forEach((row, k) => {
    // (elle a le droit de toucher le fond)
    const gate = k ? gateIn(sketch, extent - 4, deep - south - 1) : [];
    layRow(sketch, {
      ...{
        ...row,
        from: 2,
        to: extent - 2,
        deep: room,
        homes: sketch.skin.homes,
      },
      first: [
        ...(gate.length > 0 ? gate : mustIn(sketch, k, extent - 4, room)),
        ...town.slice(k * known, (k + 1) * known),
        ...(k ? [] : pair),
      ],
    });
  });
  // Derrière, ce qui n'a pas besoin de vitrine
  if (north - room - 3 >= 8) {
    const back = {
      ...{ from: 2, to: extent - 2, homes: [...OUTBUILDINGS, perch, corral] },
      gap: [3, 9] as const,
    };
    layRow(sketch, {
      ...{ ...back, side: "s", line: north - room - 3 },
      deep: north - room - 4,
    });
    const line = south + room + 3;
    layRow(sketch, {
      ...{ ...back, side: "n", line, deep: deep - line - 1 },
    });
  }
  const done =
    pair.length > 0 ||
    (twist === "mine" && mine(sketch)) ||
    (twist === "cellar" && speakeasy(sketch)) ||
    (twist === "graves" && graveyard(sketch));
  if (!done) {
    holdUp(sketch);
  }
  return sketch;
}
