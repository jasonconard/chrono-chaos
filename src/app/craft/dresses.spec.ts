import type { Hall, Joint } from "./blueprint";
import { CELLS } from "./cells";
import { DRESSES, FINISHES, type Slot, dressOf } from "./dresses";
import { HOUSE_PLANS } from "./house-plans";
import { readKit } from "./kit";
import { kitOnDisk } from "./kit-on-disk";
import { Lattice } from "./lattice";
import { placePieces } from "./place-pieces";
import { shapeOf } from "./rim-pieces";
import { wallTint } from "./wall-tint";

const kit = readKit(kitOnDisk());
const NEW = ["brick", "stone", "field", "white"] as const;

/** Une salle qui montre toutes ses pièces de façade, et sa fausse façade */
const latticeOf = (dress: string, finish?: Hall["finish"]) => {
  const cut = (kind: Joint) => ({ at: 4, kind });
  return new Lattice({
    ...{ version: 1, name: "essai", spawns: [], arms: [] },
    ground: { x: 0, z: 0, w: 24, d: 24 },
    halls: [
      {
        ...{ x: 6, z: 6, w: 10, d: 8, dress, finish, front: "s" },
        top: "gable",
        walls: {
          ...{ s: [cut("swing")], n: [cut("window")] },
          ...{ e: [cut("arch")], w: [cut("glass")] },
        },
      },
    ],
  });
};

describe("les façades du western", () => {
  it("n'en perdent aucune : une carte enregistrée garde la sienne", () => {
    expect(Object.keys(FINISHES.facade)).toEqual(
      expect.arrayContaining(
        "red cream teal barn plum log adobe brick stone field white".split(" "),
      ),
    );
  });

  it("ont leur nom, et des matières de la planche western", () => {
    const own = Object.entries(FINISHES.facade).filter(
      ([id]) => !id.includes("/"),
    );
    expect(new Set(own.map(([, { name }]) => name)).size).toBe(own.length);
    for (const [id, { name, paints }] of own) {
      expect(name.length, id).toBeLessThanOrEqual(18);
      for (const paint of Object.values(paints).filter((one) => one)) {
        expect(CELLS, `${id} : ${paint[0]}`).toHaveProperty(paint[0]);
        expect(paint[1]).toMatch(/^#[0-9a-f]{6}$/);
      }
    }
  });

  it("répondent aux balles comme leur matière", () => {
    const look = (facade: string) =>
      dressOf({ dress: "saloon", finish: { facade } }).look;
    expect(NEW.map(look)).toEqual(["stone", "stone", "stone", "siding"]);
  });

  it("habillent tout le dehors, angles, bandeaux et fronton compris", () => {
    for (const facade of NEW) {
      const { paints } = FINISHES.facade[facade]!;
      for (const one of placePieces(latticeOf("barn", { facade }), true)) {
        if (!/^(facade|angle-facade|fronton|corniche)/.test(one.piece)) {
          continue;
        }
        for (const { slot } of shapeOf(kit, one)!) {
          expect(
            [facade, one.piece, slot, one.dress!.paints[slot as Slot]],
            facade,
          ).toEqual([facade, one.piece, slot, paints[slot as Slot]]);
        }
      }
    }
  });

  it("un passage secret y prend l'appareil du mur : briques ou pierres", () => {
    const laid = (facade: string) =>
      wallTint(latticeOf("saloon", { facade }), { x: 8, z: 14 }, "s")!.laid;
    expect(NEW.map(laid)).toEqual(["lying", "blocks", "blocks", "lying"]);
  });

  it("la banque, l'église et le shérif démontés gardent leur matière", () => {
    const facades = (id: "bank" | "church" | "sheriff") =>
      new Set(
        HOUSE_PLANS[id].halls
          .filter(({ dress }) => !DRESSES[dress]!.outside)
          .map(({ finish }) => finish?.facade),
      );
    expect(facades("bank")).toEqual(new Set(["brick"]));
    expect(facades("church")).toEqual(new Set(["white"]));
    expect(facades("sheriff")).toEqual(new Set(["field"]));
  });
});
