import type { Blueprint, Era } from "./blueprint";
import { ERAS } from "./blueprint";
import { SHEET } from "./cells";
import { SAMPLES } from "./samples";
import {
  MOST,
  type Sheet,
  blinksIn,
  cellAt,
  eraIn,
  erasOf,
  joined,
  layoutOf,
} from "./sheets";

const sheet = (high: number): Sheet => ({
  high,
  cells: { bois: [64, 128], feu: [0, 0] },
  signs: {},
  lit: ["feu"],
});
const SEVEN = Object.fromEntries(
  ERAS.map((era, k) => [
    era,
    sheet([1024, 2048, 2304, 2560, 1024, 2048, 1472][k]!),
  ]),
) as Record<Era, Sheet>;

describe("les planches de plusieurs univers, réunies en une image", () => {
  it("le western seul : la planche telle quelle", () => {
    expect(layoutOf(["town"])).toEqual({
      ...{ eras: ["town"], wide: SHEET, high: SHEET },
      at: { town: [0, 0] },
    });
  });

  it("aucune ne chevauche l'autre, ni ne dépasse ce qu'un téléphone accepte", () => {
    for (let mask = 1; mask < 128; mask++) {
      const eras = ERAS.filter((_, k) => mask & (1 << k));
      const { wide, high, at } = layoutOf(eras, SEVEN);
      const boxes = Object.entries(at).map(([era, [x, y]]) => ({
        ...{ x, y, right: x + SHEET, low: y + SEVEN[era as Era].high },
      }));
      expect(boxes.length).toBe(new Set(["town", ...eras]).size);
      expect(Math.max(wide, high)).toBeLessThanOrEqual(MOST);
      for (const [k, one] of boxes.entries()) {
        expect(one.right).toBeLessThanOrEqual(wide);
        expect(one.low).toBeLessThanOrEqual(high);
        for (const two of boxes.slice(k + 1)) {
          const apart =
            one.right <= two.x ||
            two.right <= one.x ||
            one.low <= two.y ||
            two.low <= one.y;
          expect(apart).toBe(true);
        }
      }
    }
  });

  it("dépend des univers, pas de leur ordre ni de leurs doublons", () => {
    const some = layoutOf(["tower", "castle"], SEVEN);
    expect(layoutOf(["castle", "town", "tower", "castle"], SEVEN)).toEqual(
      some,
    );
    expect(some.eras).toEqual(["town", "castle", "tower"]);
  });

  it("dit où est une matière, et si elle brille d'elle-même", () => {
    const layout = layoutOf(["castle"], SEVEN);
    const [x, y] = layout.at.castle!;
    expect(cellAt("bois", layout, SEVEN)).toEqual([64, 128]);
    expect(cellAt("castle/bois", layout, SEVEN)).toEqual([x + 64, y + 128]);
    // (une matière inconnue, ou d'un univers absent : le bois du western)
    expect(cellAt("castle/rien", layout, SEVEN)).toEqual([0, 0]);
    expect(cellAt("tower/bois", layout, SEVEN)).toEqual([0, 0]);
  });

  it("dit où clignotent les voyants des serveurs, s'il y en a", () => {
    expect(blinksIn(layoutOf(["town"]))).toBeNull();
    const both = layoutOf(["town", "tower"]);
    const [x, y, w, h] = blinksIn(both)!;
    expect([x, y]).toEqual(cellAt("tower/rack", both));
    // (les deux dessins de voyants se touchent)
    expect(cellAt("tower/leds", both)).toEqual([x + w / 2, y]);
    expect([w, h]).toEqual([128, 64]);
  });

  it("en ajoute, sans jamais en retirer ni changer pour rien", () => {
    const two = joined(["town"], ["tower", "town"]);
    expect(two).toEqual(["town", "tower"]);
    expect(joined(two, ["town"])).toBe(two);
    expect(joined(two, ["castle"])).toEqual(["town", "castle", "tower"]);
  });

  it("lit l'univers d'une pièce dans son nom", () => {
    expect(eraIn("piano")).toBe("town");
    expect(eraIn("saloon.0")).toBe("town");
    expect(eraIn("tower/photocopieuse")).toBe("tower");
    expect(eraIn("ailleurs/truc")).toBe("town");
  });

  it("ne demande à une carte western que sa planche", () => {
    const { tour, mixte, chateau, epoques, villa, ...others } = SAMPLES;
    const { ruelle, planete, karaoke, univers, ...western } = others;
    for (const plan of Object.values(western)) {
      expect(erasOf(plan)).toEqual(["town"]);
    }
    expect(erasOf(tour!)).toEqual(["town", "tower"]);
    expect(erasOf(mixte!)).toEqual(["town", "tower"]);
    expect(erasOf(chateau!)).toEqual(["town", "castle"]);
    expect(erasOf(villa!)).toEqual(["town", "manor"]);
    expect(erasOf(ruelle!)).toEqual(["town", "alley"]);
    expect(erasOf(planete!)).toEqual(["town", "planet"]);
    expect(erasOf(karaoke!)).toEqual(["town", "karaoke"]);
    expect(erasOf(epoques!)).toEqual(["town", "castle", "tower"]);
    expect(erasOf(univers!)).toEqual([...ERAS]);
  });

  it("trouve les univers des salles, des finitions, des objets et des enseignes", () => {
    const plan: Blueprint = {
      ...{ version: 1, name: "Mélange", spawns: [], arms: [] },
      halls: [{ x: 0, z: 0, w: 4, d: 4, dress: "saloon" }],
      things: [{ piece: "tower/fontaine-eau", x: 2, z: 2 }],
    };
    expect(erasOf(plan)).toEqual(["town", "tower"]);
    expect(
      erasOf({
        ...plan,
        things: [],
        signs: [
          {
            ...{ image: "manor/portrait", x: 1, z: 1, y: 1 },
            ...{ to: "s", wide: 1, high: 1 },
          },
        ],
      }),
    ).toEqual(["town", "manor"]);
  });
});
