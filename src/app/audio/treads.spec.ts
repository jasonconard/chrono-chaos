import { ARENAS } from "../sim/arenas";
import type { Block, Room } from "../sim/room";
import { PUDDLES, treadAt } from "./treads";

const flat = (look: Block["look"], more: Partial<Block> = {}): Block => ({
  ...{ look, min: [-5, -1, -5], max: [5, 0, 5], ...more },
});
const at = (id: Room["id"], blocks: Block[], wet = false) =>
  treadAt({ id, blocks }, { x: 0, y: 0, z: 0 }, wet);

describe("le sol sous les pas", () => {
  it("suit la matière du bloc sur lequel on marche", () => {
    expect(at("town", [flat("sand")])).toBe("sand");
    expect(at("town", [flat("plank")])).toBe("wood");
    expect(at("town", [flat("stone")])).toBe("stone");
  });

  it("dépend de la carte : le même bloc est de la tôle sur la planète", () => {
    expect(at("planet", [flat("siding")])).toBe("metal");
    expect(at("tower", [flat("floor")])).toBe("carpet");
  });

  it("garde le dessus, quand un tapis de bois couvre la pierre", () => {
    const rug = flat("plank", { min: [-1, 0, -1], max: [1, 0.05, 1] });
    const both = [flat("stone"), rug];
    expect(treadAt({ id: "town", blocks: both }, { x: 0, y: 0.05, z: 0 })).toBe(
      "wood",
    );
  });

  it("ne dit rien au-dessus du vide", () => {
    expect(
      treadAt({ id: "town", blocks: [flat("sand")] }, { x: 0, y: 3, z: 0 }),
    ).toBeNull();
  });

  it("mouille la pierre dehors quand il pleut, pas sous un toit", () => {
    const roof = flat("wall", { min: [-5, 3, -5], max: [5, 3.2, 5] });
    expect(at("alley", [flat("stone")], true)).toBe("wet");
    expect(at("alley", [flat("stone"), roof], true)).toBe("stone");
  });

  it("éclabousse dans chaque flaque de l'avenue, et claque à côté", () => {
    const steps = PUDDLES.map(({ x, z }) =>
      [-0.12, 0]
        .map((y) => treadAt(ARENAS.karaoke, { x, y, z }))
        .find((tread) => tread),
    );
    // (le milieu de deux d'entre elles est sous un distributeur)
    const splashes = steps.filter((tread) => tread === "puddle").length;
    expect(splashes).toBe(PUDDLES.length - 2);
    expect(treadAt(ARENAS.karaoke, { x: 4.5, y: -0.12, z: 0 })).toBe("wet");
  });

  it("trouve un sol à chaque départ de chaque carte", () => {
    for (const [name, room] of Object.entries(ARENAS)) {
      for (const { x, y, z } of [room.spawn, ...(room.areas ?? [])]) {
        expect([name, x, z, treadAt(room, { x, y, z })]).not.toContain(null);
      }
    }
  });
});
